"use client";

import { RichText } from "@/components/RichText";
import { useState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { answerCheckIn, type CheckInQuestion } from "@/lib/budget/engine";
import { newId, type Budget } from "@/lib/budget/schema";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/**
 * One-tap check-ins (backlog 10): instead of logging every expense, Anna asks
 * whether a cost came out as planned. "Yes" closes the question; a different
 * amount becomes a change from that month on, so the budget updates itself.
 */
export function CheckIns({
  t,
  questions,
  budget,
  today,
  setBudget,
  money,
  dateName,
}: {
  t: Dictionary;
  questions: CheckInQuestion[];
  budget: Budget;
  today: string;
  setBudget: (b: Budget) => void;
  money: (n: number) => string;
  dateName: (d: string) => string;
}) {
  const b = t.budget;
  const [editing, setEditing] = useState<string | null>(null);
  const [actual, setActual] = useState("");
  if (questions.length === 0) return null;

  const key = (q: CheckInQuestion) => `${q.bill}:${q.date}`;
  const answer = (q: CheckInQuestion, value: number | null) => {
    setBudget(answerCheckIn(budget, q, value, newId(), today));
    setEditing(null);
    setActual("");
  };

  return (
    <section className="card" style={{ marginBottom: 18 }} aria-live="polite">
      <h2 style={{ marginTop: 0 }}>{b.checkInHeading}</h2>
      <p className="muted"><RichText text={b.checkInIntro} /></p>
      <ul className="list">
        {questions.map((q) => (
          <li key={key(q)}>
            <span>{fill(b.checkInQuestion, { name: q.name, amount: money(q.amount), date: dateName(q.date) })}</span>
            {editing === key(q) ? (
              <span className="btn-row">
                <label>
                  {b.checkInActual}
                  <input type="number" inputMode="decimal" min={0} step={1} value={actual} onChange={(e) => setActual(e.target.value)} />
                </label>
                <button type="button" className="btn" disabled={!(Number(actual) > 0)} onClick={() => answer(q, Number(actual))}>
                  {b.checkInSave}
                </button>
              </span>
            ) : (
              <span className="btn-row">
                <button type="button" className="btn" onClick={() => answer(q, null)}>{b.checkInYes}</button>
                <button type="button" className="btn secondary" onClick={() => { setEditing(key(q)); setActual(String(q.amount)); }}>
                  {b.checkInDifferent}
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="muted">{b.checkInNote}</p>
    </section>
  );
}
