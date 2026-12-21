"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { SignInForm } from "@/app/sign-in/SignInForm";
import { Figure } from "@/components/Figure";
import { GoalsEditor } from "@/components/GoalsEditor";
import { RichText } from "@/components/RichText";
import { PAYDAYS_PER_YEAR, todayIso } from "@/lib/budget/engine";
import { takeHome } from "@/lib/budget/takehome";
import { HELP_ANSWERS, MAX_HELP_ANSWERS, firstRunStacks, stacksFor, type HelpAnswer, type StackId } from "@/lib/dashboard/stacks";
import { goalsMonthly } from "@/lib/goals/engine";
import type { GoalPace } from "@/lib/goals/schema";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { TYPED } from "@/lib/profile/source";
import { PROVINCES, PROVINCE_CODES, isProvinceCode } from "@/lib/tax/provinces";
import { CURRENT_TAX_YEAR } from "@/lib/tax/years";
import { useMasked } from "@/lib/ui/HideAmounts";
import { formatMoney, formatMonth } from "@/lib/ui/money";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

type Step = "help" | "goals" | "pace" | "plan" | "taste" | "save";

/**
 * The first run (docs/design/onboarding.md, Dimitri's goals idea of Dec 21, 2026): what you want
 * help with, your goals and how hard to push, your plan, a first look at your month, then save
 * with an email link or keep going without saving. Every answer goes into the shared profile in
 * this browser as it's given; nothing is sent anywhere until the person signs in. Every screen
 * can be skipped, and nothing is picked for the person.
 */
