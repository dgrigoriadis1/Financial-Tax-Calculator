"use client";

import Link from "next/link";
import { useMasked } from "@/lib/ui/HideAmounts";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { RATE_CHANGE, rateChangeCost } from "@/lib/rates/prime";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

export function RateChange({ t, locale }: { t: Dictionary; locale: Locale }) {
  const r = t.rate;
  const { profile, update } = useProfile();
  const cost = rateChangeCost(profile.variableDebt);
  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((n: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const pct = (n: number) => new Intl.NumberFormat(fmt, { style: "percent", minimumFractionDigits: 2 }).format(n / 100);
  const dateName = (d: string) =>
    new Intl.DateTimeFormat(fmt, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  const rose = RATE_CHANGE.change > 0;

  return (
    <div>
      <p className="muted"><RichText text={t.profile.sharedNote} /> <Link href="/profile">{t.profile.linkShort}</Link></p>
      <section className="card" style={{ marginBottom: 18 }}>
        <h2 style={{ marginTop: 0 }}>{r.latestHeading}</h2>
        <p>
          {fill(rose ? r.latestUp : r.latestDown, {
            date: dateName(RATE_CHANGE.decidedOn),
            change: pct(Math.abs(RATE_CHANGE.change)),
            policy: pct(RATE_CHANGE.policyRate),
            prime: pct(RATE_CHANGE.prime),
            effective: dateName(RATE_CHANGE.primeEffective),
          })}
        </p>
        <p className="muted">{fill(r.next, { date: dateName(RATE_CHANGE.nextAnnouncement) })}</p>
      </section>

      <fieldset>
        <legend>{r.debtHeading}</legend>
        <label>
          {r.debt}
          <input
            type="number"
            inputMode="decimal"
            min={0}
            step={1000}
            value={profile.variableDebt || ""}
            onChange={(e) => update({ variableDebt: Number(e.target.value) || 0 })}
          />
          <span className="muted">{r.debtHint}</span>
        </label>
      </fieldset>

      <section aria-live="polite">
        {profile.variableDebt > 0 ? (
          <>
            <p className="stat-value">{fill(rose ? r.costUp : r.costDown, { yearly: money(Math.abs(cost.yearly)), monthly: money(Math.abs(cost.monthly)) })}</p>
            <p className="muted">{fill(r.math, { balance: money(profile.variableDebt), change: pct(Math.abs(RATE_CHANGE.change)) })}</p>
            <p className="muted">{r.fixedPayments}</p>
          </>
        ) : (
          <p className="muted">{r.enterDebt}</p>
        )}
      </section>

      <p className="muted">
        {fill(r.sources, { date: dateName(RATE_CHANGE.checkedOn) })}{" "}
        <a href={RATE_CHANGE.bankOfCanadaSource} rel="noopener noreferrer" target="_blank">{r.sourceBoc}</a>
        {" · "}
        <a href={RATE_CHANGE.primeSource} rel="noopener noreferrer" target="_blank">{r.sourcePrime}</a>
      </p>
    </div>
  );
}
