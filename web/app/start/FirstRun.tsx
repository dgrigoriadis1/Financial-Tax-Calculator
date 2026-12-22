"use client";

import { Card } from "@/components/Card";
import { ChoiceRow } from "@/components/ChoiceRow";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SignInForm } from "@/app/sign-in/SignInForm";
import { Figure } from "@/components/Figure";
import { GoalNoteInput } from "@/components/GoalNoteInput";
import { newGoal } from "@/components/GoalsEditor";
import { MoneyInput } from "@/components/MoneyInput";
import { RichText } from "@/components/RichText";
import { checkBenefits } from "@/lib/benefits/engine";
import { PAYDAYS_PER_YEAR, todayIso } from "@/lib/budget/engine";
import { PAY_FREQUENCIES } from "@/lib/budget/schema";
import { takeHome } from "@/lib/budget/takehome";
import type { LoadedCard } from "@/lib/cards/load";
import { runMoneyCheck } from "@/lib/check/engine";
import { HELP_ANSWERS, MAX_HELP_ANSWERS, SETUP_QUESTIONS, firstRunStacks, impliedSetup, setupQuestions, stacksFor, type HelpAnswer, type SetupContext, type SetupQuestion, type StackId } from "@/lib/dashboard/stacks";
import { MAX_GOAL_MONTHS, goalPlan, goalsMonthly } from "@/lib/goals/engine";
import { GOAL_KINDS, MAX_GOALS, type Goal, type GoalKind, type GoalPace } from "@/lib/goals/schema";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useMyShared } from "@/lib/household/SharedProvider";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { SETUP_CARDS, SETUP_HOUSING, SETUP_INVEST, SETUP_SHARES, type SetupAnswers } from "@/lib/profile/setup";
import { DERIVED } from "@/lib/profile/source";
import { PROVINCES, PROVINCE_CODES } from "@/lib/tax/provinces";
import { CURRENT_TAX_YEAR, CURRENT_TAX_YEAR_READ_ON } from "@/lib/tax/years";
import { useMasked } from "@/lib/ui/HideAmounts";
import { formatDay, formatMoney, formatMonth, numberLocale } from "@/lib/ui/money";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

type Step = "help" | "goalKind" | "goalCost" | "goalSaved" | "goalDate" | "goalPace" | "goals" | "province" | "pay" | "freq" | "rrsp" | SetupQuestion | "plan" | "result";
const GOAL_DETAILS: Step[] = ["goalCost", "goalSaved", "goalDate", "goalPace"];
const FREQ_LABEL = { weekly: "freqWeekly", biweekly: "freqBiweekly", semimonthly: "freqSemimonthly", monthly: "freqMonthly" } as const;

/**
 * The first run (docs/design/onboarding.md; backlog item 31, Dimitri's five onboarding rules, and
 * the design team's setup decisions of Dec 21, 2026). One question per screen: what you want help
 * with; a goal one detail at a time (kind, cost, saved, date, pace) and whether to add another;
 * province; salary; how often you're paid; your RRSP if you asked about tax; then the setup
 * questions that turn on stacks (credit card, rent or own, investments or a work pension, shared
 * costs), each asked only when the profile and help answers don't already answer it; your plan; then the
 * last look, which leads with the money check's result and shows take-home second. Every answer
 * goes into the shared profile as it's given; nothing is sent anywhere until the person signs in.
 * Skip and Back are on every screen, nothing is picked for the person, and focus moves to each
 * screen's heading. Each answer in a list carries a one-line hint under it saying what it means
 * (Dimitri, Dec 21, 2026: "explain possible answers in very small under the question options").
 * Who lives with you isn't asked here: it comes later, where it matters (Benefits, Family, the
 * shared budget).
 */
