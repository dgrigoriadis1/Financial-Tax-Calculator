"use client";

import { humanDate } from "@/lib/ui/dates";
import { Card } from "@/components/Card";
import { useMemo } from "react";
import { useMasked } from "@/lib/ui/HideAmounts";
import Link from "next/link";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { useMyShared } from "@/lib/household/SharedProvider";
import { withShared } from "@/lib/household/schema";
import { PROVINCES, PROVINCE_CODES, isProvinceCode } from "@/lib/tax/provinces";
import { buildPlan, todayIso, hasPay } from "@/lib/budget/engine";
import { hasBudget } from "@/lib/budget/schema";
import { runRoom, tfsaRoomNeverContributed } from "@/lib/room/engine";
import { CHECKED_ON, DATES_SOURCE, FHSA_SOURCE, LIMITS_SOURCE } from "@/lib/room/limits";
import { typedAmount } from "@/lib/ui/money";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

export function SavingsRoom({ t, locale }: { t: Dictionary; locale: Locale }) {
  const r = t.room;
  const { profile, update } = useProfile();
  const { province, income, spend, rrsp, rrspRoom, tfsaRoom, fhsaRoom, goals } = profile;
  const { mine: shared } = useMyShared();
  const budget = useMemo(() => withShared(profile.budget, shared), [profile.budget, shared]);
  const today = useMemo(() => todayIso(), []);

  // Average left over per month across the budget's next 12 months, after goals (the dashboard counts it the same way).
  const monthlyLeftover = useMemo(() => {
    if (!hasBudget(budget) || !hasPay(income, budget)) return 0;
    const months = buildPlan({ province, income, spend, budget, goals }, today).months;
    return Math.max(0, months.reduce((s, m) => s + m.leftOver, 0) / months.length);
  }, [province, income, spend, budget, goals, today]);

  const result = useMemo(
    () => runRoom({ province, income, rrspRoom, rrspPlanned: rrsp, tfsaRoom, fhsaRoom, monthlyLeftover }, today),
    [province, income, rrspRoom, rrsp, tfsaRoom, fhsaRoom, monthlyLeftover, today],
  );

  // Kept in the shared profile (0 when not given).
  const turned18 = profile.turned18;
  const neverRoom = turned18 >= 1000 ? tfsaRoomNeverContributed(turned18, Number(today.slice(0, 4))) : 0;

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((n: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const pct = (n: number) => new Intl.NumberFormat(fmt, { style: "percent", maximumFractionDigits: 1 }).format(n);
  const dateName = (d: string) => humanDate(d, locale, { relative: false, withYear: true });
  // Typed numbers are capped, so 50 pasted digits never reach a figure (docs/RESILIENCE.md case 13).
  const num = typedAmount;
  const budgetLine = (cover: number) =>
    monthlyLeftover > 0 ? (
      <p>{fill(r.budgetCover, { monthly: money(monthlyLeftover), cover: money(cover) })}</p>
    ) : (
      <p className="muted"><RichText text={r.budgetNone} /> <Link href="/budget">{r.budgetLink}</Link></p>
    );

  return (
    <div>
      <p className="muted"><RichText text={t.profile.sharedNote} /> <Link href="/profile">{t.profile.linkShort}</Link></p>
      <fieldset>
        <legend>{r.yourRoom}</legend>
        <div className="form-grid">
          <label>
            {t.check.province}
            <select value={province} onChange={(e) => isProvinceCode(e.target.value) && update({ province: e.target.value })}>
              {PROVINCE_CODES.map((code) => (
                <option key={code} value={code}>{PROVINCES[code].name}</option>
              ))}
            </select>
          </label>
          <label>
            {t.check.income}
            <input type="number" inputMode="decimal" min={0} step={1000} value={income || ""} onChange={(e) => update({ income: num(e.target.value) })} />
          </label>
          <label>
            {r.rrspRoom}
            <input type="number" inputMode="decimal" min={0} step={100} aria-describedby="rrsp-room-hint" value={rrspRoom || ""} onChange={(e) => update({ rrspRoom: num(e.target.value) })} />
            <span id="rrsp-room-hint" className="muted">{r.rrspRoomHint} <Link href="/tools/tax-notice">{r.fromNotice}</Link></span>
          </label>
          <label>
            {r.rrspPlanned}
            <input type="number" inputMode="decimal" min={0} step={500} value={rrsp || ""} onChange={(e) => update({ rrsp: num(e.target.value) })} />
          </label>
          <label>
            {r.tfsaRoom}
            <input type="number" inputMode="decimal" min={0} step={500} aria-describedby="tfsa-room-hint" value={tfsaRoom || ""} onChange={(e) => update({ tfsaRoom: num(e.target.value) })} />
            <span id="tfsa-room-hint" className="muted">{r.tfsaRoomHint}</span>
          </label>
          <label>
            {r.fhsaRoom}
            <input type="number" inputMode="decimal" min={0} step={500} aria-describedby="fhsa-room-hint" value={fhsaRoom || ""} onChange={(e) => update({ fhsaRoom: num(e.target.value) })} />
            <span id="fhsa-room-hint" className="muted">{r.fhsaRoomHint}</span>
          </label>
        </div>
        <details>
          <summary>{r.neverTfsa}</summary>
          <div className="form-grid">
            <label>
              {r.turned18}
              <input type="number" inputMode="numeric" min={1900} max={2100} step={1} value={turned18 || ""} onChange={(e) => update({ turned18: num(e.target.value) })} />
            </label>
            {neverRoom > 0 && (
              <div className="self-end">
                <button type="button" className="btn secondary" onClick={() => update({ tfsaRoom: neverRoom })}>{fill(r.useThis, { amount: money(neverRoom) })}</button>
              </div>
            )}
          </div>
        </details>
      </fieldset>

      <section className="cards">
        <Card>
          <h2 className="minor">{r.rrspTitle}</h2>
          {result.rrsp.deadline && result.rrsp.taxYear != null ? (
            <p>{fill(r.rrspDeadline, { year: String(result.rrsp.taxYear), date: dateName(result.rrsp.deadline), days: String(result.rrsp.daysLeft) })}</p>
          ) : (
            <p className="muted">{r.rrspNoDeadline}</p>
          )}
          {result.rrsp.contribution > 0 && income > 0 ? (
            <>
              <p aria-live="polite" aria-atomic="true"><strong>{fill(r.rrspRefund, { amount: money(result.rrsp.contribution), refund: money(result.rrsp.refund) })}</strong></p>
              <p className="muted">{fill(r.rrspRate, { rate: pct(result.rrsp.marginalRate) })}</p>
              {result.rrsp.deadline && budgetLine(result.rrsp.budgetCanCover)}
            </>
          ) : (
            <p className="muted">{r.rrspEnter}</p>
          )}
        </Card>

        <Card>
          <h2 className="minor">{r.tfsaTitle}</h2>
          {tfsaRoom > 0 ? <p><strong>{fill(r.tfsaRoomLine, { room: money(tfsaRoom) })}</strong></p> : <p className="muted">{r.tfsaEnter}</p>}
          {result.tfsa.nextDate && tfsaRoom > 0 && (
            <p>{fill(r.tfsaNext, { date: dateName(result.tfsa.nextDate), amount: money(result.tfsa.nextIncrease), after: money(result.tfsa.roomAfter) })}</p>
          )}
          <p className="muted">{r.tfsaNote}</p>
        </Card>

        <Card>
          <h2 className="minor">{r.fhsaTitle}</h2>
          {result.fhsa.contribution > 0 && income > 0 ? (
            <>
              <p><strong>{fill(r.fhsaLine, { amount: money(result.fhsa.contribution), date: dateName(result.fhsa.deadline), refund: money(result.fhsa.refund) })}</strong></p>
              {budgetLine(result.fhsa.budgetCanCover)}
            </>
          ) : (
            <p className="muted">{r.fhsaEnter}</p>
          )}
          <p className="muted">{r.fhsaNote}</p>
        </Card>
      </section>

      <p className="muted">{r.eachSeparately}</p>
      <p className="muted">
        {fill(r.sources, { date: dateName(CHECKED_ON) })}{" "}
        <a href={LIMITS_SOURCE} rel="noopener noreferrer" target="_blank">{r.sourceLimits}</a>
        {", "}
        <a href={DATES_SOURCE} rel="noopener noreferrer" target="_blank">{r.sourceDates}</a>
        {" · "}
        <a href={FHSA_SOURCE} rel="noopener noreferrer" target="_blank">{r.sourceFhsa}</a>
      </p>
    </div>
  );
}
