"use client";

import Link from "next/link";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { loanCheck, LOAN_CHECKED_ON, QC_SOURCE, RAP_CAP_SOURCE, RAP_SOURCE } from "@/lib/studentloan/engine";
import { useMasked } from "@/lib/ui/HideAmounts";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

export function StudentLoanCheck({ t, locale }: { t: Dictionary; locale: Locale }) {
  const l = t.loan;
  const { profile, update, ready } = useProfile();
  const { income, household, province, studentLoanPayment } = profile;
  const familySize = 1 + (household.partner ? 1 : 0) + household.childrenUnder6 + household.children6to17;
  const r = loanCheck({ province, familyIncome: income + household.partnerIncome, familySize, payment: studentLoanPayment });

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((v: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(v));
  const dateName = (d: string) => new Intl.DateTimeFormat(fmt, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

  if (!ready) return null;

  return (
    <section aria-labelledby="loan-heading">
      <h2 id="loan-heading">{l.title}</h2>
      <p className="muted">{l.intro}</p>
      <label>
        {l.payment}
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step={10}
          value={studentLoanPayment || ""}
          onChange={(e) => {
            const v = Number(e.target.value);
            update({ studentLoanPayment: Number.isFinite(v) && v > 0 ? v : 0 });
          }}
        />
      </label>

      {r.quebec && (
        <>
          <h3>{l.quebecHeading}</h3>
          <p>{l.quebec} <a href={QC_SOURCE[locale]}>{l.quebecLink}</a></p>
          <p className="muted">{l.federalNote}</p>
        </>
      )}

      {income <= 0 ? (
        <p className="muted">{l.needIncome} <Link href="/check">{t.nav.moneyCheck}</Link></p>
      ) : (
        <div>
          <p>{fill(l.familyLine, { size: String(r.familySize), income: money(r.monthlyIncome) })}</p>
          {r.zeroPayment ? (
            <p className="stat-value" aria-live="polite" aria-atomic="true">{fill(l.zero, { threshold: money(r.threshold) })}</p>
          ) : (
            <p aria-live="polite" aria-atomic="true">
              {fill(l.reduced, { threshold: money(r.threshold), cap: money(r.cap) })}
              {studentLoanPayment > 0 && r.overCap > 0 && <> {fill(l.overCap, { over: money(r.overCap) })}</>}
            </p>
          )}
          <p className="muted">{l.howTo} {l.provincial}</p>
        </div>
      )}
      <p className="muted">
        {fill(l.sources, { date: dateName(LOAN_CHECKED_ON) })} <a href={RAP_SOURCE}>{l.srcRap}</a>, <a href={RAP_CAP_SOURCE}>{l.srcCap}</a>
        {r.quebec ? <>, <a href={QC_SOURCE[locale]}>{l.quebecLink}</a></> : null}.
      </p>
    </section>
  );
}
