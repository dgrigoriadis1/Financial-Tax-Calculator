"use client";

import Link from "next/link";
import { Card } from "@/components/Card";
import { useMemo } from "react";
import { Figure } from "@/components/Figure";
import { GoalsEditor } from "@/components/GoalsEditor";
import type { Plan } from "@/lib/budget/engine";
import { checkGoals } from "@/lib/goals/engine";
import type { Goal } from "@/lib/goals/schema";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { DERIVED } from "@/lib/profile/source";
import { useMasked } from "@/lib/ui/HideAmounts";
import { formatMoney, formatMonth } from "@/lib/ui/money";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

interface Props {
  t: Dictionary;
  locale: Locale;
  today: string;
  plan: Plan;
  /** True when there's pay to compare spending with. */
  paid: boolean;
  goals: Goal[];
  setGoals: (goals: Goal[]) => void;
  onRemove: (goal: Goal) => void;
}

/**
 * Goals in the living budget: each goal's monthly set-aside, then the goal-vs-spending check
 * (Dimitri, Dec 21, 2026: "you could see that if your current spending patterns are above or
 * under the goals you're trying to set"). Spending is what the person typed or applied from a
 * statement; live bank sync is not built.
 */
export function Goals({ t, locale, today, plan, paid, goals, setGoals, onRemove }: Props) {
  const g = t.goals;
  const money = useMasked((n: number) => formatMoney(n, locale));
  const signed = useMasked((n: number) => formatMoney(n, locale, { signed: true }));
  const month = plan.months[0];
  const check = useMemo(
    () => (month ? checkGoals({ pay: month.pay, regular: month.regular, everyday: month.everyday, setAside: month.setAside }, goals, today) : null),
    [month, goals, today],
  );
  const names = Object.fromEntries(goals.map((x) => [x.id, x.name]));

  return (
    <Card as="section" className="space-below" aria-labelledby="goals">
      <h2 id="goals" className="flush-top">{g.heading}</h2>
      <p className="muted">{g.intro}</p>
      <GoalsEditor t={t} locale={locale} today={today} goals={goals} onChange={setGoals} onRemove={onRemove} paydaysPerYear={plan.paydaysPerYear} />
      <p className="muted">{g.nextLead} <Link href="/tools/next-1000">{t.nav.next1000}</Link></p>
      <p className="muted">{g.rainyLead} <Link href="/tools/rainy-day">{t.nav.rainyDay}</Link></p>

      {check && check.status !== "none" && (
        <div>
          <h3>{g.checkHeading}</h3>
          {!paid ? (
            <p className="notice">{g.checkNeedPay}</p>
          ) : (
            <>
              <Figure
                locale={locale}
                labels={t.figure}
                source={DERIVED}
                amount={Math.abs(check.gap)}
                line={check.status === "over" ? g.checkOver : g.checkUnder}
                owed={check.status === "over"}
                live
              />
              {check.status === "under" ? (
                <p>{g.checkUnderNext}</p>
              ) : check.room <= 0 ? (
                <p>{g.checkOverNoRoom}</p>
              ) : (
                <p>{fill(g.checkOverNext, { limit: money(check.everydayLimit), everyday: money(check.everyday) })}</p>
              )}
              {check.status === "over" && (
                <ul>
                  {check.projections.map((p) =>
                    p.atToday === null ? (
                      <li key={p.id}>{fill(g.projStuck, { name: names[p.id] ?? "" })}</li>
                    ) : p.late && p.late > 0 ? (
                      <li key={p.id}>
                        {fill(p.late === 1 ? g.projLateOne : g.projLate, { name: names[p.id] ?? "", date: formatMonth(p.atToday, locale), n: String(p.late) })}
                      </li>
                    ) : (
                      <li key={p.id}>{fill(g.projOnPace, { name: names[p.id] ?? "", date: formatMonth(p.atToday, locale) })}</li>
                    ),
                  )}
                </ul>
              )}
              {check.status === "over" && check.needAround < check.need && (
                <p>{fill(g.checkAround, { amount: money(check.needAround), need: money(check.need) })}</p>
              )}
              <details>
                <summary>{g.math}</summary>
                <ul>
                  <li>{fill(g.mathPay, { amount: money(month.pay) })}</li>
                  <li>{fill(g.mathRegular, { amount: money(month.regular) })}</li>
                  <li>{fill(g.mathSetAside, { amount: money(month.setAside) })}</li>
                  <li>{fill(g.mathEveryday, { amount: money(check.everyday) })}</li>
                  <li><strong>{fill(g.mathRoom, { amount: money(check.room) })}</strong></li>
                  <li>{fill(g.mathNeed, { amount: money(check.need) })}</li>
                  <li><strong>{fill(g.mathGap, { amount: signed(check.gap) })}</strong></li>
                </ul>
                <p className="muted">{g.mathRule}</p>
              </details>
              <p className="muted">{g.spendSource}</p>
            </>
          )}
        </div>
      )}
    </Card>
  );
}
