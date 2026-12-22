"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Card } from "@/components/Card";
import { newGoal } from "@/components/GoalsEditor";
import { MoneyInput } from "@/components/MoneyInput";
import { RichText } from "@/components/RichText";
import { todayIso } from "@/lib/budget/engine";
import { visibleStacks } from "@/lib/dashboard/stacks";
import { goalsMonthly } from "@/lib/goals/engine";
import { GOAL_KINDS, type GoalKind } from "@/lib/goals/schema";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { AIM_HORIZONS, AIM_PACES, AIM_WANTS, aimDate, aimQuestions, finishAims, type AimQuestion, type Aims } from "@/lib/profile/aims";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { hasDetails } from "@/lib/profile/schema";
import { useMasked } from "@/lib/ui/HideAmounts";
import { formatMoney, formatMonth } from "@/lib/ui/money";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

type Screen = AimQuestion | "done";

/**
 * Setup, part 2 (docs/design/onboarding.md, "Part 2: after you're in"). Part 1 at /start is the
 * same for everyone; once the person is in, Home shows this card: four quick questions about
 * their goals, one a screen, each skippable, never in the way (Not now puts it away; Settings
 * brings it back). Answers go into the shared profile as they're given; Finish adds the goal on
 * their mind to the budget, sets the pace and puts the stacks that fit them first
 * (lib/profile/aims.ts). On Settings the same questions can be answered again or hidden.
 */
