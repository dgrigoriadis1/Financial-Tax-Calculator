"use client";

import { useRef } from "react";
import { reinsert, UndoToast, useUndo } from "@/components/UndoToast";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { DEBT_KINDS, MAX_DEBTS, type Debt, type DebtKind } from "@/lib/profile/schema";

const num = (raw: string) => {
  const v = Number(raw);
  return Number.isFinite(v) && v > 0 ? v : 0;
};

/** The profile's cards and loans, shared by Next $1,000 and the net worth page. */
export function DebtsEditor({ t }: { t: Dictionary }) {
  const n = t.next;
  const { profile, update } = useProfile();
  const { debts } = profile;
  const setDebt = (i: number, patch: Partial<Debt>) => update({ debts: debts.map((d, j) => (j === i ? { ...d, ...patch } : d)) });
  const debtsRef = useRef(debts);
  debtsRef.current = debts;
  const { removed, offer, done } = useUndo();
  const remove = (i: number) => {
    const item = debts[i];
    update({ debts: debts.filter((_, j) => j !== i) });
    offer({ name: n.kinds[item.kind], undo: () => update({ debts: reinsert(debtsRef.current, item, i) }) });
  };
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
            <input type="number" inputMode="decimal" min={0} step={100} value={d.balance || ""} onChange={(e) => setDebt(i, { balance: num(e.target.value) })} />
          </label>
          <label>
            {n.rate}
            <input type="number" inputMode="decimal" min={0} max={60} step={0.01} value={d.rate || ""} onChange={(e) => setDebt(i, { rate: num(e.target.value) })} />
          </label>
          <button type="button" className="btn secondary" onClick={() => remove(i)} aria-label={`${n.removeDebt}: ${n.kinds[d.kind]}`}>{n.removeDebt}</button>
        </div>
      ))}
      {debts.length < MAX_DEBTS && (
        <button type="button" className="btn" onClick={() => update({ debts: [...debts, { kind: "card", balance: 0, rate: 0 }] })}>{n.addDebt}</button>
      )}
      {removed && <UndoToast message={t.budget.removedLine.replace("{name}", removed.name)} undoLabel={t.budget.undo} onUndo={removed.undo} onDone={done} />}
    </>
  );
}
