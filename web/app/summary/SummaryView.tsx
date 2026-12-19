"use client";

import Link from "next/link";
import { useMemo } from "react";
import { RichText } from "@/components/RichText";
import type { LoadedCard } from "@/lib/cards/load";
import { todayIso } from "@/lib/budget/engine";
import { buildDashboard } from "@/lib/dashboard/engine";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { feeCheck, netWorth } from "@/lib/networth/engine";
import { incomeAfterTax, incomeTotals } from "@/lib/networth/income";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { hasDetails } from "@/lib/profile/schema";
import { calculateTax, EMPTY_INPUTS, marginalRates } from "@/lib/tax/engine";
import { PROVINCES } from "@/lib/tax/provinces";
import { CURRENT_TAX_YEAR } from "@/lib/tax/years";
import { useMasked } from "@/lib/ui/HideAmounts";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/** One printable page of the person's own figures, for an advisor or accountant. */
export function SummaryView({ t, locale, cards }: { t: Dictionary; locale: Locale; cards: LoadedCard[] }) {
  const s = t.summary;
  const { profile, ready } = useProfile();
  const today = useMemo(() => todayIso(), []);
  const dash = useMemo(() => buildDashboard(profile, cards, today), [profile, cards, today]);
  const worth = useMemo(() => netWorth(profile.assets, profile.debts), [profile.assets, profile.debts]);
  const fees = useMemo(() => feeCheck(profile.assets), [profile.assets]);
  const invest = useMemo(() => incomeAfterTax(profile.province, profile.income, profile.rrsp, incomeTotals(profile.assets)), [profile]);
  const tax = useMemo(
    () => (profile.income > 0 ? calculateTax({ ...EMPTY_INPUTS, province: profile.province, year: CURRENT_TAX_YEAR, employment: profile.income, rrsp: profile.rrsp }).totalTax : 0),
    [profile.province, profile.income, profile.rrsp],
  );
  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((n: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const pct = (n: number) => new Intl.NumberFormat(fmt, { style: "percent", maximumFractionDigits: 2 }).format(n);
  const dateName = (d: string) => new Intl.DateTimeFormat(fmt, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

  if (!ready) return null;
  if (!hasDetails(profile)) {
    return (
      <p className="notice">
        {s.empty} <Link href="/check">{t.nav.moneyCheck}</Link>
      </p>
    );
  }
  const month = dash.plan?.months[0];
  const row = (label: string, value: string, key?: string) => (
    <li key={key}>
      <span>{label}</span>
      <strong>{value}</strong>
    </li>
  );

  return (
    <div className="summary">
      <div className="btn-row">
        <button type="button" className="btn" onClick={() => window.print()}>{s.print}</button>
      </div>
      <p className="muted"><RichText text={fill(s.prepared, { date: dateName(today) })} /></p>

      <h2>{s.details}</h2>
      <ul className="list">
        {row(s.province, PROVINCES[profile.province].name)}
        {profile.income > 0 && row(s.income, money(profile.income))}
        {profile.income > 0 && row(fill(s.tax, { year: String(CURRENT_TAX_YEAR) }), money(tax))}
        {profile.income > 0 && row(s.marginal, pct(marginalRates(profile.income, profile.province, CURRENT_TAX_YEAR).combined))}
      </ul>

      {worth.own + worth.owe > 0 && (
        <>
          <h2>{s.worth}: {money(worth.net)}</h2>
          <ul className="list">
            {row(s.own, money(worth.own))}
            {worth.byKind.map((k) => row(`  ${t.worth.kinds[k.kind]}`, money(k.value)))}
            {row(s.owe, money(worth.owe))}
          </ul>
        </>
      )}

      {profile.debts.some((d) => d.balance > 0) && (
        <>
          <h2>{s.debts}</h2>
          <ul>
            {profile.debts
              .filter((d) => d.balance > 0)
              .map((d, i) => (
                <li key={i}>{fill(s.debtLine, { kind: t.next.kinds[d.kind], balance: money(d.balance), rate: pct(d.rate / 100) })}</li>
              ))}
          </ul>
        </>
      )}

      {dash.plan && (
        <>
          <h2>{s.budget}</h2>
          <ul className="list">
            {row(s.pay, money(dash.plan.payPerPayday))}
            {month && row(s.leftOver, money(month.leftOver))}
          </ul>
        </>
      )}

      {(profile.rrspRoom > 0 || profile.tfsaRoom > 0 || profile.fhsaRoom > 0) && (
        <>
          <h2>{s.room}</h2>
          <ul className="list">
            {profile.rrspRoom > 0 && row(t.room.rrspTitle, money(profile.rrspRoom))}
            {profile.tfsaRoom > 0 && row(t.room.tfsaTitle, money(profile.tfsaRoom))}
            {profile.fhsaRoom > 0 && row(t.room.fhsaTitle, money(profile.fhsaRoom))}
          </ul>
        </>
      )}

      {(profile.guard.tfsaIn + profile.guard.rrspIn + profile.guard.fhsaIn > 0 || profile.guard.resp.length > 0) && (
        <>
          <h2>{t.guard.inHeading}</h2>
          <ul className="list">
            {profile.guard.tfsaIn > 0 && row(t.guard.tfsaIn, money(profile.guard.tfsaIn))}
            {profile.guard.tfsaOut > 0 && row(t.guard.tfsaOut, money(profile.guard.tfsaOut))}
            {profile.guard.rrspIn > 0 && row(t.guard.rrspIn, money(profile.guard.rrspIn))}
            {profile.guard.fhsaIn > 0 && row(t.guard.fhsaIn, money(profile.guard.fhsaIn))}
            {profile.guard.resp.map((c, i) => row(c.name ? fill(t.guard.respFor, { name: c.name }) : fill(t.guard.respUnnamed, { n: String(i + 1) }), money(c.lifetimeIn), String(i)))}
          </ul>
        </>
      )}
      {profile.studentLoanPayment > 0 && (
        <ul className="list">{row(t.loan.payment, money(profile.studentLoanPayment))}</ul>
      )}

      {(fees || invest) && (
        <ul className="list">
          {fees && row(s.fees, money(fees.yearly))}
          {invest && row(s.invest, `${money(invest.kept)} / ${money(invest.income)}`)}
        </ul>
      )}

      {dash.slips.length > 0 && (
        <>
          <h2>{fill(s.slips, { year: String(CURRENT_TAX_YEAR) })}</h2>
          <ul>
            {dash.slips.map((sl) => (
              <li key={sl.id}>{t.slips.names[sl.id]}{sl.dueOn ? `: ${fill(t.slips.due, { date: dateName(sl.dueOn) })}` : ""}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
