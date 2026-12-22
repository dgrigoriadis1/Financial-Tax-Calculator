"use client";

import { humanDate } from "@/lib/ui/dates";
import { useMemo } from "react";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { breakEven, CPP, cppTotal, OAS, PENSIONS_CHECKED_ON, QPP_SOURCE, timingTable } from "@/lib/pensions/engine";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { useMasked } from "@/lib/ui/HideAmounts";
import { TableScroll } from "@/components/TableScroll";
import { typedAmount } from "@/lib/ui/money";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

export function PensionTiming({ t, locale }: { t: Dictionary; locale: Locale }) {
  const p = t.pensions;
  const { profile, ready, update } = useProfile();
  // Kept in the shared profile, so the figures from a Service Canada statement are typed once.
  const { cppAt65, yearsInCanada: years, otherIncome: other, untilAge: until } = profile.pensions;
  const set = (change: Partial<typeof profile.pensions>) => update({ pensions: { ...profile.pensions, ...change } });
  const setCpp = (v: number) => set({ cppAt65: v });
  const setYears = (v: number) => set({ yearsInCanada: v });
  const setOther = (v: number) => set({ otherIncome: v });
  const setUntil = (v: number) => set({ untilAge: v });

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((v: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(v));
  const dateName = (d: string) => humanDate(d, locale, { relative: false, withYear: true });
  // Typed numbers are capped, so 50 pasted digits never reach a figure (docs/RESILIENCE.md case 13).
  const num = typedAmount;

  const result = useMemo(() => timingTable({ cppAt65, yearsInCanada: years, otherIncome: other, untilAge: until }), [cppAt65, years, other, until]);
  // The age the table counts to: the engine keeps it between 71 and 105, so the words match the table while someone types.
  const untilAge = Math.min(105, Math.max(71, Math.floor(until) || 90));
  const even = useMemo(() => breakEven((s, u) => cppTotal(cppAt65, s, u), 65, 70), [cppAt65]);

  if (!ready) return null;

  return (
    <div>
      {profile.province === "QC" && (
        <p className="notice"><RichText text={p.quebec} /> <a href={QPP_SOURCE} target="_blank" rel="noopener noreferrer">{p.qppLink}</a></p>
      )}
      <fieldset>
        <legend>{p.inputs}</legend>
        <label>
          {p.cppAt65}
          <input type="number" inputMode="decimal" min={0} step={10} value={cppAt65 || ""} onChange={(e) => setCpp(num(e.target.value))} />
        </label>
        <p className="muted">{fill(p.cppHint, { max: money(CPP.max65), average: money(CPP.average65) })}</p>
        <label>
          {p.years}
          <input type="number" inputMode="numeric" min={0} max={60} step={1} value={years || ""} onChange={(e) => setYears(num(e.target.value))} />
        </label>
        <label>
          {p.other}
          <input type="number" inputMode="decimal" min={0} step={1000} value={other || ""} onChange={(e) => setOther(num(e.target.value))} />
        </label>
        <p className="muted">{fill(p.otherHint, { from: money(OAS.recoveryFrom) })}</p>
        <label>
          {p.until}
          <input type="number" inputMode="numeric" min={71} max={105} step={1} value={until || ""} onChange={(e) => setUntil(num(e.target.value))} />
        </label>
      </fieldset>

      <section>
        <h2 aria-live="polite" aria-atomic="true">{fill(p.bestHeading, { age: String(result.best), until: String(untilAge) })}</h2>
        {even !== null && <p>{fill(p.breakEven, { age: String(even) })}</p>}
        <TableScroll label={fill(p.tableCaption, { until: String(untilAge) })}>
        <table>
          <caption className="visually-hidden">{fill(p.tableCaption, { until: String(untilAge) })}</caption>
          <thead>
            <tr>
              <th scope="col">{p.colStart}</th>
              <th scope="col" className="num">{p.colCpp}</th>
              <th scope="col" className="num">{p.colOas}</th>
              <th scope="col" className="num">{fill(p.colTotal, { until: String(untilAge) })}</th>
            </tr>
          </thead>
          <tbody>
            {result.rows.map((r) => (
              <tr key={r.startAge} aria-current={r.startAge === result.best ? "true" : undefined}>
                <th scope="row">{r.startAge === result.best ? <strong>{r.startAge}</strong> : r.startAge}</th>
                <td className="num">{money(r.cppMonthly)}</td>
                <td className="num">{money(r.oasMonthly)}</td>
                <td className="num">{r.startAge === result.best ? <strong>{money(r.total)}</strong> : money(r.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </TableScroll>
        <p className="muted">{p.oasNote}</p>
      </section>

      <p className="muted">
        {fill(t.benefits.checkedOn, { date: dateName(PENSIONS_CHECKED_ON) })}{" "}
        <a href={CPP.source} target="_blank" rel="noopener noreferrer">{p.cppSource}</a>,{" "}
        <a href={OAS.amountSource} target="_blank" rel="noopener noreferrer">{p.oasSource}</a>,{" "}
        <a href={OAS.recoverySource} target="_blank" rel="noopener noreferrer">{p.recoverySource}</a>
      </p>
    </div>
  );
}
