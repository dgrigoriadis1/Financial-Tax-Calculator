"use client";

import Link from "next/link";
import { humanDate } from "@/lib/ui/dates";
import { useRef } from "react";
import { reinsert, UndoToast, useUndo } from "@/components/UndoToast";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { withLinked } from "@/lib/profile/source";
import { DEBT_KINDS, MAX_DEBTS, type Debt, type DebtKind } from "@/lib/profile/schema";
import { isRevolving } from "@/lib/profile/debtKinds";
import { nextStatementDate, overallUtilization, utilization, UTILIZATION_SOURCE } from "@/lib/credit/engine";
import { typedAmount } from "@/lib/ui/money";

// Typed numbers are capped, so 50 pasted digits never reach a figure (docs/RESILIENCE.md case 13).
const num = typedAmount;

/**
 * The profile's cards and loans, shared by Next $1,000, the net worth page and the credit picture.
 * `creditLink` adds a link to the credit picture under the card statement timing (off on that page itself).
 */
export function DebtsEditor({ t, locale = "en", creditLink = true }: { t: Dictionary; locale?: "en" | "fr"; creditLink?: boolean }) {
  const n = t.next;
  const { profile, update } = useProfile();
  const { debts } = profile;
  // Typing over a balance a connection wrote makes it the person's own again (withLinked drops the emptied mark).
  const setDebt = (i: number, patch: Partial<Debt>) => update({ debts: debts.map((d, j) => (j === i ? withLinked({ ...d, ...patch }) : d)) });
  const debtsRef = useRef(debts);
  debtsRef.current = debts;
  const { removed, offer, done } = useUndo();
  const remove = (i: number) => {
    const item = debts[i];
    update({ debts: debts.filter((_, j) => j !== i) });
    offer({ name: n.kinds[item.kind], undo: () => update({ debts: reinsert(debtsRef.current, item, i) }) });
  };
  const c = t.credit;
  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const today = new Date().toISOString().slice(0, 10);
  const dateName = (iso: string) => humanDate(iso, locale, { relative: false });
  const cards = debts.filter((d) => d.kind === "card" && (d.limit ?? 0) > 0);
  const overall = overallUtilization(debts.filter((d) => isRevolving(d.kind)));
  return (
    <>
      {debts.map((d, i) => (
        <div className="form-grid" key={i}>
          <label>
            {n.kind}
            <select value={d.kind} onChange={(e) => setDebt(i, { kind: e.target.value as DebtKind })}>
              {DEBT_KINDS.map((k) => (
                <option key={k} value={k}>{n.kinds[k]}</option>
              ))}
            </select>
          </label>
          <label>
            {n.balance}
            <input type="number" inputMode="decimal" min={0} step={100} value={d.balance || ""} onChange={(e) => setDebt(i, { balance: num(e.target.value), linked: undefined })} />
          </label>
          <label>
            {n.rate}
            <input type="number" inputMode="decimal" min={0} max={60} step={0.01} value={d.rate || ""} onChange={(e) => setDebt(i, { rate: num(e.target.value) })} />
          </label>
          {isRevolving(d.kind) && (
            <label>
              {c.limit}
              <input type="number" inputMode="decimal" min={0} step={500} value={d.limit || ""} onChange={(e) => setDebt(i, { limit: num(e.target.value) })} />
            </label>
          )}
          {d.kind === "card" && (
            <label>
              {c.statementDay}
              <input type="number" inputMode="numeric" min={1} max={31} step={1} value={d.statementDay || ""} onChange={(e) => setDebt(i, { statementDay: Math.min(31, Math.floor(num(e.target.value))) })} />
            </label>
          )}
          <button type="button" className="btn secondary" onClick={() => remove(i)} aria-label={`${n.removeDebt}: ${n.kinds[d.kind]}`}>{n.removeDebt}</button>
        </div>
      ))}
      {cards.length > 0 && (
        <div>
          <h2 className="minor">{c.heading}</h2>
          <ul>
            {debts.map((d, i) => {
              const used = d.kind === "card" ? utilization(d.balance, d.limit) : null;
              if (used === null) return null;
              const next = nextStatementDate(today, d.statementDay);
              const line = c.used.replace("{n}", String(i + 1)).replace("{pct}", String(used));
              return <li key={i}>{line} {next ? c.payBefore.replace("{date}", dateName(next)) : c.addDay}</li>;
            })}
          </ul>
          {overall !== null && <p aria-live="polite" aria-atomic="true">{c.overall.replace("{pct}", String(overall))}</p>}
          <p className="muted">{c.why} <a href={UTILIZATION_SOURCE} target="_blank" rel="noopener noreferrer">{c.source}</a></p>
          {creditLink && <p><Link href="/tools/credit-score">{t.stacks.creditOpen}</Link></p>}
        </div>
      )}
      {debts.length < MAX_DEBTS && (
        <button type="button" className="btn" onClick={() => update({ debts: [...debts, { kind: "card", balance: 0, rate: 0 }] })}>{n.addDebt}</button>
      )}
      {removed && <UndoToast message={t.budget.removedLine.replace("{name}", removed.name)} undoLabel={t.budget.undo} onUndo={removed.undo} onDone={done} />}
    </>
  );
}
