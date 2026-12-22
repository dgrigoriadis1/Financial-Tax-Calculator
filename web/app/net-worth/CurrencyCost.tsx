"use client";

import { humanDate } from "@/lib/ui/dates";
import { useMemo } from "react";
import Link from "next/link";
import { RichText } from "@/components/RichText";
import { compareFx, FX_CHECKED_ON } from "@/lib/fx/engine";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useMasked } from "@/lib/ui/HideAmounts";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { TableScroll } from "@/components/TableScroll";
import { typedAmount } from "@/lib/ui/money";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

export function CurrencyCost({ t, locale }: { t: Dictionary; locale: Locale }) {
  const f = t.fx;
  // Kept in the shared profile, so the figures are there next time and for other tools.
  const { profile, ready, update } = useProfile();
  const { yearly, size, own } = profile.fx;
  const setFx = (change: Partial<typeof profile.fx>) => update({ fx: { ...profile.fx, ...change } });
  const setYearly = (v: number) => setFx({ yearly: v });
  const setSize = (v: number) => setFx({ size: v });
  const setOwn = (v: string) => setFx({ own: v });

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((v: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(v));
  const pct = (v: number) => new Intl.NumberFormat(fmt, { style: "percent", maximumFractionDigits: 2 }).format(v / 100);
  const dateName = (d: string) => humanDate(d, locale, { relative: false, withYear: true });
  // Typed numbers are capped, so 50 pasted digits never reach a figure (docs/RESILIENCE.md case 13).
  const num = typedAmount;
  const ownPct = own.trim() === "" ? undefined : Number(own.replace(",", "."));
  const rows = useMemo(() => compareFx(yearly, size, ownPct), [yearly, size, ownPct]);

  if (!ready) return null;

  return (
    <section aria-labelledby="currency-cost">
      <h2 id="currency-cost">{f.title}</h2>
      <p className="muted"><RichText text={f.intro} /></p>
      <fieldset>
        <legend>{f.inputs}</legend>
        <label>
          {f.yearly}
          <input type="number" inputMode="decimal" min={0} step={500} value={yearly || ""} onChange={(e) => setYearly(num(e.target.value))} />
        </label>
        <label>
          {f.size}
          <input type="number" inputMode="decimal" min={0} step={500} value={size || ""} onChange={(e) => setSize(num(e.target.value))} />
        </label>
        <label>
          {f.own}
          <input type="number" inputMode="decimal" min={0} max={5} step={0.05} value={own} onChange={(e) => setOwn(e.target.value)} />
        </label>
      </fieldset>
      {yearly > 0 && (
        <TableScroll label={f.title}>
        <table>
          <caption className="visually-hidden">{fill(f.caption, { amount: money(yearly) })}</caption>
          <thead>
            <tr><th scope="col">{f.colWhere}</th><th scope="col" className="num">{f.colRate}</th><th scope="col" className="num">{f.colCost}</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <th scope="row">{r.id === "own" ? f.yourRate : <a href={r.source} target="_blank" rel="noopener noreferrer">{r.name}</a>}</th>
                <td className="num">{pct(r.pct)}</td>
                <td className="num">{money(r.cost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </TableScroll>
      )}
      <p className="muted"><RichText text={fill(f.note, { date: dateName(FX_CHECKED_ON) })} /></p>
      <p><Link href="/tools/brokerage-cost">{t.brokerage.openFrom}</Link></p>
    </section>
  );
}
