"use client";

import { useMemo, useState } from "react";
import { RichText } from "@/components/RichText";
import { compareFx, FX_CHECKED_ON } from "@/lib/fx/engine";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useMasked } from "@/lib/ui/HideAmounts";
import { TableScroll } from "@/components/TableScroll";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

export function CurrencyCost({ t, locale }: { t: Dictionary; locale: Locale }) {
  const f = t.fx;
  const [yearly, setYearly] = useState(0);
  const [size, setSize] = useState(0);
  const [own, setOwn] = useState("");

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((v: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(v));
  const pct = (v: number) => new Intl.NumberFormat(fmt, { style: "percent", maximumFractionDigits: 2 }).format(v / 100);
  const dateName = (d: string) => new Intl.DateTimeFormat(fmt, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  const num = (raw: string) => {
    const v = Number(raw);
    return Number.isFinite(v) && v > 0 ? v : 0;
  };
  const ownPct = own.trim() === "" ? undefined : Number(own);
  const rows = useMemo(() => compareFx(yearly, size, ownPct), [yearly, size, ownPct]);

  return (
    <section>
      <h2>{f.title}</h2>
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
            <tr><th scope="col">{f.colWhere}</th><th scope="col">{f.colRate}</th><th scope="col">{f.colCost}</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <th scope="row">{r.id === "own" ? f.yourRate : <a href={r.source} target="_blank" rel="noopener noreferrer">{r.name}</a>}</th>
                <td>{pct(r.pct)}</td>
                <td>{money(r.cost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </TableScroll>
      )}
      <p className="muted"><RichText text={fill(f.note, { date: dateName(FX_CHECKED_ON) })} /></p>
    </section>
  );
}
