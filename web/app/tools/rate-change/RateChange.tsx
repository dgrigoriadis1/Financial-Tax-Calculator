"use client";

import { humanDate } from "@/lib/ui/dates";
import { Card } from "@/components/Card";
import Link from "next/link";
import { useMasked } from "@/lib/ui/HideAmounts";
import { RichText } from "@/components/RichText";
import { QuickQuestion } from "@/components/QuickQuestion";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { RATE_CHANGE, rateChangeCost } from "@/lib/rates/prime";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

export function RateChange({ t, locale }: { t: Dictionary; locale: Locale }) {
  const r = t.rate;
  const q = t.quick.rate;
  const { profile, update } = useProfile();
  const cost = rateChangeCost(profile.variableDebt);
  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((n: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const pct = (n: number) => new Intl.NumberFormat(fmt, { style: "percent", minimumFractionDigits: 2 }).format(n / 100);
  const dateName = (d: string) =>
    humanDate(d, locale, { relative: false, withYear: true });
  const rose = RATE_CHANGE.change > 0;
  // Lines of credit and HELOCs already in Cards and loans (one living profile): offer their total as the variable balance.
  const linesTotal = Math.round(profile.debts.filter((d) => d.kind === "line" || d.kind === "heloc").reduce((sum, d) => sum + Math.max(0, d.balance), 0));

  return (
    <div>
      <p className="muted"><RichText text={t.profile.sharedNote} /> <Link href="/profile">{t.profile.linkShort}</Link></p>
      <Card as="section" className="space-below">
        <h2 className="flush-top">{r.latestHeading}</h2>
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
      </Card>

      <fieldset>
        <legend>{r.debtHeading}</legend>
        <label>
          {r.debt}
          <input
            id="variable-debt"
            type="number"
            inputMode="decimal"
            min={0}
            step={1000}
            value={profile.variableDebt || ""}
            onChange={(e) => update({ variableDebt: Number(e.target.value) || 0 })}
          />
          <span className="muted">{r.debtHint}</span>
        </label>
        {linesTotal > 0 && linesTotal !== profile.variableDebt && (
          <p className="muted" data-testid="rate-from-debts">
            {fill(r.fromDebts, { total: money(linesTotal) })}{" "}
            <button type="button" className="btn secondary" onClick={() => update({ variableDebt: linesTotal })}>
              {fill(r.useDebts, { total: money(linesTotal) })}
            </button>
          </p>
        )}
      </fieldset>

      <section>
        {profile.variableDebt > 0 ? (
          <>
            <p className="stat-value" aria-live="polite" aria-atomic="true">{fill(rose ? r.costUp : r.costDown, { yearly: money(Math.abs(cost.yearly)), monthly: money(Math.abs(cost.monthly)) })}</p>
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
        {", "}
        <a href={RATE_CHANGE.primeSource} rel="noopener noreferrer" target="_blank">{r.sourcePrime}</a>
      </p>

      {/* A thin page ends with one easy question (design hand-off step 4, item 5). */}
      <QuickQuestion
        name="rate"
        heading={t.quick.heading}
        question={q.question}
        note={q.note}
        options={[
          { id: "yes", label: q.options.yes, reply: q.replies.yes, focus: "variable-debt" },
          { id: "no", label: q.options.no, reply: q.replies.no, href: "/tools/next-1000", link: q.links.no },
          { id: "unsure", label: q.options.unsure, reply: q.replies.unsure, href: "/net-worth", link: q.links.unsure },
        ]}
      />
    </div>
  );
}
