"use client";

import { humanDate } from "@/lib/ui/dates";
import { Card } from "@/components/Card";
import { useMemo, useRef, useState } from "react";
import { RichText } from "@/components/RichText";
import { reinsert, UndoToast, useUndo } from "@/components/UndoToast";
import { basicCesg, fullGrantDeposit, guard, GUARD_CHECKED_ON, GUARD_SOURCES, respGuard, tfsaGuard, type GuardResult } from "@/lib/guard/engine";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { MAX_RESP_CHILDREN, type GuardLog, type RespChild } from "@/lib/profile/schema";
import { todayIso } from "@/lib/budget/engine";
import { RRSP_DEADLINE } from "@/lib/room/limits";
import { useMasked } from "@/lib/ui/HideAmounts";
import { typedAmount } from "@/lib/ui/money";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

// Typed numbers are capped, so 50 pasted digits never reach a figure (docs/RESILIENCE.md case 13).
const num = typedAmount;

export function AccountGuard({ t, locale }: { t: Dictionary; locale: Locale }) {
  const g = t.guard;
  const { profile, update, ready } = useProfile();
  const log = profile.guard;
  const today = useMemo(() => todayIso(), []);
  const year = Number(today.slice(0, 4));
  const [target, setTarget] = useState("tfsa");
  const [planned, setPlanned] = useState(0);

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((v: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(v));
  const dateName = (d: string) => humanDate(d, locale, { relative: false, withYear: true });

  const set = (patch: Partial<GuardLog>) => update({ guard: { ...log, ...patch } });
  const logRef = useRef(log);
  logRef.current = log;
  const undo = useUndo();
  const removeChild = (i: number) => {
    const item = log.resp[i];
    set({ resp: log.resp.filter((_, j) => j !== i) });
    undo.offer({ name: shortName(item, i), undo: () => update({ guard: { ...logRef.current, resp: reinsert(logRef.current.resp, item, i) } }) });
  };
  const setChild = (i: number, patch: Partial<RespChild>) => set({ resp: log.resp.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  const childName = (c: RespChild, i: number) => (c.name ? fill(g.respFor, { name: c.name }) : fill(g.respUnnamed, { n: String(i + 1) }));
  const shortName = (c: RespChild, i: number) => c.name || fill(g.respUnnamed, { n: String(i + 1) });

  const rrspYear = Object.keys(RRSP_DEADLINE).map(Number).sort().find((y) => RRSP_DEADLINE[y] >= today);

  // The deposit being checked, against the account it's for.
  const respIndex = target.startsWith("resp:") ? Number(target.slice(5)) : -1;
  const child = respIndex >= 0 ? log.resp[respIndex] : undefined;
  const check: GuardResult | null =
    target === "tfsa" ? guard("tfsa", profile.tfsaRoom, log.tfsaIn, planned)
    : target === "rrsp" ? guard("rrsp", profile.rrspRoom, log.rrspIn, planned)
    : target === "fhsa" ? guard("fhsa", profile.fhsaRoom, log.fhsaIn, planned)
    : child ? respGuard(child.lifetimeIn, planned)
    : null;
  const accountName = (a: string) => (a === "tfsa" || a === "rrsp" || a === "fhsa" ? g.accounts[a] : "");

  const outcome = () => {
    if (!check || planned <= 0) return null;
    if (check.account !== "resp" && check.room === 0) return <p className="muted">{fill(g.roomNeeded, { account: accountName(check.account) })}</p>;
    if (check.over === 0) return <p>{fill(g.fits, { safe: money(Math.max(0, check.safeMax - planned)) })}</p>;
    if (check.account === "rrsp" && check.taxedExcess === 0) return <p>{fill(g.inBuffer, { over: money(check.over) })}</p>;
    if (check.account === "rrsp") return <p>{fill(g.overBuffer, { over: money(check.over), taxed: money(check.taxedExcess), tax: money(check.monthlyTax), safe: money(check.safeMax) })}</p>;
    return <p>{fill(g.over, { over: money(check.over), tax: money(check.monthlyTax), safe: money(check.safeMax) })}</p>;
  };

  const tfsa = tfsaGuard(profile.tfsaRoom, log.tfsaIn, log.tfsaOut, 0, year);
  const field = (label: string, value: number, onChange: (v: number) => void) => (
    <label>
      {label}
      <input type="number" inputMode="decimal" min={0} step={100} value={value || ""} onChange={(e) => onChange(num(e.target.value))} />
    </label>
  );

  if (!ready) return null;

  return (
    <section aria-labelledby="guard-heading">
      <h2 id="guard-heading">{g.title}</h2>
      <p className="muted"><RichText text={g.intro} /></p>

      <fieldset>
        <legend>{g.inHeading}</legend>
        {field(g.tfsaIn, log.tfsaIn, (v) => set({ tfsaIn: v }))}
        {field(g.tfsaOut, log.tfsaOut, (v) => set({ tfsaOut: v }))}
        {field(g.rrspIn, log.rrspIn, (v) => set({ rrspIn: v }))}
        {field(g.fhsaIn, log.fhsaIn, (v) => set({ fhsaIn: v }))}
      </fieldset>

      <fieldset>
        <legend>{g.respHeading}</legend>
        <p className="muted">{g.respHint}</p>
        {log.resp.map((c, i) => (
          <Card key={i}>
            <label>
              {g.childName}
              <input type="text" maxLength={40} value={c.name} onChange={(e) => setChild(i, { name: e.target.value })} />
            </label>
            <label>
              {g.childAge}
              <input type="number" inputMode="numeric" min={0} max={40} step={1} value={c.age || ""} onChange={(e) => setChild(i, { age: Math.floor(num(e.target.value)) })} />
            </label>
            {field(g.lifetimeIn, c.lifetimeIn, (v) => setChild(i, { lifetimeIn: v }))}
            {field(g.yearIn, c.yearIn, (v) => setChild(i, { yearIn: v }))}
            <button type="button" className="btn secondary" aria-label={`${g.removeChild}: ${childName(c, i)}`} onClick={() => removeChild(i)}>
              {g.removeChild}
            </button>
          </Card>
        ))}
        {log.resp.length < MAX_RESP_CHILDREN && (
          <button type="button" className="btn secondary" onClick={() => set({ resp: [...log.resp, { name: "", lifetimeIn: 0, yearIn: 0, age: 0 }] })}>
            {g.addChild}
          </button>
        )}
      </fieldset>

      <fieldset>
        <legend>{g.checkHeading}</legend>
        <label>
          {g.account}
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="tfsa">{g.accounts.tfsa}</option>
            <option value="rrsp">{g.accounts.rrsp}</option>
            <option value="fhsa">{g.accounts.fhsa}</option>
            {log.resp.map((c, i) => <option key={i} value={`resp:${i}`}>{childName(c, i)}</option>)}
          </select>
        </label>
        {field(g.planned, planned, setPlanned)}
        <div aria-live="polite" aria-atomic="true">{outcome()}</div>
      </fieldset>

      <ul>
        {profile.tfsaRoom > 0 && <li>{fill(g.leftLine, { account: g.accounts.tfsa, left: money(tfsa.left) })}</li>}
        {profile.rrspRoom > 0 && <li>{fill(g.leftLine, { account: g.accounts.rrsp, left: money(profile.rrspRoom - log.rrspIn) })}</li>}
        {profile.fhsaRoom > 0 && <li>{fill(g.leftLine, { account: g.accounts.fhsa, left: money(profile.fhsaRoom - log.fhsaIn) })}</li>}
        {log.resp.map((c, i) => (
          <li key={i}>
            {fill(g.respLine, { name: shortName(c, i), left: money(respGuard(c.lifetimeIn, 0).left) })}.{" "}
            {c.age > 17 ? g.grantNone : fill(g.grantLine, { amount: money(c.yearIn), grant: money(basicCesg(c.yearIn, c.age, 0)), full: money(fullGrantDeposit()) })}
          </li>
        ))}
      </ul>
      {log.tfsaOut > 0 && <p>{fill(g.tfsaBack, { amount: money(tfsa.comingBack), date: dateName(tfsa.backOn) })}</p>}
      <p className="muted">
        {rrspYear && <>{fill(g.rrspDeadline, { year: String(rrspYear), date: dateName(RRSP_DEADLINE[rrspYear]) })} </>}
        {g.fhsaDeadline} {log.resp.length > 0 && g.respNote}
      </p>
      <p className="muted">
        {fill(g.sources, { date: dateName(GUARD_CHECKED_ON) })}{" "}
        <a href={GUARD_SOURCES.tfsa}>{g.accounts.tfsa}</a>, <a href={GUARD_SOURCES.rrsp}>{g.accounts.rrsp}</a>, <a href={GUARD_SOURCES.fhsa}>{g.accounts.fhsa}</a>,{" "}
        <a href={GUARD_SOURCES.resp}>{g.srcResp}</a>, <a href={GUARD_SOURCES.cesg}>{g.srcCesg}</a>.
      </p>
      <p className="muted">{g.nfa}</p>
      {undo.removed && <UndoToast message={t.budget.removedLine.replace("{name}", undo.removed.name)} undoLabel={t.budget.undo} onUndo={undo.removed.undo} onDone={undo.done} />}
    </section>
  );
}
