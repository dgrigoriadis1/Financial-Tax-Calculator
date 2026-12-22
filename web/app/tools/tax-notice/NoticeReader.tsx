"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { useMasked } from "@/lib/ui/HideAmounts";
import { formatMoney } from "@/lib/ui/money";
import { humanDate } from "@/lib/ui/dates";
import { todayIso } from "@/lib/budget/engine";
import { pdfText } from "@/lib/notice/pdf";
import { foundAnything, MAX_NOTICE_BYTES, parseNotice, type NoticeFacts } from "@/lib/notice/parse";
import { creditChecks, NOTICE_CHECKED_ON, NOTICE_SOURCES } from "@/lib/notice/credits";
import { EMPTY_NOTICE, KEPT_LINES, noticeToSave } from "@/lib/notice/saved";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

type Choice = "keep" | "notice";

/**
 * Reads a notice of assessment in this browser only (idea 41), the same way the statement upload reads a
 * bank file: nothing is uploaded, the file and its text are never kept, and only the figures the person
 * saves go to the shared profile. The SIN, access code and account numbers are removed before reading.
 */
export function NoticeReader({ t, locale }: { t: Dictionary; locale: Locale }) {
  const n = t.notice;
  const { profile, update } = useProfile();
  const [facts, setFacts] = useState<NoticeFacts | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pasted, setPasted] = useState("");
  const [choice, setChoice] = useState<{ room: Choice; inn: Choice }>({ room: "keep", inn: "keep" });
  const [saved, setSaved] = useState(false);

  const money = useMasked((v: number) => formatMoney(v, locale));
  const dateName = (d: string) => humanDate(d, locale, { relative: false, withYear: true });

  const take = (text: string) => {
    const f = parseNotice(text);
    if (!foundAnything(f)) return setError(n.nothingFound);
    setFacts(f);
    setChoice({ room: "keep", inn: "keep" });
  };

  const reset = () => {
    setError(null);
    setFacts(null);
    setSaved(false);
  };

  const onFile = async (file: File | undefined) => {
    reset();
    if (!file) return;
    if (file.size > MAX_NOTICE_BYTES) return setError(n.tooBig);
    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") return setError(n.notPdf);
    setBusy(true);
    try {
      const read = await pdfText(new Uint8Array(await file.arrayBuffer()));
      if (read.encrypted) return setError(n.encrypted);
      if (!read.readable) return setError(n.unreadable);
      take(read.text);
    } catch {
      setError(n.unreadable);
    } finally {
      setBusy(false);
    }
  };

  const onPaste = () => {
    reset();
    const text = pasted;
    // The pasted text is cleared as soon as it's read; only the figures stay.
    setPasted("");
    take(text);
  };

  const roomConflict = facts?.rrspLimit != null && profile.rrspRoom > 0 && profile.rrspRoom !== facts.rrspLimit;
  const inConflict = facts?.unusedRrsp != null && profile.guard.rrspIn > 0 && profile.guard.rrspIn !== facts.unusedRrsp;

  const save = () => {
    if (!facts) return;
    const next = noticeToSave(facts, todayIso());
    const change: Parameters<typeof update>[0] = { notice: next };
    if (facts.rrspLimit != null && (!roomConflict || choice.room === "notice")) change.rrspRoom = next.rrspLimit;
    if (facts.unusedRrsp != null && (!inConflict || choice.inn === "notice")) change.guard = { ...profile.guard, rrspIn: next.unusedRrsp };
    update(change);
    setSaved(true);
  };

  const credits = useMemo(
    () => creditChecks(facts ?? { lines: profile.notice.lines as Record<string, number>, unusedRrsp: profile.notice.unusedRrsp }, profile),
    [facts, profile],
  );
  const showCredits = facts !== null || profile.notice.taxYear > 0;
  const lineName = (line: string) => n.lineNames[`l${line}` as keyof typeof n.lineNames] ?? "";

  const conflictChoice = (key: "room" | "inn", what: string, mine: number, notice: number) => (
    <fieldset data-testid={`notice-conflict-${key}`}>
      <legend>{fill(n.conflict, { mine: money(mine), what, notice: money(notice) })}</legend>
      <label className="choice">
        <input type="radio" name={`notice-${key}`} checked={choice[key] === "keep"} onChange={() => setChoice((c) => ({ ...c, [key]: "keep" }))} />
        {n.keepMine}
      </label>
      <label className="choice">
        <input type="radio" name={`notice-${key}`} checked={choice[key] === "notice"} onChange={() => setChoice((c) => ({ ...c, [key]: "notice" }))} />
        {n.useNotice}
      </label>
    </fieldset>
  );

  return (
    <div>
      <section>
        <h2>{n.howHeading}</h2>
        <ol>
          <li><a href={NOTICE_SOURCES.signIn} target="_blank" rel="noopener noreferrer">{n.step1}</a></li>
          <li>{n.step2}</li>
          <li>{n.step3}</li>
          <li>{n.step4}</li>
        </ol>
        <p className="muted">
          {fill(n.howSource, { date: dateName(NOTICE_CHECKED_ON) })}{" "}
          <a href={NOTICE_SOURCES.notice} target="_blank" rel="noopener noreferrer">{n.howSourceLink}</a>
        </p>
        <p className="muted">{n.quebec}</p>
      </section>

      <fieldset>
        <legend>{n.fileHeading}</legend>
        <p className="muted"><RichText text={n.privacy} /></p>
        <label>
          {n.fileLabel}
          <input
            type="file"
            accept=".pdf,application/pdf"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "notice-error" : undefined}
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </label>
        <label>
          {n.pasteLabel}
          <textarea
            rows={5}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            aria-describedby="notice-paste-hint"
            autoComplete="off"
            spellCheck={false}
            data-testid="notice-paste"
          />
          <span id="notice-paste-hint" className="muted">{n.pasteHint}</span>
        </label>
        <div className="btn-row">
          <button type="button" className="btn" disabled={!pasted.trim()} onClick={onPaste}>{n.read}</button>
        </div>
        {busy && <p className="muted" role="status">{n.reading}</p>}
      </fieldset>

      {error && <p className="error" role="alert" id="notice-error"><RichText text={error} /></p>}

      {facts && (
        <section data-testid="notice-result">
          <h2><RichText text={n.resultHeading} /></h2>
          <ul className="list">
            {facts.taxYear !== null && (
              <li><span>{n.taxYear}</span><strong data-testid="notice-year">{facts.taxYear}</strong></li>
            )}
            {facts.rrspLimit !== null && (
              <li><span>{fill(n.rrspLimit, { year: String(facts.limitYear ?? "") })}</span><strong data-testid="notice-limit">{money(facts.rrspLimit)}</strong></li>
            )}
            {facts.unusedRrsp !== null && (
              <li><span>{fill(n.unused, { year: String(facts.limitYear ?? "") })}</span><strong data-testid="notice-unused">{money(facts.unusedRrsp)}</strong></li>
            )}
            {facts.availableRoom !== null && (
              <li><span>{fill(n.room, { year: String(facts.limitYear ?? "") })}</span><strong data-testid="notice-room">{money(facts.availableRoom)}</strong></li>
            )}
            {facts.result === "nil" && <li><span>{n.nil}</span><strong data-testid="notice-outcome">{money(0)}</strong></li>}
            {(facts.result === "refund" || facts.result === "due") && (
              <li><span>{facts.result === "refund" ? n.refund : n.due}</span><strong data-testid="notice-outcome">{money(facts.resultAmount ?? 0)}</strong></li>
            )}
          </ul>

          {KEPT_LINES.some((l) => facts.lines[l] !== undefined) && (
            <>
              <h3>{n.linesHeading}</h3>
              <ul className="list" data-testid="notice-lines">
                {KEPT_LINES.filter((l) => facts.lines[l] !== undefined).map((l) => (
                  <li key={l}>
                    <span>{fill(n.lineLabel, { line: l, name: lineName(l) })}</span>
                    <strong>{money(facts.lines[l])}</strong>
                  </li>
                ))}
              </ul>
            </>
          )}

          <h3>{n.useHeading}</h3>
          <p className="muted">{n.useNote}</p>
          {roomConflict && facts.rrspLimit !== null && conflictChoice("room", n.whatRoom, profile.rrspRoom, facts.rrspLimit)}
          {inConflict && facts.unusedRrsp !== null && conflictChoice("inn", n.whatIn, profile.guard.rrspIn, facts.unusedRrsp)}
          <div className="btn-row">
            <button type="button" className="btn" onClick={save}>{n.apply}</button>
          </div>
          {saved && (
            <p className="notice" role="status">
              {n.applied} <Link href="/tools/savings-room">{n.roomOpen}</Link>
            </p>
          )}
        </section>
      )}

      {!facts && profile.notice.taxYear > 0 && (
        <p className="muted" data-testid="notice-saved">
          {fill(n.savedLine, { year: String(profile.notice.taxYear), date: profile.notice.readOn ? dateName(profile.notice.readOn) : "" })}{" "}
          <button type="button" className="link-button in-page underline" onClick={() => update({ notice: EMPTY_NOTICE })}>
            {n.forget}
          </button>
        </p>
      )}

      {showCredits && (
        <section data-testid="notice-credits">
          <h2>{n.creditsHeading}</h2>
          <p className="muted">{n.creditsIntro}</p>
          {credits.length > 0 ? (
            <ul>
              {credits.map((c) => (
                <li key={c.line} data-line={c.line} data-shown={c.shown !== null ? "yes" : "no"}>
                  <strong>{fill(n.lineLabel, { line: c.line, name: lineName(c.line) })}</strong>{" "}
                  {c.shown !== null ? fill(n.shownLine, { amount: money(c.shown) }) : <>{n.notOnNotice} <RichText text={c.reason ? n.why[c.reason] : ""} /></>}{" "}
                  <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer">{fill(n.sourceLink, { line: c.line })}</a>
                </li>
              ))}
            </ul>
          ) : null}
          {!credits.some((c) => c.shown === null) && (
            <p className="muted"><RichText text={n.noCredits} /> <Link href="/tools/tax-calculator">{n.taxLink}</Link></p>
          )}
          <p className="muted">{n.benefitsLink} <Link href="/tools/benefits">{n.benefitsOpen}</Link></p>
          <p className="muted">{fill(n.checked, { date: dateName(NOTICE_CHECKED_ON) })}</p>
        </section>
      )}
    </div>
  );
}