export function FirstRun({ t, locale, signedIn, canSave, cards }: { t: Dictionary; locale: Locale; signedIn: boolean; canSave: boolean; cards: LoadedCard[] }) {
  const s = t.start;
  const g = t.goals;
  const { profile, ready, update } = useProfile();
  const { mine: shared } = useMyShared();
  const today = useMemo(() => todayIso(), []);
  const money = useMasked((n: number) => formatMoney(n, locale));
  const [answers, setAnswers] = useState<HelpAnswer[]>([]);
  const [stacksOn, setStacksOn] = useState<StackId[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [paceChosen, setPaceChosen] = useState<string[]>([]);
  const [step, setStep] = useState<Step>("help");
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const goals = profile.goals;
  const goal = goals.find((x) => x.id === editing) ?? null;
  const ctx: SetupContext = {
    answers,
    currentCard: profile.currentCard,
    household: profile.household,
    inSharedBudget: shared !== null,
    rentPaid: profile.home.rentPaid,
    mortgage: profile.debts.some((d) => d.kind === "mortgage" && d.balance > 0),
  };
  const asked = setupQuestions(ctx);
  // A question stays while it's on screen, even if a late answer (a shared budget loading) settles it.
  const questions = SETUP_QUESTIONS.filter((q) => asked.includes(q) || q === step);
  const setup: SetupAnswers = { ...profile.setup, ...impliedSetup(ctx) };
  const answer = (change: Partial<SetupAnswers>) => update({ setup: { ...profile.setup, ...change } });
  const steps: Step[] = [
    "help",
    "goalKind",
    ...(goal ? GOAL_DETAILS : []),
    ...(goals.length > 0 ? (["goals"] as const) : []),
    "province",
    "pay",
    "freq",
    ...(answers.includes("tax") ? (["rrsp"] as const) : []),
    ...questions,
    "plan",
    "result",
  ];
  const at = Math.max(0, steps.indexOf(step));

  useEffect(() => {
    // Move focus to the new screen's heading, so a screen reader starts there; not on the first screen.
    if (moved.current) heading.current?.focus();
  }, [step]);

  const go = (next: Step) => {
    moved.current = true;
    if (next === "plan" && step !== "plan") setStacksOn(stacksFor(answers, goals.length > 0, setup));
    setStep(next);
  };
  const forward = () => go(steps[Math.min(at + 1, steps.length - 1)]);
  const back = () => go(steps[Math.max(at - 1, 0)]);

  const setGoal = (id: string, change: Partial<Goal>) => update({ goals: goals.map((x) => (x.id === id ? { ...x, ...change } : x)) });
  const pickKind = (kind: GoalKind) => {
    if (goal) {
      // A name still at a kind's default follows the new kind.
      const defaults = [g.newName, ...GOAL_KINDS.map((k) => g.kinds[k])];
      setGoal(goal.id, { kind, ...(defaults.includes(goal.name) ? { name: kind === "other" ? g.newName : g.kinds[kind] } : {}) });
      return;
    }
    if (goals.length >= MAX_GOALS) return;
    const fresh = newGoal(t, today, kind);
    update({ goals: [...goals, fresh] });
    setEditing(fresh.id);
  };
  const writeNote = (note: string) => {
    if (goal) return setGoal(goal.id, { note });
    if (note.trim() === "" || goals.length >= MAX_GOALS) return;
    const fresh = { ...newGoal(t, today), note };
    update({ goals: [...goals, fresh] });
    setEditing(fresh.id);
  };
  // Skip on "What are you working toward?" leaves out a goal that has nothing in it yet.
  const skipKind = () => {
    const empty = goal !== null && goal.target === 0 && goal.saved === 0;
    const left = empty ? goals.filter((x) => x.id !== goal.id) : goals;
    if (empty) update({ goals: left });
    setEditing(null);
    go(left.length > 0 ? "goals" : "province");
  };
  const removeGoal = (id: string) => {
    const left = goals.filter((x) => x.id !== id);
    update({ goals: left });
    if (id === editing) setEditing(null);
    if (left.length === 0) go("goalKind");
  };
  const addAnother = () => {
    setEditing(null);
    go("goalKind");
  };
  const choosePace = (pace: GoalPace) => {
    if (!goal) return;
    setGoal(goal.id, { pace });
    setPaceChosen((list) => (list.includes(goal.id) ? list : [...list, goal.id]));
  };
  const finishPlan = () => {
    update({ stacks: firstRunStacks(profile.stacks, stacksOn) });
    forward();
  };

  const goalsTotal = goalsMonthly(goals, today);
  const check = useMemo(
    () => runMoneyCheck({ province: profile.province, income: profile.income, rrsp: profile.rrsp, spend: profile.spend, currentCard: profile.currentCard, travel: profile.travel }, cards),
    [profile.province, profile.income, profile.rrsp, profile.spend, profile.currentCard, profile.travel, cards],
  );
  const benefits = useMemo(
    () => (profile.income > 0 ? checkBenefits({ province: profile.province, income: profile.income, workIncome: profile.income, household: profile.household }).filter((b) => b.status === "likely" || b.status === "reduced").length : 0),
    [profile.province, profile.income, profile.household],
  );
  const perPayday = useMemo(
    () => (profile.income > 0 ? takeHome(profile.province, profile.income).net / PAYDAYS_PER_YEAR[profile.budget.payFrequency] : 0),
    [profile.province, profile.income, profile.budget.payFrequency],
  );

  const thisYear = Number(today.slice(0, 4));
  const years = Array.from({ length: Math.floor(MAX_GOAL_MONTHS / 12) + 1 }, (_, i) => thisYear + i);
  const monthNames = Array.from({ length: 12 }, (_, i) =>
    new Intl.DateTimeFormat(numberLocale(locale), { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2027, i, 1))),
  );

  const nav = (main: { label: string; onClick: () => void }, skip: () => void = forward) => (
    <div className="btn-row">
      {at > 0 && (
        <button type="button" className="btn secondary" onClick={back}>{s.back}</button>
      )}
      <button type="button" className="btn secondary" onClick={skip}>{s.skip}</button>
      <button type="button" className="btn" onClick={main.onClick}>{main.label}</button>
    </div>
  );
  const title = (text: string, hintId?: string, hint?: ReactNode) => (
    <>
      <h2 id="first-run-step" ref={heading} tabIndex={-1}>{text}</h2>
      {hint && <p className="muted" id={hintId}>{hint}</p>}
    </>
  );
  const row = (key: string, input: ReactNode, label: ReactNode) => (
    <label key={key} className="choice">
      {input}
      <span>{label}</span>
    </label>
  );

  if (!ready) return null;

  return (
    <section aria-labelledby="first-run-step">
      <p className="eyebrow">{fill(s.step, { n: String(at + 1), total: String(steps.length) })}</p>

      {step === "help" && (
        <>
          {/* The slogan on the first screen (Dimitri, Dec 21, 2026: "for now just put “Offering a helping hand, wherever the stack takes you”"). */}
          <p className="slogan">{t.brand.slogan}</p>
          {title(s.helpHeading)}
          <fieldset>
            <legend className="muted">{s.helpHint}</legend>
            <div className="choice-list">
              {HELP_ANSWERS.map((a) => {
                const on = answers.includes(a);
                return (
                  <ChoiceRow
                    key={a}
                    type="checkbox"
                    name="help"
                    value={a}
                    checked={on}
                    disabled={!on && answers.length >= MAX_HELP_ANSWERS}
                    onChange={(checked) => setAnswers(checked ? [...answers, a] : answers.filter((x) => x !== a))}
                    label={s.help[a]}
                    hint={s.helpHelp[a]}
                  />
                );
              })}
            </div>
            <p className="muted" role="status">{answers.length >= MAX_HELP_ANSWERS ? s.helpMax : ""}</p>
          </fieldset>
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "goalKind" && (
        <>
          {title(s.goalKindHeading)}
          <fieldset>
            <legend className="muted"><RichText text={s.goalKindHint} /></legend>
            <div className="choice-list">
              {GOAL_KINDS.map((k) => (
                <ChoiceRow key={k} type="radio" name="goal-kind" value={k} checked={goal?.kind === k} onChange={() => pickKind(k)} label={g.kinds[k]} hint={g.kindsHelp[k]} />
              ))}
            </div>
          </fieldset>
          {/* Idea 29: the goal in a few words, another way to make it precise. Typing first starts a goal of the kind "Something else". */}
          <GoalNoteInput id="goal-note" t={t} className="goal-note" value={goal?.note ?? ""} onChange={writeNote} />
          {nav({ label: s.next, onClick: () => (goal ? go("goalCost") : skipKind()) }, skipKind)}
        </>
      )}

      {step === "goalCost" && goal && (
        <>
          {title(s.goalCostHeading, "goal-cost-hint", <RichText text={fill(s.goalCostHint, { goal: goal.name })} />)}
          <label htmlFor="goal-cost">{`${g.target}: ${goal.name}`}</label>
          <MoneyInput id="goal-cost" locale={locale} value={goal.target} onChange={(n) => setGoal(goal.id, { target: n })} describedBy="goal-cost-hint" cappedNote={t.limits.amountCapped} />
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "goalSaved" && goal && (
        <>
          {title(s.goalSavedHeading, "goal-saved-hint", <RichText text={s.goalSavedHint} />)}
          <label htmlFor="goal-saved">{`${g.saved}: ${goal.name}`}</label>
          <MoneyInput id="goal-saved" locale={locale} value={goal.saved} onChange={(n) => setGoal(goal.id, { saved: n })} describedBy="goal-saved-hint" cappedNote={t.limits.amountCapped} />
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "goalDate" && goal && (() => {
        const [y, m] = goal.date.split("-").map(Number);
        return (
          <>
            {title(s.goalDateHeading, undefined, <RichText text={s.goalDateHint} />)}
            <div className="form-grid">
              <label>
                {g.dateMonth}
                <select value={m} onChange={(e) => setGoal(goal.id, { date: `${y}-${String(Number(e.target.value)).padStart(2, "0")}` })}>
                  {monthNames.map((name, i) => (
                    <option key={name} value={i + 1}>{name}</option>
                  ))}
                </select>
              </label>
              <label>
                {g.dateYear}
                <select value={y} onChange={(e) => setGoal(goal.id, { date: `${e.target.value}-${String(m).padStart(2, "0")}` })}>
                  {(years.includes(y) ? years : [y, ...years]).map((yr) => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              </label>
            </div>
            {nav({ label: s.next, onClick: forward })}
          </>
        );
      })()}

      {step === "goalPace" && goal && (
        <>
          {title(s.paceHeading)}
          <fieldset>
            <legend className="muted"><RichText text={fill(s.paceHint, { goal: goal.name })} /></legend>
            <div className="choice-list">
              {(["aggressive", "around"] as const).map((pace) => (
                <ChoiceRow
                  key={pace}
                  type="radio"
                  name="pace"
                  value={pace}
                  checked={paceChosen.includes(goal.id) && goal.pace === pace}
                  onChange={() => choosePace(pace)}
                  label={<strong>{fill(pace === "aggressive" ? s.paceAggressive : s.paceAround, { amount: money(goalPlan(goal, today, pace).monthly) })}</strong>}
                  hint={pace === "aggressive" ? s.paceAggressiveHelp : s.paceAroundHelp}
                />
              ))}
            </div>
          </fieldset>
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "goals" && (
        <>
          {title(s.goalsHeading, undefined, <RichText text={s.goalsHint} />)}
          <ul className="list">
            {goals.map((x) => (
              <li key={x.id} className="member-row">
                <span>
                  {fill(s.planGoalLine, { name: x.name, target: money(x.target), date: formatMonth(x.date, locale), monthly: money(goalsMonthly([x], today)) })}
                </span>
                <button type="button" className="btn secondary btn-small" onClick={() => removeGoal(x.id)} aria-label={`${g.remove}: ${x.name}`}>{g.remove}</button>
              </li>
            ))}
          </ul>
          {goals.length < MAX_GOALS && (
            <p><button type="button" className="btn secondary" onClick={addAnother}>{s.addAnother}</button></p>
          )}
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "province" && (
        <>
          {title(s.provinceHeading)}
          <fieldset>
            <legend className="muted">{s.provinceHint}</legend>
            <div className="choice-list">
              {PROVINCE_CODES.map((code) => row(code, <input type="radio" name="province" checked={profile.province === code} onChange={() => update({ province: code })} />, PROVINCES[code].name))}
            </div>
          </fieldset>
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "pay" && (
        <>
          {title(s.payHeading, "pay-hint", <RichText text={s.payHint} />)}
          <label htmlFor="pay">{s.payLabel}</label>
          <MoneyInput id="pay" locale={locale} value={profile.income} onChange={(n) => update({ income: n })} describedBy="pay-hint" cappedNote={t.limits.amountCapped} />
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "freq" && (
        <>
          {title(s.freqHeading)}
          <fieldset>
            <legend className="visually-hidden">{s.freqHeading}</legend>
            <div className="choice-list">
              {PAY_FREQUENCIES.map((f) => (
                <ChoiceRow
                  key={f}
                  type="radio"
                  name="freq"
                  value={f}
                  checked={profile.budget.payFrequency === f}
                  onChange={() => update({ budget: { ...profile.budget, payFrequency: f } })}
                  label={t.budget[FREQ_LABEL[f]]}
                  hint={s.freqHelp[f]}
                />
              ))}
            </div>
          </fieldset>
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "rrsp" && (
        <>
          {title(s.rrspHeading, "rrsp-hint", <RichText text={s.rrspHint} />)}
          <label htmlFor="rrsp">{s.rrspLabel}</label>
          <MoneyInput id="rrsp" locale={locale} value={profile.rrsp} onChange={(n) => update({ rrsp: n })} describedBy="rrsp-hint" cappedNote={t.limits.amountCapped} />
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "cards" && (
        <>
          {title(s.cardsHeading)}
          <fieldset>
            <legend className="muted"><RichText text={s.cardsHint} /></legend>
            <div className="choice-list">
              {SETUP_CARDS.map((v) => (
                <ChoiceRow key={v} type="radio" name="setup-cards" value={v} checked={profile.setup.cards === v} onChange={() => answer({ cards: v })} label={s[v]} hint={<RichText text={s.cardsHelp[v]} />} />
              ))}
            </div>
          </fieldset>
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "housing" && (
        <>
          {title(s.housingHeading)}
          <fieldset>
            <legend className="muted">{s.housingHint}</legend>
            <div className="choice-list">
              {SETUP_HOUSING.map((v) => (
                <ChoiceRow key={v} type="radio" name="setup-housing" value={v} checked={profile.setup.housing === v} onChange={() => answer({ housing: v })} label={s.housing[v]} hint={<RichText text={s.housingHelp[v]} />} />
              ))}
            </div>
          </fieldset>
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "invest" && (
        <>
          {title(s.investHeading)}
          <fieldset>
            <legend className="muted"><RichText text={s.investHint} /></legend>
            <div className="choice-list">
              {SETUP_INVEST.map((v) => (
                <ChoiceRow key={v} type="radio" name="setup-invest" value={v} checked={profile.setup.invest === v} onChange={() => answer({ invest: v })} label={s.invest[v]} hint={<RichText text={s.investHelp[v]} />} />
              ))}
            </div>
          </fieldset>
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "shares" && (
        <>
          {title(s.sharesHeading)}
          <fieldset>
            <legend className="muted">{s.sharesHint}</legend>
            <div className="choice-list">
              {SETUP_SHARES.map((v) => (
                <ChoiceRow key={v} type="radio" name="setup-shares" value={v} checked={profile.setup.shares === v} onChange={() => answer({ shares: v })} label={s[v]} hint={<RichText text={s.sharesHelp[v]} />} />
              ))}
            </div>
          </fieldset>
          {nav({ label: s.next, onClick: forward })}
        </>
      )}

      {step === "plan" && (
        <>
          {title(s.planHeading)}
          <fieldset>
            <legend className="muted">{s.planHint}</legend>
            <div className="choice-list">
              {stacksFor(answers, goals.length > 0, setup).map((id) =>
                row(
                  id,
                  <input
                    type="checkbox"
                    checked={stacksOn.includes(id)}
                    onChange={(e) => setStacksOn(e.target.checked ? stacksFor(answers, goals.length > 0, setup).filter((x) => x === id || stacksOn.includes(x)) : stacksOn.filter((x) => x !== id))}
                  />,
                  <RichText text={t.stacks.names[id]} />,
                ),
              )}
            </div>
          </fieldset>
          <h3>{s.planGoals}</h3>
          {goals.length === 0 ? (
            <p className="muted">{s.planNoGoals}</p>
          ) : (
            <>
              <ul>
                {goals.map((x) => (
                  <li key={x.id}>
                    {fill(s.planGoalLine, { name: x.name, target: money(x.target), date: formatMonth(x.date, locale), monthly: money(goalsMonthly([x], today)) })}
                  </li>
                ))}
              </ul>
              <p><strong>{fill(s.planTotal, { amount: money(goalsTotal) })}</strong></p>
            </>
          )}
          {nav({ label: s.next, onClick: finishPlan })}
        </>
      )}

      {step === "result" && (() => {
        const [cardsPart, rrspPart] = check.parts;
        const finds = [
          cardsPart.counted && cardsPart.amount > 0 && cardsPart.best && {
            key: "cards",
            line: fill(t.check.cardsLine, { best: `${cardsPart.best.issuer} ${cardsPart.best.name}`, amount: money(cardsPart.amount) }),
            source: fill(s.resultCardsSource, { date: formatDay(cardsPart.best.checkedOn, locale) }),
          },
          rrspPart.counted && rrspPart.amount > 0 && {
            key: "rrsp",
            line: fill(t.check.rrspLine, { contribution: money(rrspPart.contribution), amount: money(rrspPart.amount) }),
            source: fill(s.resultRrspSource, { year: String(CURRENT_TAX_YEAR), date: formatDay(CURRENT_TAX_YEAR_READ_ON, locale) }),
          },
          benefits > 0 && { key: "benefits", line: fill(t.check.benefitsLine, { count: String(benefits) }), source: s.resultBenefitsSource },
        ].filter(Boolean).slice(0, 3) as { key: string; line: string; source: string }[];
        const found = check.total > 0;
        const pay = perPayday > 0 ? <Figure locale={locale} labels={t.figure} source={DERIVED} amount={perPayday} line={s.resultPay} size={found ? "tile" : "headline"} /> : <p className="muted">{s.resultNoPay}</p>;
        return (
          <>
            {title(s.resultHeading)}
            {found ? (
              <Figure locale={locale} labels={t.figure} source={DERIVED} amount={check.total} line={t.check.found} />
            ) : (
              <>
                <p className="stat-value">{s.resultNothing}</p>
                <p className="muted"><RichText text={s.resultNothingHint} /></p>
                {pay}
              </>
            )}
            {finds.length > 0 && (
              <>
              <h3 id="finds-heading" className="visually-hidden"><RichText text={s.resultFindsLabel} /></h3>
              <ul className="finds" aria-labelledby="finds-heading">
                {finds.map((f) => (
                  <Card as="li" key={f.key}>
                    <p className="flush-top"><RichText text={f.line} /></p>
                    <p className="figure-source">{f.source}</p>
                  </Card>
                ))}
              </ul>
              </>
            )}
            {found && pay}
            <p className="muted">{s.resultNfa}</p>
            {signedIn ? (
              <p>{s.saveSignedIn}</p>
            ) : canSave ? (
              <details>
                <summary>{s.saveHeading}</summary>
                <p className="muted">{s.saveHint}</p>
                <SignInForm t={t} />
              </details>
            ) : null}
            <div className="btn-row align-end">
              <button type="button" className="btn secondary" onClick={back}>{s.back}</button>
              <Link href="/">{s.resultHome}</Link>
              <Link className="btn" href="/check">{s.resultOpen}</Link>
            </div>
          </>
        );
      })()}
    </section>
  );
}
