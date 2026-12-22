"use client";

import { humanDate } from "@/lib/ui/dates";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useMasked } from "@/lib/ui/HideAmounts";
import { useRouter } from "next/navigation";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { addMonths, todayIso } from "@/lib/budget/engine";
import { BILL_EVERY, MAX_ITEMS, PLANNED_KINDS, newId, type Bill, type BillEvery, type Planned, type PlannedKind } from "@/lib/budget/schema";
import { MAX_MEMBERS, customSplitAddsUp, myShared, type SharedData } from "@/lib/household/schema";
import { useMyShared } from "@/lib/household/SharedProvider";
import { draftDiffers, dropDraft, keepDraft, readDraft, type SharedDraft } from "@/lib/household/draft";
import Link from "next/link";
import { settle } from "@/lib/ui/safe";
import { NETWORK, refusalMessage, type ActionRefusal, type ActionResult } from "@/lib/household/refusals";
import { createHousehold, leaveHousehold, makeInvite, saveShared, setMemberCanEdit, setNickname, type Household, type SaveResult } from "./actions";
import { typedAmount } from "@/lib/ui/money";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function SharedBudget({ t, locale, household }: { t: Dictionary; locale: Locale; household: Household | null }) {
  const s = t.shared;
  const b = t.budget;
  const router = useRouter();
  const { refresh } = useMyShared();
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved" | "error" | "network" | "conflict" | "removed" | "lookOnly" | "signedOut">("idle");
  // Why an action other than Save didn't happen, shown next to the part of the page it came from.
  const [problem, setProblem] = useState<{ reason: ActionRefusal; where: "start" | "members" | "leave" } | null>(null);
  const [seen, setSeen] = useState(household?.updatedAt ?? "");
  const [nick, setNick] = useState(household?.members.find((m) => m.isMe)?.nickname ?? "");
  const [data, setData] = useState<SharedData | null>(household?.data ?? null);
  const [invite, setInvite] = useState<{ link: string; expires: string } | null>(null);
  const [copied, setCopied] = useState(false);
  // Leaving waits 6 seconds with an Undo, instead of an "Are you sure?" box (design direction, Dec 19).
  const [leaving, setLeaving] = useState(false);
  // Changes from an earlier visit that never got saved (a closed tab, a sign-in that ended), offered back.
  const [offer, setOffer] = useState<SharedDraft | null>(null);
  const today = useMemo(() => todayIso(), []);

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((n: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const pct = (n: number) => new Intl.NumberFormat(fmt, { style: "percent", maximumFractionDigits: 1 }).format(n);
  const dateName = (iso: string) => humanDate(iso, locale, { relative: false, withYear: true });
  // Typed numbers are capped, so 50 pasted digits never reach a figure (docs/RESILIENCE.md case 13).
  const num = typedAmount;
  const everyLabel: Record<BillEvery, string> = { week: b.everyWeek, "2weeks": b.every2weeks, month: b.everyMonth, quarter: b.everyQuarter, year: b.everyYear };
  const kindLabel: Record<PlannedKind, string> = { gift: b.kindGift, birthday: b.kindBirthday, trip: b.kindTrip, outing: b.kindOuting, other: b.kindOther };
  const monthNames = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(fmt, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2027, i, 1))));

  const done = (ok: boolean) => {
    setStatus(ok ? "saved" : "error");
    if (ok) {
      setProblem(null);
      refresh();
      router.refresh();
    }
  };
  /** Shows the result of an action other than Save: done, or the plain reason it wasn't. */
  const finish = (where: "start" | "members" | "leave", r: ActionResult) => {
    if (r.ok) return done(true);
    setStatus("idle");
    setProblem({ reason: r.reason, where });
    if (r.reason === "notMember") {
      // Their own budget stops counting a share of a shared budget they're no longer in.
      dropDraft();
      refresh();
    }
  };
  const problemNote = (where: "start" | "members" | "leave") =>
    problem?.where === where && (
      <div className="notice" role="alert">
        <p>{refusalMessage(problem.reason, s)}</p>
        {problem.reason === "signedOut" && <Link className="btn btn-small" href="/sign-in">{s.signInAgain}</Link>}
        {problem.reason === "notMember" && where !== "start" && (
          <button className="btn btn-small" type="button" onClick={() => window.location.reload()}>
            {s.loadLatest}
          </button>
        )}
      </div>
    );

  useEffect(() => {
    if (!household || household.members.find((m) => m.isMe)?.canEdit === false) return;
    const draft = readDraft(household.id);
    if (draftDiffers(draft, household.data)) setOffer(draft);
    else dropDraft();
    // Read once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(() => {
      setLeaving(false);
      dropDraft();
      start(async () => finish("leave", await settle<ActionResult>(leaveHousehold, NETWORK)));
    }, 6000);
    return () => window.clearTimeout(id);
    // Only the Leave press starts the wait; done and start don't change what it does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  if (!household || !data) {
    return (
      <section>
        <p><RichText text={s.startBody} /></p>
        <div className="form-grid">
          <label>
            {s.nickname}
            <input type="text" maxLength={40} value={nick} onChange={(e) => setNick(e.target.value)} />
            <span className="muted">{s.nicknameHint}</span>
          </label>
        </div>
        <div className="btn-row">
          <button className="btn" type="button" disabled={pending} onClick={() => start(async () => finish("start", await settle<ActionResult>(() => createHousehold(nick), NETWORK)))}>
            {s.start}
          </button>
        </div>
        {problemNote("start")}
      </section>
    );
  }

  const memberIds = household.members.map((m) => m.userId);
  const me = household.members.find((m) => m.isMe);
  const mine = me ? myShared(data, memberIds, me.userId) : null;
  const splitOk = data.split === "equal" || customSplitAddsUp(data, memberIds);
  const change = (next: Partial<SharedData>) => {
    setStatus("idle");
    setOffer(null);
    const changed = { ...data, ...next };
    setData(changed);
    // Kept on this device until saved, so a closed tab or an ended sign-in loses nothing.
    keepDraft({ householdId: household.id, seen, data: changed });
  };
  const loadLatest = () => {
    dropDraft();
    window.location.reload();
  };
  const setBill = (id: string, c: Partial<Bill>) => change({ bills: data.bills.map((x) => (x.id === id ? { ...x, ...c } : x)) });
  const setPlanned = (id: string, c: Partial<Planned>) => change({ planned: data.planned.map((x) => (x.id === id ? { ...x, ...c } : x)) });
  const canEdit = me?.canEdit !== false;
  const keepers = household.members.filter((m) => m.canEdit).map((m) => m.nickname || s.noNickname);
  const switchAccess = (memberId: string, allowed: boolean) =>
    start(async () => {
      finish("members", await settle<ActionResult>(() => setMemberCanEdit(memberId, allowed), NETWORK));
    });

  return (
    <div>
      {offer && canEdit && (
        <div className="notice" role="status">
          <p>{s.draftBack}</p>
          <div className="btn-row">
            <button
              className="btn btn-small"
              type="button"
              onClick={() => {
                setData(offer.data);
                setSeen(offer.seen);
                setOffer(null);
              }}
            >
              {s.draftRestore}
            </button>
            <button
              className="btn btn-small secondary"
              type="button"
              onClick={() => {
                dropDraft();
                setOffer(null);
              }}
            >
              {s.draftDiscard}
            </button>
          </div>
        </div>
      )}
      <section>
        <h2>{s.membersHeading}</h2>
        <ul>
          {household.members.map((m) => (
            <li key={m.userId} className="member-row">
              <span>
                {m.nickname || s.noNickname}
                {m.isMe && <span className="muted"> ({s.you})</span>}
                <span className="muted"> · {m.canEdit ? s.canEdit : s.lookOnly}</span>
              </span>
              {canEdit && (
                <button
                  className="btn btn-small secondary"
                  type="button"
                  disabled={pending}
                  onClick={() => switchAccess(m.userId, !m.canEdit)}
                  aria-label={`${m.canEdit ? s.makeLookOnly : s.letChange}: ${m.nickname || s.noNickname}`}
                >
                  {m.canEdit ? s.makeLookOnly : s.letChange}
                </button>
              )}
            </li>
          ))}
        </ul>
        <div className="form-grid">
          <label>
            {s.nickname}
            <input type="text" maxLength={40} value={nick} onChange={(e) => setNick(e.target.value)} />
          </label>
          <div className="self-end">
            <button className="btn secondary" type="button" disabled={pending} onClick={() => start(async () => finish("members", await settle<ActionResult>(() => setNickname(nick), NETWORK)))}>
              {s.saveNickname}
            </button>
          </div>
        </div>

        {problemNote("members")}
        {!canEdit ? (
          <p className="notice">{fill(s.lookOnlyNote, { names: keepers.join(", ") })}</p>
        ) : household.members.length < MAX_MEMBERS ? (
          <>
            <p className="muted"><RichText text={s.inviteHint} /></p>
            <button
              className="btn secondary"
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await settle<Awaited<ReturnType<typeof makeInvite>>>(makeInvite, NETWORK);
                  setCopied(false);
                  if (!r.ok) return finish("members", r);
                  setProblem(null);
                  setInvite({ link: `${window.location.origin}/budget/shared/join?token=${r.token}`, expires: r.expires });
                })
              }
            >
              {s.makeInvite}
            </button>
            {invite && (
              <div className="notice space-above">
                <p>{fill(s.inviteReady, { date: dateName(invite.expires) })}</p>
                <p className="break-all"><code>{invite.link}</code></p>
                <button
                  className="btn btn-small"
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(invite.link).then(() => setCopied(true), () => setCopied(false));
                  }}
                >
                  {copied ? s.copied : s.copy}
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="muted">{s.full}</p>
        )}
      </section>

      <fieldset disabled={!canEdit}>
        <legend>{s.splitHeading}</legend>
        <label className="checkbox">
          <input type="radio" name="split" checked={data.split === "equal"} onChange={() => change({ split: "equal" })} /> {s.splitEqual}
        </label>
        <label className="checkbox">
          <input type="radio" name="split" checked={data.split === "custom"} onChange={() => change({ split: "custom" })} /> {s.splitCustom}
        </label>
        {data.split === "custom" && (
          <div className="form-grid">
            {household.members.map((m) => (
              <label key={m.userId}>
                {m.nickname || s.noNickname} (%)
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={data.shares[m.userId] ?? ""}
                  onChange={(e) => change({ shares: { ...data.shares, [m.userId]: Math.min(100, num(e.target.value)) } })}
                />
              </label>
            ))}
          </div>
        )}
        {!splitOk && <p className="notice">{s.splitNot100}</p>}
      </fieldset>

      <fieldset disabled={!canEdit}>
        <legend>{s.billsHeading}</legend>
        <p className="muted">{s.billsHint}</p>
        {data.bills.map((bill) => (
          <div key={bill.id} className="form-grid row-divider">
            <label>
              {b.name}
              <input type="text" maxLength={60} value={bill.name} onChange={(e) => setBill(bill.id, { name: e.target.value })} />
            </label>
            <label>
              {s.fullAmount}
              <input type="number" inputMode="decimal" min={0} step={1} value={bill.amount || ""} onChange={(e) => setBill(bill.id, { amount: num(e.target.value) })} />
            </label>
            <label>
              {b.every}
              <select value={bill.every} onChange={(e) => setBill(bill.id, { every: e.target.value as BillEvery })}>
                {BILL_EVERY.map((x) => (
                  <option key={x} value={x}>{everyLabel[x]}</option>
                ))}
              </select>
            </label>
            {(bill.every === "quarter" || bill.every === "year") && (
              <label>
                {b.month}
                <select value={bill.month} onChange={(e) => setBill(bill.id, { month: Number(e.target.value) })}>
                  {monthNames.map((m, i) => (
                    <option key={m} value={i + 1}>{m}</option>
                  ))}
                </select>
              </label>
            )}
            {bill.every !== "week" && bill.every !== "2weeks" && (
              <label>
                {b.day}
                <input type="number" min={1} max={31} step={1} value={bill.day} onChange={(e) => setBill(bill.id, { day: Math.min(31, Math.floor(num(e.target.value)) || 1) })} />
              </label>
            )}
            <div className="self-end">
              <button type="button" className="btn secondary" onClick={() => change({ bills: data.bills.filter((x) => x.id !== bill.id) })} aria-label={`${b.remove}: ${bill.name}`}>
                {b.remove}
              </button>
            </div>
          </div>
        ))}
        {canEdit && data.bills.length < MAX_ITEMS && (
          <button
            type="button"
            className="btn secondary"
            onClick={() => change({ bills: [...data.bills, { id: newId(), name: b.newCostName, amount: 0, every: "month", day: 1, month: Number(today.slice(5, 7)) }] })}
          >
            {b.addCost}
          </button>
        )}
      </fieldset>

      <fieldset disabled={!canEdit}>
        <legend>{s.plannedHeading}</legend>
        <p className="muted">{s.plannedHint}</p>
        {data.planned.map((p) => (
          <div key={p.id} className="form-grid row-divider">
            <label>
              {b.name}
              <input type="text" maxLength={60} value={p.name} onChange={(e) => setPlanned(p.id, { name: e.target.value })} />
            </label>
            <label>
              {s.fullAmount}
              <input type="number" inputMode="decimal" min={0} step={10} value={p.amount || ""} onChange={(e) => setPlanned(p.id, { amount: num(e.target.value) })} />
            </label>
            <label>
              {b.date}
              <input type="date" value={p.date} onChange={(e) => ISO_DATE.test(e.target.value) && setPlanned(p.id, { date: e.target.value })} />
            </label>
            <label>
              {b.kind}
              <select value={p.kind} onChange={(e) => setPlanned(p.id, { kind: e.target.value as PlannedKind })}>
                {PLANNED_KINDS.map((k) => (
                  <option key={k} value={k}>{kindLabel[k]}</option>
                ))}
              </select>
            </label>
            <label className="checkbox">
              <input type="checkbox" checked={p.yearly} onChange={(e) => setPlanned(p.id, { yearly: e.target.checked })} />
              {b.yearly}
            </label>
            <div className="self-end">
              <button type="button" className="btn secondary" onClick={() => change({ planned: data.planned.filter((x) => x.id !== p.id) })} aria-label={`${b.remove}: ${p.name}`}>
                {b.remove}
              </button>
            </div>
          </div>
        ))}
        {canEdit && data.planned.length < MAX_ITEMS && (
          <button
            type="button"
            className="btn secondary"
            onClick={() => change({ planned: [...data.planned, { id: newId(), name: b.newPlannedName, amount: 0, date: addMonths(today.slice(0, 7), 2) + "-01", yearly: false, kind: "gift" }] })}
          >
            {b.addPlanned}
          </button>
        )}
      </fieldset>

      <section>
        {mine && <p aria-live="polite" aria-atomic="true"><strong>{fill(s.yourShareLine, { amount: money(mine.monthly), share: pct(mine.fraction), count: String(mine.bills.length + mine.planned.length) })}</strong></p>}
        <p className="muted">{canEdit ? s.countedNote : s.countedNoteLookOnly}</p>
        {canEdit && (
          <div className="btn-row">
            <button
              className="btn"
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await settle<SaveResult>(() => saveShared(data, seen), { ok: false, reason: "network" });
                  if (r.ok) {
                    setSeen(r.updatedAt);
                    dropDraft();
                    return done(true);
                  }
                  if (r.reason === "removed") {
                    // Their own budget stops counting a share of this one.
                    dropDraft();
                    refresh();
                  }
                  if (r.reason !== "error") return setStatus(r.reason);
                  done(false);
                })
              }
            >
              {s.save}
            </button>
          </div>
        )}
        {status === "saved" && <p role="status">{s.saved}</p>}
        {status === "error" && <p className="error">{s.error}</p>}
        {status === "network" && <p className="notice" role="alert">{s.saveNetwork}</p>}
        {(status === "conflict" || status === "lookOnly" || status === "removed") && (
          <div className="notice" role="alert">
            <p>{status === "conflict" ? s.conflict : status === "lookOnly" ? s.lookOnlyNow : s.removed}</p>
            <button className="btn btn-small" type="button" onClick={loadLatest}>
              {s.loadLatest}
            </button>
          </div>
        )}
        {status === "signedOut" && (
          <div className="notice" role="alert">
            <p>{s.signedOut}</p>
            <Link className="btn btn-small" href="/sign-in">{s.signInAgain}</Link>
          </div>
        )}
      </section>

      <section>
        <h2>{s.leaveHeading}</h2>
        <p className="muted">{s.leaveBody}</p>
        <button
          className="btn secondary"
          type="button"
          disabled={pending || leaving}
          onClick={() => setLeaving(true)}
        >
          {s.leave}
        </button>
        {problemNote("leave")}
        {leaving && (
          <div className="toast" role="status" aria-live="polite">
            <span>{s.leaving}</span>
            <button type="button" className="link-button" onClick={() => setLeaving(false)}>
              {t.budget.undo}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
