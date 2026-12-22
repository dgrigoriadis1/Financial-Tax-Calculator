"use client";

import { humanDate } from "@/lib/ui/dates";
import { useMemo, useState } from "react";
import { useMasked } from "@/lib/ui/HideAmounts";
import Link from "next/link";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { SPEND_CATEGORIES, type SpendCategory } from "@/lib/cards/engine";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { MAX_FILE_BYTES, merchantKey, monthlyByCategory, parseStatementFile, rememberCategories, summarize, type ParseResult } from "@/lib/statement/parse";
import { TableScroll } from "@/components/TableScroll";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/** Reads the file in this browser only: nothing is uploaded, and nothing is kept unless the person applies the totals. */
export function StatementUpload({ t, locale }: { t: Dictionary; locale: Locale }) {
  const s = t.statement;
  const { profile, update } = useProfile();
  const remembered = profile.merchantCategories;
  // Categories changed on this statement, kept when the totals are used.
  const [changed, setChanged] = useState<Record<string, SpendCategory>>({});
  const [result, setResult] = useState<ParseResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, SpendCategory>>({});
  const [applied, setApplied] = useState(false);

  const summary = useMemo(() => (result ? summarize(result.transactions, overrides) : null), [result, overrides]);
  const monthly = useMemo(() => (summary ? monthlyByCategory(summary) : {}), [summary]);

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((n: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const dateName = (d: string) =>
    humanDate(d, locale, { relative: false, withYear: true });

  const onFile = async (file: File | undefined) => {
    setError(null);
    setResult(null);
    setOverrides({});
    setChanged({});
    setApplied(false);
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) return setError(s.tooBig);
    if (!/\.(csv|ofx|qfx)$/i.test(file.name) && file.type !== "text/csv") return setError(s.notCsv);
    let parsed: ParseResult;
    try {
      parsed = parseStatementFile(await file.text());
    } catch {
      // The browser couldn't read the file (moved, locked or not text).
      return setError(s.nothingFound);
    }
    if (parsed.transactions.length === 0) return setError(s.nothingFound);
    // Start from the categories the person chose on earlier statements.
    const keys = new Set(parsed.transactions.map((tr) => merchantKey(tr.description)));
    setOverrides(Object.fromEntries(Object.entries(remembered).filter(([k]) => keys.has(k))));
    setResult(parsed);
  };

  return (
    <div>
      <fieldset>
        <legend>{s.fileHeading}</legend>
        <p className="muted"><RichText text={s.privacy} /></p>
        <label>
          {s.fileLabel}
          {/* A file that can't be read marks the field (transitions doc, row 10): it shakes once and points to the message. */}
          <input type="file" accept=".csv,.ofx,.qfx,text/csv,application/x-ofx" aria-invalid={error ? true : undefined} aria-describedby={error ? "statement-error" : undefined} onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        <p className="muted">{s.howTo}</p>
      </fieldset>

      {Object.keys(remembered).length > 0 && (
        <p className="muted">
          <RichText text={fill(s.rememberedCount, { count: String(Object.keys(remembered).length) })} />{" "}
          <button type="button" className="link-button in-page underline" onClick={() => update({ merchantCategories: {} })}>
            {s.forget}
          </button>
        </p>
      )}

      {error && <p className="error" role="alert" id="statement-error"><RichText text={error} /></p>}

      {summary && result && (
        <section>
          <h2><RichText text={s.resultHeading} /></h2>
          <p aria-live="polite" aria-atomic="true">
            {fill(s.coverage, { count: String(result.transactions.length), from: dateName(summary.from), to: dateName(summary.to), total: money(summary.total) })}
          </p>
          {(result.skipped > 0 || result.unreadable > 0) && (
            <p className="muted">{fill(s.leftOut, { skipped: String(result.skipped), unreadable: String(result.unreadable) })}</p>
          )}

          <h3>{s.monthlyHeading}</h3>
          <ul className="list">
            {SPEND_CATEGORIES.filter((c) => (monthly[c] ?? 0) > 0).map((c) => (
              <li key={c}>
                <span>{t.cards.categories[c]}</span>
                <strong>{money(monthly[c] ?? 0)}</strong>
              </li>
            ))}
          </ul>

          <div className="btn-row">
            <button
              type="button"
              className="btn"
              onClick={() => {
                update({ spend: monthly, merchantCategories: rememberCategories(remembered, changed) });
                setChanged({});
                setApplied(true);
              }}
            >
              {s.apply}
            </button>
          </div>
          <p className="muted">{s.applyNote}</p>
          <p className="muted"><RichText text={s.rememberNote} /></p>
          {applied && (
            <p className="notice">
              {s.applied} <Link href="/budget">{s.back}</Link>
            </p>
          )}

          <details>
            <summary>{s.merchantsHeading}</summary>
            <p className="muted"><RichText text={s.merchantsHint} /></p>
            <TableScroll label={s.merchantsHeading}>
            <table>
              <thead>
                <tr>
                  <th scope="col">{s.colMerchant}</th>
                  <th scope="col" className="num">{s.colTotal}</th>
                  <th scope="col">{s.colCategory}</th>
                </tr>
              </thead>
              <tbody>
                {summary.merchants.map((m) => (
                  <tr key={m.key}>
                    <td>{m.key === "…" ? s.restMerchants : m.key}</td>
                    <td className="num">{money(m.total)}</td>
                    <td>
                      <select
                        aria-label={fill(s.categoryFor, { merchant: m.key })}
                        value={m.category}
                        onChange={(e) => {
                          const category = e.target.value as SpendCategory;
                          setOverrides({ ...overrides, [m.key]: category });
                          setChanged({ ...changed, [m.key]: category });
                          setApplied(false);
                        }}
                      >
                        {SPEND_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{t.cards.categories[c]}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </TableScroll>
          </details>
        </section>
      )}
    </div>
  );
}
