"use client";

import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { MAX_GOAL_MONTHS, goalPlan, plusMonths } from "@/lib/goals/engine";
import { GoalCostsEditor } from "@/components/GoalCostsEditor";
import { GOAL_KINDS, GOAL_PACES, MAX_GOALS, type Goal, type GoalKind, type GoalPace } from "@/lib/goals/schema";
import { newId } from "@/lib/budget/schema";
import { GoalNoteInput } from "./GoalNoteInput";
import { useMasked } from "@/lib/ui/HideAmounts";
import Link from "next/link";
import { formatMoney, formatMonth, numberLocale, typedAmount } from "@/lib/ui/money";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/** A new goal: a year out, landing close to its date, until the person says otherwise. */
export const newGoal = (t: Dictionary, today: string, kind: GoalKind = "other"): Goal => ({
  id: newId(),
  name: kind === "other" ? t.goals.newName : t.goals.kinds[kind],
  kind,
  target: 0,
  saved: 0,
  date: plusMonths(today.slice(0, 7), 12),
  pace: "around",
});

interface Props {
  t: Dictionary;
  locale: Locale;
  today: string;
  goals: Goal[];
  onChange: (goals: Goal[]) => void;
  /** Called with a removed goal, so the page can offer Undo. */
  onRemove?: (goal: Goal) => void;
  /** Paydays a year, from the budget's pay schedule, for the "a payday" figure. */
  paydaysPerYear: number;
  /** The pace field; the first run asks for the pace once, on its own screen. */
  showPace?: boolean;
}

/**
 * Goals as a short form, one row of fields per goal, each with the monthly set-aside it becomes.
 * Used in the living budget (/budget), where goals are added, edited and made vaguer or more precise at any
 * time after setup (idea 29), and every change writes to the shared profile.
 */
export function GoalsEditor({ t, locale, today, goals, onChange, onRemove, paydaysPerYear, showPace = true }: Props) {
  const g = t.goals;
  const money = useMasked((n: number) => formatMoney(n, locale));
  const thisMonth = today.slice(0, 7);
  const thisYear = Number(today.slice(0, 4));
  const years = Array.from({ length: Math.floor(MAX_GOAL_MONTHS / 12) + 1 }, (_, i) => thisYear + i);
  const monthNames = Array.from({ length: 12 }, (_, i) =>
    new Intl.DateTimeFormat(numberLocale(locale), { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2027, i, 1))),
  );
  // Typed numbers are capped, so 50 pasted digits never reach a figure (docs/RESILIENCE.md case 13).
  const num = typedAmount;
  const set = (id: string, change: Partial<Goal>) => onChange(goals.map((x) => (x.id === id ? { ...x, ...change } : x)));
  const setKind = (goal: Goal, kind: GoalKind) => {
    // A name still at a kind's default follows the new kind; a name the person typed stays.
    const defaults = [g.newName, ...GOAL_KINDS.map((k) => g.kinds[k])];
    set(goal.id, { kind, ...(defaults.includes(goal.name) || goal.name === "" ? { name: kind === "other" ? g.newName : g.kinds[kind] } : {}) });
  };
  const remove = (goal: Goal) => {
    onChange(goals.filter((x) => x.id !== goal.id));
    onRemove?.(goal);
  };

  return (
    <div>
      {goals.length === 0 && <p className="empty-state">{g.empty}</p>}
      {goals.map((goal) => {
        const plan = goalPlan(goal, today);
        const [y, m] = goal.date.split("-").map(Number);
        const payday = money((plan.monthly * 12) / paydaysPerYear);
        const line = plan.done
          ? g.lineDone
          : goal.date <= thisMonth
            ? fill(g.linePast, { monthly: money(plan.monthly) })
            : fill(plan.extra > 0 ? g.lineAround : g.lineAggressive, {
                monthly: money(plan.monthly),
                payday,
                date: formatMonth(goal.date, locale),
                late: formatMonth(plan.lands, locale),
              });
        const dateId = `goal-date-${goal.id}`;
        return (
          <div key={goal.id} className="row-divider">
            <div className="form-grid">
              <label>
                {g.kind}
                <select value={goal.kind} onChange={(e) => setKind(goal, e.target.value as GoalKind)}>
                  {GOAL_KINDS.map((k) => (
                    <option key={k} value={k}>{g.kinds[k]}</option>
                  ))}
                </select>
              </label>
              <label>
                {g.name}
                <input type="text" maxLength={60} value={goal.name} onChange={(e) => set(goal.id, { name: e.target.value })} />
              </label>
              <GoalNoteInput id={`goal-note-${goal.id}`} t={t} className="goal-note" value={goal.note ?? ""} onChange={(note) => set(goal.id, { note })} />
              {goal.costs ? null : (
                <label>
                  {g.target}
                  <input type="number" inputMode="decimal" min={0} step={100} value={goal.target || ""} onChange={(e) => set(goal.id, { target: num(e.target.value) })} />
                </label>
              )}
              <label>
                {g.saved}
                <input type="number" inputMode="decimal" min={0} step={100} value={goal.saved || ""} onChange={(e) => set(goal.id, { saved: num(e.target.value) })} />
              </label>
              <div role="group" aria-labelledby={dateId} className="form-grid">
                <span id={dateId} className="visually-hidden">{`${g.date}: ${goal.name}`}</span>
                <label>
                  {`${g.date}: ${g.dateMonth}`}
                  <select value={m} onChange={(e) => set(goal.id, { date: `${y}-${String(Number(e.target.value)).padStart(2, "0")}` })}>
                    {monthNames.map((name, i) => (
                      <option key={name} value={i + 1}>{name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {g.dateYear}
                  <select value={y} onChange={(e) => set(goal.id, { date: `${e.target.value}-${String(m).padStart(2, "0")}` })}>
                    {(years.includes(y) ? years : [y, ...years]).map((yr) => (
                      <option key={yr} value={yr}>{yr}</option>
                    ))}
                  </select>
                </label>
              </div>
              {showPace && (
                <label>
                  {g.pace}
                  <select value={goal.pace} onChange={(e) => set(goal.id, { pace: e.target.value as GoalPace })}>
                    {GOAL_PACES.map((p) => (
                      <option key={p} value={p}>{g.paces[p]}</option>
                    ))}
                  </select>
                </label>
              )}
              <div className="self-end">
                <button type="button" className="btn secondary" onClick={() => remove(goal)} aria-label={`${g.remove}: ${goal.name}`}>
                  {g.remove}
                </button>
              </div>
            </div>
            {goal.costs && <GoalCostsEditor t={t} locale={locale} goal={goal} onChange={(patch) => set(goal.id, patch)} />}
            {goal.kind === "move" && (
              <p className="muted">
                <Link href="/tools/new-place">{g.moveOpen}</Link>
              </p>
            )}
            {goal.target > 0 && <p className="muted">{line}</p>}
          </div>
        );
      })}
      {showPace && goals.length > 0 && <p className="muted">{g.paceHelp}</p>}
      {goals.length < MAX_GOALS && (
        <button type="button" className="btn secondary" onClick={() => onChange([...goals, newGoal(t, today)])}>
          {g.add}
        </button>
      )}
    </div>
  );
}