export function FirstRun({ t, locale, signedIn, canSave }: { t: Dictionary; locale: Locale; signedIn: boolean; canSave: boolean }) {
  const s = t.start;
  const { profile, ready, update } = useProfile();
  const today = useMemo(() => todayIso(), []);
  const money = useMasked((n: number) => formatMoney(n, locale));
  const [answers, setAnswers] = useState<HelpAnswer[]>([]);
  const [stacksOn, setStacksOn] = useState<StackId[]>([]);
  const [step, setStep] = useState<Step>("help");
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const goals = profile.goals;
  const withAmounts = goals.filter((g) => g.target > g.saved);
  const steps: Step[] = ["help", "goals", ...(withAmounts.length > 0 ? (["pace"] as const) : []), "plan", "taste", "save"];
  const at = Math.max(0, steps.indexOf(step));

  useEffect(() => {
    // Move focus to the new screen's heading, so a screen reader starts there; not on the first screen.
    if (moved.current) heading.current?.focus();
  }, [step]);

  const go = (next: Step) => {
    moved.current = true;
    if (next === "plan" && step !== "plan") setStacksOn(stacksFor(answers));
    setStep(next);
  };
  const forward = () => go(steps[Math.min(at + 1, steps.length - 1)]);
  const back = () => go(steps[Math.max(at - 1, 0)]);
  const finishPlan = () => {
    update({ stacks: firstRunStacks(profile.stacks, stacksOn) });
    forward();
  };
  const choosePace = (pace: GoalPace) => update({ goals: goals.map((g) => ({ ...g, pace })) });

  const pushHard = goalsMonthly(goals, today, "aggressive");
  const landClose = goalsMonthly(goals, today, "around");
  const goalsTotal = goalsMonthly(goals, today);
  const payMonthly = useMemo(() => (profile.income > 0 ? takeHome(profile.province, profile.income).net / 12 : 0), [profile.province, profile.income]);
  const left = payMonthly - goalsTotal;
  const allPace = goals.length > 0 && goals.every((g) => g.pace === goals[0].pace) ? goals[0].pace : null;
  const num = (raw: string) => {
    const v = Number(raw);
    return Number.isFinite(v) && v > 0 ? v : 0;
  };

  const nav = (main: { label: string; onClick: () => void; disabled?: boolean }, skip = true) => (
    <div className="btn-row">
      {at > 0 && (
        <button type="button" className="btn secondary" onClick={back}>{s.back}</button>
      )}
      {skip && (
        <button type="button" className="btn secondary" onClick={forward}>{s.skip}</button>
      )}
      <button type="button" className="btn" onClick={main.onClick} disabled={main.disabled}>{main.label}</button>
    </div>
  );

  if (!ready) return null;

  return (
    <section aria-labelledby="first-run-step">
      <p className="eyebrow">{fill(s.step, { n: String(at + 1), total: String(steps.length) })}</p>

      {step === "help" && (
        <>
          <h2 id="first-run-step" ref={heading} tabIndex={-1}>{s.helpHeading}</h2>
          <fieldset>
            <legend className="muted">{s.helpHint}</legend>
            {HELP_ANSWERS.map((a) => {
              const on = answers.includes(a);
              return (
                <label key={a} className="checkbox">
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={!on && answers.length >= MAX_HELP_ANSWERS}
                    onChange={(e) => setAnswers(e.target.checked ? [...answers, a] : answers.filter((x) => x !== a))}
                  />
                  {s.help[a]}
                </label>
              );
            })}
            <p className="muted" role="status">{answers.length >= MAX_HELP_ANSWERS ? s.helpMax : ""}</p>
          </fieldset>
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "goals" && (
        <>
          <h2 id="first-run-step" ref={heading} tabIndex={-1}>{s.goalsHeading}</h2>
          <p className="muted">{s.goalsHint}</p>
          <GoalsEditor
            t={t}
            locale={locale}
            today={today}
            goals={goals}
            onChange={(next) => update({ goals: next })}
            paydaysPerYear={PAYDAYS_PER_YEAR[profile.budget.payFrequency]}
            showPace={false}
          />
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "pace" && (
        <>
          <h2 id="first-run-step" ref={heading} tabIndex={-1}>{s.paceHeading}</h2>
          <fieldset>
            <legend className="muted"><RichText text={s.paceHint} /></legend>
            <label className="checkbox">
              <input type="radio" name="pace" checked={allPace === "aggressive"} onChange={() => choosePace("aggressive")} />
              <span>
                <strong>{fill(s.paceAggressive, { amount: money(pushHard) })}</strong>
                <br />
                <span className="muted">{s.paceAggressiveHelp}</span>
              </span>
            </label>
            <label className="checkbox">
              <input type="radio" name="pace" checked={allPace === "around"} onChange={() => choosePace("around")} />
              <span>
                <strong>{fill(s.paceAround, { amount: money(landClose) })}</strong>
                <br />
                <span className="muted">{s.paceAroundHelp}</span>
              </span>
            </label>
          </fieldset>
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "plan" && (
        <>
          <h2 id="first-run-step" ref={heading} tabIndex={-1}>{s.planHeading}</h2>
          <fieldset>
            <legend className="muted">{s.planHint}</legend>
            {stacksFor(answers).map((id) => (
              <label key={id} className="checkbox">
                <input
                  type="checkbox"
                  checked={stacksOn.includes(id)}
                  onChange={(e) => setStacksOn(e.target.checked ? stacksFor(answers).filter((x) => x === id || stacksOn.includes(x)) : stacksOn.filter((x) => x !== id))}
                />
                <RichText text={t.stacks.names[id]} />
              </label>
            ))}
          </fieldset>
          <h3>{s.planGoals}</h3>
          {withAmounts.length === 0 ? (
            <p className="muted">{s.planNoGoals}</p>
          ) : (
            <>
              <ul>
                {withAmounts.map((g) => (
                  <li key={g.id}>
                    {fill(s.planGoalLine, {
                      name: g.name,
                      target: money(g.target),
                      date: formatMonth(g.date, locale),
                      monthly: money(goalsMonthly([g], today)),
                    })}
                  </li>
                ))}
              </ul>
              <p><strong>{fill(s.planTotal, { amount: money(goalsTotal) })}</strong></p>
            </>
          )}
          {nav({ label: s.next, onClick: finishPlan })}
        </>
      )}

      {step === "taste" && (
        <>
          <h2 id="first-run-step" ref={heading} tabIndex={-1}>{s.tasteHeading}</h2>
          <p className="muted">{s.tasteHint}</p>
          <div className="form-grid">
            <label>
              {t.budget.province}
              <select value={profile.province} onChange={(e) => isProvinceCode(e.target.value) && update({ province: e.target.value })}>
                {PROVINCE_CODES.map((code) => (
                  <option key={code} value={code}>{PROVINCES[code].name}</option>
                ))}
              </select>
            </label>
            <label>
              {t.budget.salary}
              <input type="number" inputMode="decimal" min={0} step={1000} value={profile.income || ""} onChange={(e) => update({ income: num(e.target.value) })} />
            </label>
          </div>
          {payMonthly > 0 && (
            <div className="results" aria-live="polite">
              <div className="stat">
                <Figure locale={locale} labels={t.figure} source={TYPED} amount={payMonthly} line={s.tastePay} size="tile" />
              </div>
              {goalsTotal > 0 && (
                <div className="stat">
                  <Figure locale={locale} labels={t.figure} source={TYPED} amount={Math.abs(left)} line={left < 0 ? s.tasteShort : s.tasteLeft} owed={left < 0} size="tile" />
                </div>
              )}
            </div>
          )}
          {payMonthly > 0 && <p className="muted"><RichText text={fill(s.tasteSource, { year: String(CURRENT_TAX_YEAR) })} /></p>}
          <p><Link href="/check">{s.tasteMore}</Link></p>
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "save" && (
        <>
          <h2 id="first-run-step" ref={heading} tabIndex={-1}>{s.saveHeading}</h2>
          {signedIn ? (
            <p>{s.saveSignedIn}</p>
          ) : canSave ? (
            <>
              <p className="muted">{s.saveHint}</p>
              <SignInForm t={t} />
            </>
          ) : (
            <p className="notice">{t.auth.notConfigured}</p>
          )}
          <div className="btn-row">
            <button type="button" className="btn secondary" onClick={back}>{s.back}</button>
            <Link className={signedIn ? "btn" : "btn secondary"} href="/budget">{signedIn ? s.openBudget : s.saveSkip}</Link>
          </div>
        </>
      )}
    </section>
  );
}
