"use client";

import { humanDate } from "@/lib/ui/dates";
import { Card } from "@/components/Card";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DebtsEditor } from "@/components/DebtsEditor";
import { RichText } from "@/components/RichText";
import { CGEB_LAW, CWB_RATES } from "@/lib/benefits/engine";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { compareNext, debtCostOrder, NEXT_CHECKED_ON, optionLabel, type NextOption } from "@/lib/next1000/engine";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { CURRENT_TAX_YEAR } from "@/lib/tax/years";
import { useMasked } from "@/lib/ui/HideAmounts";
import { typedAmount } from "@/lib/ui/money";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

export function Next1000({ t, locale }: { t: Dictionary; locale: Locale }) {
  const n = t.next;
  const { profile, update, ready } = useProfile();
  const [amount, setAmount] = useState(1000);
  const { province, income, rrsp, rrspRoom, tfsaRoom, fhsaRoom, household, home, debts } = profile;
  const result = useMemo(
    () => compareNext({ province, income, rrspPlanned: rrsp, rrspRoom, tfsaRoom, fhsaRoom, household, home, debts, amount }),
    [province, income, rrsp, rrspRoom, tfsaRoom, fhsaRoom, household, home, debts, amount],
  );

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((v: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(v));
  const pct = (v: number) => new Intl.NumberFormat(fmt, { style: "percent", maximumFractionDigits: 2 }).format(v / 100);
  // Idea 49 (design step 18): what paying down this amount would save on each debt, highest first (facts, no advice).
  const order = useMemo(() => debtCostOrder(profile.debts, amount), [profile.debts, amount]);
  const owed = profile.debts.reduce((sum, d) => sum + Math.max(0, d.balance), 0);
  const dateName = (d: string) => humanDate(d, locale, { relative: false, withYear: true });

  // Typed numbers are capped, so 50 pasted digits never reach a figure (docs/RESILIENCE.md case 13).
  const num = typedAmount;

  const title = (o: NextOption) => optionLabel(o, debts, n, pct);
  const over = (o: NextOption) => {
    if (o.id === "rrsp") return n.overRrsp;
    if (o.id === "fhsa") return n.overFhsa;
    if (o.id === "tfsa") return n.overTfsa;
    return fill(n.overDebt, { rate: pct(debts[o.debtIndex ?? 0].rate) });
  };
  const roomNote = (o: NextOption) => {
    if (o.id === "debt") return o.room === "partly" ? <RichText text={fill(n.debtPartly, { amount: money(o.amount) })} /> : null;
    if (o.room === "partly") return <RichText text={fill(n.roomPartly, { amount: money(o.amount) })} />;
    if (o.room === "none") return n.roomNone;
    if (o.room === "unknown") return <RichText text={n.roomUnknown} />;
    return null;
  };

  // The split sends what's left to all cards and loans together, so only the first debt card offers it.
  const firstDebt = result.options.find((o) => o.id === "debt")?.debtIndex;

  if (!ready) return null;

  return (
    <div>
      <p className="muted"><RichText text={t.profile.sharedNote} /> <Link href="/profile">{t.profile.linkShort}</Link></p>
      <fieldset>
        <legend>{n.amount}</legend>
        <label>
          {n.amount}
          <input type="number" inputMode="decimal" min={0} step={100} value={amount || ""} onChange={(e) => setAmount(num(e.target.value))} />
        </label>
      </fieldset>

      <fieldset>
        <legend>{n.debtsHeading}</legend>
        <p className="muted">{n.debtsHint}</p>
        <DebtsEditor t={t} locale={locale} />
      </fieldset>

      {order.length > 1 && (
        <section aria-labelledby="debt-order-heading">
          <h2 id="debt-order-heading">{fill(n.orderHeading, { amount: money(amount) })}</h2>
          <p className="muted"><RichText text={fill(n.orderOwed, { total: money(owed) })} /></p>
          <ol className="list debt-order" data-testid="debt-order">
            {order.map((d) => (
              <li key={d.index}>
                <span>{fill(n.orderLine, { kind: n.kinds[d.kind], rate: pct(d.rate), balance: money(d.balance) })}</span>
                <strong className="num saved">{fill(n.orderSaved, { amount: money(d.saved) })}</strong>
              </li>
            ))}
          </ol>
          <p className="muted">{n.orderIntro}</p>
          {order.some((d) => d.kind === "student") && <p className="muted">{n.orderStudent}</p>}
        </section>
      )}

      <p className="muted">{n.goalsLead} <Link href="/budget#goals">{t.dash.goalsOpen}</Link></p>

      <section>
        <h2 aria-live="polite" aria-atomic="true">{fill(n.resultsHeading, { amount: money(result.amount) })}</h2>
        {income <= 0 && <p className="muted">{n.needIncome}</p>}
        <div className="cards">
          {result.options.map((o) => {
            const note = roomNote(o);
            const isTop = result.top === o;
            return (
              <Card key={o.id === "debt" ? `debt-${o.debtIndex}` : o.id}>
                <h3>{title(o)}</h3>
                {isTop && <p className="notice">{n.most}</p>}
                <p className="stat-value">{o.total > 0 ? fill(n.back, { amount: money(o.total) }) : n.backNone}</p>
                <ul className="list">
                  {o.taxBack > 0 && <li>{fill(n.taxLine, { amount: money(o.taxBack), year: String(CURRENT_TAX_YEAR) })}</li>}
                  {o.withReturn > 0 && <li>{fill(n.returnLine, { amount: money(o.withReturn), year: String(CURRENT_TAX_YEAR) })}</li>}
                  {o.benefitsLater > 0 && <li>{fill(n.laterLine, { amount: money(o.benefitsLater), from: String(CURRENT_TAX_YEAR + 1), to: String(CURRENT_TAX_YEAR + 2) })}</li>}
                  {o.interestSaved > 0 && <li>{fill(n.interestLine, { amount: money(o.interestSaved) })}</li>}
                </ul>
                {o.benefitChanges.length > 0 && (
                  <details>
                    <summary><span className="learn-more">{t.check.showMath}</span></summary>
                    <ul>
                      {o.benefitChanges.map((c) => (
                        <li key={c.id}>{fill(n.benefitLine, { name: t.benefits.names[c.id], amount: money(c.change) })}</li>
                      ))}
                    </ul>
                    <p className="muted">{n.benefitsYear}</p>
                  </details>
                )}
                {o.solidarityMayAdd && <p className="muted"><RichText text={n.solidarity} /></p>}
                <p className="muted">{over(o)}</p>
                {o.id !== "debt" || o.debtIndex === firstDebt ? (
                  profile.budget.splitTo === o.id ? (
                    <p className="muted">{n.splitSet} <Link href="/budget">{n.splitOpen}</Link></p>
                  ) : (
                    <button type="button" className="btn secondary" onClick={() => update({ budget: { ...profile.budget, splitTo: o.id } })}>{n.splitButton}</button>
                  )
                ) : null}
                {note && (
                  <p className="muted">
                    {note}
                    {o.room === "unknown" && <> <Link href="/tools/savings-room">{n.roomLink}</Link></>}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      <p className="muted">
        {fill(n.sources, { date: dateName(NEXT_CHECKED_ON) })}{" "}
        <a href={CGEB_LAW.lawSource} rel="noopener noreferrer" target="_blank">{n.lawGst}</a>
        {", "}
        <a href={CWB_RATES.lawSource} rel="noopener noreferrer" target="_blank">{n.lawCwb}</a>
      </p>
    </div>
  );
}