export function GoalsIntro({ t, locale, place }: { t: Dictionary; locale: Locale; place: "home" | "settings" }) {
  const a = t.aims;
  const st = t.settings;
  const { profile, ready, update } = useProfile();
  const today = useMemo(() => todayIso(), []);
  const money = useMasked((n: number) => formatMoney(n, locale));
  const [screen, setScreen] = useState<Screen | null>(null);
  const [cost, setCost] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [screen]);

  const aims = profile.aims;
  const questions = aimQuestions(aims, profile.goals.length);
  const at = screen && screen !== "done" ? Math.max(0, questions.indexOf(screen)) : 0;
  const makeGoal = (kind: GoalKind) => newGoal(t, today, kind);
  const shown = visibleStacks(profile.stacks, profile);
  const current = { goals: profile.goals, stacks: profile.stacks, setup: profile.setup };
  // The goals as they'd be after Finish, at each pace, for the pace screen's amounts.
  const preview = (pace: Aims["pace"]) => finishAims(current, { ...aims, pace }, today, makeGoal, cost, shown).goals;

  const answer = (change: Partial<Aims>) => update({ aims: { ...aims, ...change } });
  const go = (next: Screen | null) => {
    moved.current = true;
    setScreen(next);
  };
  const finish = () => {
    const done = finishAims(current, aims, today, makeGoal, cost, shown);
    update({ aims: done.aims, goals: done.goals, stacks: done.stacks });
    go("done");
  };
  const forward = () => (at + 1 < questions.length ? go(questions[at + 1]) : finish());
  const back = () => go(questions[Math.max(0, at - 1)]);
  const start = () => {
    setCost(0);
    go(questions[0]);
  };

  if (!ready) return null;
  if (place === "home" && screen === null && (aims.state !== "" || !hasDetails(profile))) return null;

  const title = (text: ReactNode, hint?: ReactNode, hintId?: string) => (
    <>
      <h2 id="aims-step" ref={heading} tabIndex={-1} className="flush-top">
        {text}
      </h2>
      {hint && <p className="muted" id={hintId}>{hint}</p>}
    </>
  );
  const row = (key: string, input: ReactNode, label: ReactNode) => (
    <label key={key} className="choice">
      {input}
      <span>{label}</span>
    </label>
  );
  const nav = (last: boolean) => (
    <div className="btn-row">
      {at > 0 && <button type="button" className="btn secondary" onClick={back}>{a.back}</button>}
      <button type="button" className="btn secondary" onClick={forward}>{a.skip}</button>
      <button type="button" className="btn" onClick={forward}>{last ? a.finish : a.next}</button>
    </div>
  );

  // Closed: on Home, the invitation card; on Settings, what's answered and the ways to change it.
  if (screen === null) {
    if (place === "home") {
      return (
        <Card as="section" className="space-below" aria-labelledby="aims-card" data-aims="card">
          <h2 id="aims-card" className="flush-top">{a.cardTitle}</h2>
          <p className="muted"><RichText text={a.cardBody} /></p>
          <div className="btn-row flush-bottom">
            <button type="button" className="btn" onClick={start}>{a.cardStart}</button>
            <button type="button" className="btn secondary" onClick={() => answer({ state: "dismissed" })}>{a.cardLater}</button>
          </div>
        </Card>
      );
    }
    return (
      <Card as="section" aria-labelledby="settings-aims" data-group="aims">
        <h2 id="settings-aims" className="minor">{st.aimsTitle}</h2>
        <p className="muted"><RichText text={aims.state === "done" ? st.aimsDone : aims.state === "dismissed" ? st.aimsOff : st.aimsOpen} /></p>
        <div className="btn-row flush-bottom">
          <button type="button" className="btn secondary" onClick={start}>{aims.state === "done" ? st.aimsRedo : st.aimsStart}</button>
          {aims.state === "" && (
            <button type="button" className="btn secondary" onClick={() => answer({ state: "dismissed" })}>{st.aimsHide}</button>
          )}
        </div>
      </Card>
    );
  }

  const last = at === questions.length - 1;
  const next = aims.next;
  const has = next !== "" && next !== "none" && profile.goals.some((g) => g.kind === next);

  return (
    <Card as="section" className="space-below" aria-labelledby="aims-step" data-aims={screen}>
      {screen !== "done" && <p className="eyebrow flush-top">{fill(a.step, { n: String(at + 1), total: String(questions.length) })}</p>}

      {screen === "want" && (
        <>
          {title(<RichText text={a.wantHeading} />)}
          <fieldset>
            <legend className="muted">{a.wantHint}</legend>
            <div className="choice-list">
              {AIM_WANTS.map((w) =>
                row(
                  w,
                  <input type="radio" name="aims-want" checked={aims.want === w} onChange={() => answer({ want: w })} />,
                  <>
                    <strong>{a.wants[w]}</strong>
                    <br />
                    <span className="muted">{a.wantHelp[w]}</span>
                  </>,
                ),
              )}
            </div>
          </fieldset>
          {nav(last)}
        </>
      )}

      {screen === "horizon" && (
        <>
          {title(a.horizonHeading)}
          <fieldset>
            <legend className="muted">{a.horizonHint}</legend>
            <div className="choice-list">
              {AIM_HORIZONS.map((h) => row(h, <input type="radio" name="aims-horizon" checked={aims.horizon === h} onChange={() => answer({ horizon: h })} />, a.horizons[h]))}
            </div>
          </fieldset>
          {nav(last)}
        </>
      )}

      {screen === "next" && (
        <>
          {title(a.nextHeading)}
          <fieldset>
            <legend className="muted">{a.nextHint}</legend>
            <div className="choice-list">
              {GOAL_KINDS.map((k) => row(k, <input type="radio" name="aims-next" checked={next === k} onChange={() => answer({ next: k })} />, t.goals.kinds[k]))}
              {row("none", <input type="radio" name="aims-next" checked={next === "none"} onChange={() => answer({ next: "none" })} />, a.nextNone)}
            </div>
          </fieldset>
          {has && <p className="muted"><RichText text={a.nextHave} /></p>}
          {next !== "" && next !== "none" && !has && (
            <div className="form-narrow space-above">
              <label htmlFor="aims-cost">{a.costLabel}</label>
              <MoneyInput id="aims-cost" locale={locale} value={cost} onChange={setCost} describedBy="aims-cost-hint" cappedNote={t.limits.amountCapped} />
              <p className="muted" id="aims-cost-hint"><RichText text={fill(a.costHint, { date: formatMonth(aimDate(today, aims.horizon), locale) })} /></p>
            </div>
          )}
          {nav(last)}
        </>
      )}

      {screen === "pace" && (
        <>
          {title(a.paceHeading)}
          <fieldset>
            <legend className="muted"><RichText text={a.paceHint} /></legend>
            <div className="choice-list">
              {AIM_PACES.map((p) =>
                row(
                  p,
                  <input type="radio" name="aims-pace" checked={aims.pace === p} onChange={() => answer({ pace: p })} />,
                  <>
                    <strong>{a.paces[p]}</strong>
                    <br />
                    <span>{fill(a.paceAmount, { amount: money(goalsMonthly(preview(p), today, p)) })}</span>
                    <br />
                    <span className="muted">{a.paceHelp[p]}</span>
                  </>,
                ),
              )}
            </div>
          </fieldset>
          {nav(last)}
        </>
      )}

      {screen === "done" && (
        <>
          {title(a.doneHeading, <RichText text={profile.goals.length > 0 ? a.doneGoals : a.doneNoGoals} />)}
          {profile.goals.length > 0 && (
            <>
              <ul className="list">
                {profile.goals.map((g) => (
                  <li key={g.id}>
                    {g.target > 0
                      ? fill(a.doneGoalLine, { name: g.name, date: formatMonth(g.date, locale), monthly: money(goalsMonthly([g], today)) })
                      : fill(a.doneGoalNoCost, { name: g.name, date: formatMonth(g.date, locale) })}
                  </li>
                ))}
              </ul>
              <p>{fill(a.doneTotal, { amount: money(goalsMonthly(profile.goals, today)) })}</p>
            </>
          )}
          {shown.length > 0 && <p className="muted"><RichText text={fill(a.doneHome, { name: t.stacks.names[shown[0]] })} /></p>}
          <div className="btn-row flush-bottom">
            <Link className="btn" href="/budget#goals">{a.doneBudget}</Link>
            {place === "home" ? (
              <button type="button" className="btn secondary" onClick={() => go(null)}>{a.doneClose}</button>
            ) : (
              <Link className="btn secondary" href="/dashboard">{a.doneClose}</Link>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
