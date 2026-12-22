"use client";

import { humanDate } from "@/lib/ui/dates";
import Link from "next/link";
import { useMemo, useState } from "react";
import { RichText } from "@/components/RichText";
import { QuickQuestion } from "@/components/QuickQuestion";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { withInvestments } from "@/lib/profile/setup";
import { computeGains, GAINS_CHECKED_ON, GAINS_SOURCES, parseTrades, TEMPLATE_CSV, type TradeParse } from "@/lib/gains/engine";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { MAX_FILE_BYTES } from "@/lib/statement/parse";
import { useMasked } from "@/lib/ui/HideAmounts";
import { TableScroll } from "@/components/TableScroll";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

export function GainsTracker({ t, locale }: { t: Dictionary; locale: Locale }) {
  const g = t.gains;
  const q = t.quick.gains;
  const { profile, update } = useProfile();
  const [parsed, setParsed] = useState<TradeParse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const result = useMemo(() => (parsed && parsed.trades.length > 0 ? computeGains(parsed.trades) : null), [parsed]);

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((v: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v));
  const units = (v: number) => new Intl.NumberFormat(fmt, { maximumFractionDigits: 4 }).format(v);
  const day = (d: string) => humanDate(d, locale, { relative: false, withYear: true });

  const onFile = async (file?: File) => {
    setError(null);
    setParsed(null);
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) return setError(g.tooBig);
    let p: TradeParse;
    try {
      p = parseTrades(await file.text());
    } catch {
      // The browser couldn't read the file (moved, locked or not text).
      return setError(g.noHeader);
    }
    if (p.noHeader) return setError(g.noHeader);
    if (p.trades.length === 0 && p.foreign === 0) return setError(g.noTrades);
    setParsed(p);
  };

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([TEMPLATE_CSV + "\n"], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "anna-trades-template.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const count = (text: string, n: number) => (n > 0 ? <p className="muted">{fill(text, { count: String(n) })}</p> : null);
  const superficial = result?.years.reduce((s, y) => s + y.superficialCount, 0) ?? 0;

  return (
    <div>
      <fieldset>
        <legend>{g.fileLabel}</legend>
        <p className="muted">{g.privacy}</p>
        <label>
          {g.fileLabel}
          {/* A file that can't be read marks the field (transitions doc, row 10): it shakes once and points to the message. */}
          <input type="file" accept=".csv,text/csv" aria-invalid={error ? true : undefined} aria-describedby={error ? "gains-error" : undefined} onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        <p className="muted">{g.templateHint}</p>
        <button type="button" className="btn secondary" onClick={downloadTemplate}>{g.template}</button>
      </fieldset>

      {error && <p className="error" role="alert" id="gains-error"><RichText text={error} /></p>}

      {parsed && (
        <section>
          <div aria-live="polite" aria-atomic="true">{count(g.readNote, parsed.trades.length)}</div>
          {count(g.foreignNote, parsed.foreign)}
          {count(g.skippedNote, parsed.skipped)}
          {count(g.unreadableNote, parsed.unreadable)}
          {result && count(g.oversoldNote, result.oversold.length)}

          {result && result.years.length > 0 && (
            <>
              <h2>{g.yearsHeading}</h2>
              <TableScroll label={g.yearsHeading}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">{g.year}</th>
                    <th scope="col" className="num">{g.yearGains}</th>
                    <th scope="col" className="num">{g.yearLosses}</th>
                    <th scope="col" className="num">{g.yearNet}</th>
                    <th scope="col" className="num">{g.yearTaxable}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.years.map((y) => (
                    <tr key={y.year}>
                      <th scope="row">{y.year}</th>
                      <td className="num">{money(y.gains)}</td>
                      <td className="num">{money(y.losses)}</td>
                      <td className="num">{money(y.net)}</td>
                      <td className="num">{money(y.taxable)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </TableScroll>
              {result.years.some((y) => y.net < 0) && <p className="muted">{g.netLossNote}</p>}
              {superficial > 0 && <p className="muted">{fill(g.superficialNote, { count: String(superficial) })}</p>}
              <p className="muted">{g.toCalculator} <Link href="/tools/tax-calculator">{t.nav.taxCalculator}</Link>.</p>
            </>
          )}

          {result && result.sales.length > 0 && (
            <details>
              <summary>{g.salesHeading}</summary>
              <TableScroll label={g.salesHeading}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">{g.date}</th>
                    <th scope="col">{g.symbol}</th>
                    <th scope="col" className="num">{g.units}</th>
                    <th scope="col" className="num">{g.proceeds}</th>
                    <th scope="col" className="num">{g.acb}</th>
                    <th scope="col" className="num">{g.gain}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.sales.map((s, i) => (
                    <tr key={`${s.date}-${s.symbol}-${i}`}>
                      <td>{day(s.date)}</td>
                      <td>{s.symbol}</td>
                      <td className="num">{s.fromNegativeAcb ? "" : units(s.units)}</td>
                      <td className="num">{money(s.proceeds - s.fee)}</td>
                      <td className="num">{money(s.acb)}</td>
                      <td className="num">
                        {money(s.gain)}
                        {s.superficial && <><br /><span className="muted">{g.flagSuperficial}</span></>}
                        {s.fromNegativeAcb && <><br /><span className="muted">{g.flagRoc}</span></>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </TableScroll>
            </details>
          )}

          {result && result.holdings.length > 0 && (
            <details>
              <summary>{g.holdingsHeading}</summary>
              <TableScroll label={g.holdingsHeading}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">{g.symbol}</th>
                    <th scope="col" className="num">{g.units}</th>
                    <th scope="col" className="num">{g.acb}</th>
                    <th scope="col" className="num">{g.acbPerUnit}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.holdings.map((h) => (
                    <tr key={h.symbol}>
                      <td>{h.symbol}</td>
                      <td className="num">{units(h.units)}</td>
                      <td className="num">{money(h.acb)}</td>
                      <td className="num">{money(h.acbPerUnit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </TableScroll>
            </details>
          )}

          {result && <p className="muted">{g.t5008}</p>}
        </section>
      )}

      <p className="muted">
        {fill(g.sources, { date: day(GAINS_CHECKED_ON) })}{" "}
        <a href={GAINS_SOURCES.acb}>{g.srcAcb}</a>, <a href={GAINS_SOURCES.line12700}>{g.srcLine}</a>,{" "}
        <a href={GAINS_SOURCES.superficial}>{g.srcLosses}</a>, <a href={GAINS_SOURCES.inclusion}>{g.srcInclusion}</a>.
      </p>
      {/* Before a file is loaded the page is thin, so it ends with one easy question (design hand-off step 4, item 5). */}
      {!parsed && (
        <QuickQuestion
          name="gains"
          heading={t.quick.heading}
          question={q.question}
          note={q.note}
          options={[
            { id: "yes", label: q.options.yes, reply: q.replies.yes, href: "/net-worth", link: q.links.yes, onPick: () => update({ setup: withInvestments(profile.setup) }) },
            { id: "registered", label: q.options.registered, reply: q.replies.registered, href: "/tools/savings-room", link: q.links.registered },
            { id: "unsure", label: q.options.unsure, reply: q.replies.unsure, href: "/net-worth", link: q.links.unsure },
          ]}
        />
      )}
    </div>
  );
}
