"use client";

import { humanDate } from "@/lib/ui/dates";
import Link from "next/link";
import { useMemo } from "react";
import { RichText } from "@/components/RichText";
import { TableScroll } from "@/components/TableScroll";
import { addMonths, todayIso } from "@/lib/budget/engine";
import {
  EI_LEAVE,
  LEAVE_CHECKED_ON,
  LEAVE_PLANNED_ID,
  LEAVE_SOURCES,
  QPIP_LEAVE,
  maxParentalWeeks,
  planLeave,
  plansFor,
  type LeavePlan,
} from "@/lib/family/leave";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { useMasked } from "@/lib/ui/HideAmounts";
import { typedAmount } from "@/lib/ui/money";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

// Typed numbers are capped, so 50 pasted digits never reach a figure (docs/RESILIENCE.md case 13).
const num = typedAmount;

/** Parental leave pay planner: month-by-month take-home on leave and what to set aside before it. */
export function LeaveView({ t, locale }: { t: Dictionary; locale: Locale }) {
  const l = t.leave;
  const { profile, update } = useProfile();
  const { province, income, budget } = profile;
  const today = useMemo(() => todayIso(), []);
  const saved = budget.planned.find((p) => p.id === LEAVE_PLANNED_ID);

  // The leave plan lives in the shared profile, so it's there next time and the budget reads the same dates.
  const leave = profile.leave;
  const setLeave = (change: Partial<typeof leave>) => update({ leave: { ...leave, ...change } });
  const start = leave.start || (saved && saved.date > today ? saved.date : `${addMonths(today.slice(0, 7), 4)}-01`);
  const chosen: LeavePlan | null = leave.plan || null;
  const { birthParent, weeks, topUpPct, topUpWeeks } = leave;
  const setStart = (v: string) => setLeave({ start: v });
  const setBirthParent = (v: boolean) => setLeave({ birthParent: v });
  const setWeeks = (v: number) => setLeave({ weeks: v });
  const setTopUpPct = (v: number) => setLeave({ topUpPct: v });
  const setTopUpWeeks = (v: number) => setLeave({ topUpWeeks: v });

  const options = plansFor(province);
  const plan = chosen && options.includes(chosen) ? chosen : options[0];
  const maxWeeks = maxParentalWeeks(plan);
  const parentalWeeks = Math.min(weeks ?? maxWeeks, maxWeeks);

  const result = useMemo(() => {
    if (income <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(start)) return null;
    try {
      return planLeave({
        province,
        salary: income,
        plan,
        birthParent,
        parentalWeeks,
        start,
        today,
        topUpPct: Math.min(100, topUpPct),
        topUpWeeks: Math.min(80, Math.round(topUpWeeks)),
        payFrequency: budget.payFrequency,
        nextPayday: budget.nextPayday,
      });
    } catch {
      return null;
    }
  }, [income, start, province, plan, birthParent, parentalWeeks, today, topUpPct, topUpWeeks, budget.payFrequency, budget.nextPayday]);

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((n: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const pct = (n: number) => new Intl.NumberFormat(fmt, { style: "percent", maximumFractionDigits: 0 }).format(n);
  const day = (iso: string) =>
    humanDate(iso, locale, { relative: false, withYear: true });
  const monthName = (m: string) =>
    new Intl.DateTimeFormat(fmt, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-15T12:00:00Z`));

  const isEi = plan === "eiStandard" || plan === "eiExtended";
  const qp = QPIP_LEAVE[plan === "qpipBasic" ? "basic" : "special"];
  const sharedWeeks = String(plan === "eiExtended" ? EI_LEAVE.extendedSharedWeeks : EI_LEAVE.standardSharedWeeks);
  const inBudget = Boolean(result && saved && saved.date === start && Math.abs(saved.amount - result.gap) < 1);

  const addToBudget = () => {
    if (!result || result.gap <= 0) return;
    const item = { id: LEAVE_PLANNED_ID, name: l.budgetName, amount: result.gap, date: start, yearly: false, kind: "other" as const };
    update({ budget: { ...budget, planned: [...budget.planned.filter((p) => p.id !== LEAVE_PLANNED_ID), item] } });
  };

  if (income <= 0) {
    return (
      <p className="muted">
        {l.needIncome} <Link href="/profile">{l.profileLink}</Link>
      </p>
    );
  }

  return (
    <>
      <p className="muted"><RichText text={t.profile.sharedNote} /> <Link href="/profile">{t.profile.linkShort}</Link></p>

      <fieldset>
        <legend>{l.inputsHeading}</legend>
        <div className="form-grid">
          <label>
            {l.start}
            <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label>
            {l.plan}
            <select
              value={plan}
              onChange={(e) => {
                const next = e.target.value as LeavePlan;
                setLeave({ plan: next, weeks: maxParentalWeeks(next) });
              }}
            >
              {options.map((p) => (
                <option key={p} value={p}>{l.plans[p]}</option>
              ))}
            </select>
          </label>
          <label>
            {l.role}
            <select value={birthParent ? "birth" : "other"} onChange={(e) => setBirthParent(e.target.value === "birth")}>
              <option value="birth">{l.roleBirth}</option>
              <option value="other">{l.roleOther}</option>
            </select>
          </label>
          <label>
            {l.parentalWeeks}
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={maxWeeks}
              step={1}
              value={parentalWeeks}
              onChange={(e) => setWeeks(Math.min(maxWeeks, Math.round(num(e.target.value))))}
            />
            <span className="muted">{fill(l.weeksHint, { max: String(maxWeeks) })}</span>
          </label>
        </div>
        <details>
          <summary>{l.topUpHeading}</summary>
          <div className="form-grid">
            <label>
              {l.topUpPct}
              <input type="number" inputMode="decimal" min={0} max={100} step={1} value={topUpPct || ""} onChange={(e) => setTopUpPct(Math.min(100, num(e.target.value)))} />
            </label>
            <label>
              {l.topUpWeeks}
              <input type="number" inputMode="numeric" min={0} max={80} step={1} value={topUpWeeks || ""} onChange={(e) => setTopUpWeeks(Math.min(80, Math.round(num(e.target.value))))} />
            </label>
          </div>
          <p className="muted">{l.topUpHint}</p>
        </details>
      </fieldset>

      {result && (
        <section aria-labelledby="leave-result">
          <h2 id="leave-result">{l.resultHeading}</h2>
          <p className="stat-value" aria-live="polite" aria-atomic="true">
            {fill(l.summary, { weeks: String(result.totalWeeks), start: day(start), end: day(result.end), gap: money(result.gap) })}
          </p>
          <p>
            {result.gap <= 0
              ? l.noGap
              : result.perPayday !== null
                ? fill(l.setAside, { amount: money(result.perPayday), start: day(start), n: String(result.paydaysBefore) })
                : fill(l.noPaydays, { start: day(start), gap: money(result.gap) })}
          </p>
          {result.gap > 0 && (
            <div className="btn-row">
              {inBudget ? (
                <p>
                  {fill(l.inBudget, { start: day(start) })} <Link href="/budget">{l.openBudget}</Link>
                </p>
              ) : (
                <button type="button" className="btn" onClick={addToBudget}>
                  {saved ? l.updateBudget : l.addBudget}
                </button>
              )}
            </div>
          )}

          <h3>{l.monthsHeading}</h3>
          <TableScroll label={l.monthsHeading}>
            <table className="months">
              <thead>
                <tr>
                  <th scope="col">{l.colMonth}</th>
                  <th scope="col">{l.colUsual}</th>
                  <th scope="col">{l.colLeave}</th>
                  <th scope="col">{l.colDrop}</th>
                </tr>
              </thead>
              <tbody>
                {result.months.map((m) => (
                  <tr key={m.month}>
                    <th scope="row">{monthName(m.month)}</th>
                    <td className="num">{money(m.usual)}</td>
                    <td className="num">{money(m.takeHome)}</td>
                    <td className="num">{money(m.drop)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>

          <details>
            <summary>{l.mathHeading}</summary>
            <ul className="list">
              <li>{fill(l.mathWeekly, { salary: money(income), weekly: money(result.weeklyEarnings) })}</li>
              {result.segments.map((s, i) => (
                <li key={`${s.kind}-${i}`}>
                  {fill(l.segs[s.kind], { weeks: String(s.weeks), rate: pct(s.rate), weekly: money(s.weekly) })}
                </li>
              ))}
              <li>
                {isEi
                  ? fill(l.capEi, { cap: money(result.cap) })
                  : fill(l.capQpip, { cap: money(result.cap), year: String(result.benefitYear) })}
              </li>
              {result.maxFromEarlierYear && <li><RichText text={l.maxEarlier} /></li>}
              {result.topUpTotal > 0 && <li>{fill(l.topUpMath, { total: money(result.topUpTotal) })}</li>}
              <li>{fill(l.usualMath, { amount: money(result.usualMonthly), year: String(result.taxYear) })}</li>
              <li>{l.taxMath}</li>
              {!isEi && <li><RichText text={l.noWaitQpip} /></li>}
            </ul>
            <p className="muted"><RichText text={l.simplify} /></p>
          </details>

          <p className="muted"><RichText text={isEi ? fill(l.sharingEi, { shared: sharedWeeks, max: String(maxWeeks) }) : fill(l.sharingQpip, { extra: String(qp.extraShared), after: String(qp.extraAfter) })} /></p>
        </section>
      )}

      <section aria-labelledby="leave-sources">
        <h2 id="leave-sources">{l.sourcesHeading}</h2>
        <ul className="list">
          {isEi ? (
            <>
              <li><a href={LEAVE_SOURCES.ei} rel="noopener noreferrer" target="_blank">{fill(l.sourceEi, { date: day(EI_LEAVE.modified) })}</a></li>
              <li><a href={LEAVE_SOURCES.eiWaiting} rel="noopener noreferrer" target="_blank">{fill(l.sourceWaiting, { date: day(EI_LEAVE.waitingModified) })}</a></li>
            </>
          ) : (
            <>
              <li><a href={LEAVE_SOURCES.qpipWeeks} rel="noopener noreferrer" target="_blank">{fill(l.sourceQpipWeeks, { date: day(QPIP_LEAVE.weeksModified) })}</a></li>
              <li><a href={LEAVE_SOURCES.qpipAmount} rel="noopener noreferrer" target="_blank">{fill(l.sourceQpipAmount, { date: day(QPIP_LEAVE.amountModified) })}</a></li>
            </>
          )}
        </ul>
        <p className="muted">{fill(l.checked, { date: day(LEAVE_CHECKED_ON) })}</p>
      </section>
    </>
  );
}
