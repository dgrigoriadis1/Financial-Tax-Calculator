"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { humanDate } from "@/lib/ui/dates";
import { Card } from "@/components/Card";
import { RichText } from "@/components/RichText";
import { DebtsEditor } from "@/components/DebtsEditor";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import {
  bandOf,
  CREDIT_SOURCES,
  estimateCredit,
  LATE_ANSWERS,
  MAX_INQUIRIES,
  MAX_YEARS,
  MIN_KNOWN,
  SCORE_FROM,
  SCORE_MAX,
  SCORE_MIN,
  type CreditHistory,
  type Factor,
  type LateAnswer,
  type ScoreFrom,
} from "@/lib/credit/estimate";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/** Place on the 300 to 900 scale, in percent of the bar. */
const at = (score: number) => ((score - SCORE_MIN) / (SCORE_MAX - SCORE_MIN)) * 100;

/** A whole number typed in a field, or null when the field is empty. */
const whole = (raw: string, max: number): number | null => {
  if (raw.trim() === "") return null;
  const n = Math.floor(Number(raw));
  return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : null;
};

/**
 * The credit picture (idea 28; design hand-off "Your credit picture (estimate)", Dec 22):
 * an estimated range on the 300 to 900 scale, the five published factors with what the
 * profile shows for each, the free bureau reports, and the person's own score if they add it.
 * Every answer goes into the profile; cards and limits are the profile's debts list.
 */
export function CreditScore({ t, locale }: { t: Dictionary; locale: Locale }) {
  const c = t.creditScore;
  const { profile, update } = useProfile();
  const credit = profile.credit;
  const est = estimateCredit(credit, profile.debts, profile.studentLoanPayment);
  const set = (patch: Partial<CreditHistory>) => update({ credit: { ...credit, ...patch } });
  const showRange = est.known >= MIN_KNOWN;
  const dateName = (iso: string) => humanDate(iso, locale, { relative: false, withYear: true });

  const fact = (f: Factor): string => {
    if (!f.known) return c.facts.unknown;
    switch (f.id) {
      case "payment":
        return fill(c.facts.late[credit.late as LateAnswer], {});
      case "utilization":
        return fill(c.facts.utilization, { pct: String(est.use ?? 0) });
      case "length": {
        const n = credit.oldestYears ?? 0;
        return n === 0 ? c.facts.lengthNew : n === 1 ? c.facts.lengthOne : fill(c.facts.length, { n: String(n) });
      }
      case "inquiries": {
        const n = credit.inquiries ?? 0;
        return n === 0 ? c.facts.inquiriesNone : n === 1 ? c.facts.inquiriesOne : fill(c.facts.inquiries, { n: String(n) });
      }
      case "mix":
        return fill(c.facts.mix, { kinds: est.kinds.map((k) => c.kinds[k]).join(", ") });
    }
  };

  const own = credit.score > 0;
  const fromName = credit.scoreFrom ? c.fromOptions[credit.scoreFrom] : "";

  return (
    <div>
      <p className="muted"><RichText text={t.profile.sharedNote} /> <Link href="/profile">{t.profile.linkShort}</Link></p>

      <Card as="section" className="space-below" aria-labelledby="credit-result-heading">
        {own ? (
          <>
            <h2 id="credit-result-heading" className="flush-top">{c.yourScoreLabel}</h2>
            <p className="stat-value" data-testid="credit-own">{credit.score}</p>
            {fromName && (
              <p className="figure-source">{credit.scoreOn ? fill(c.yourScoreFrom, { from: fromName, date: dateName(credit.scoreOn) }) : fill(c.yourScoreFromOnly, { from: fromName })}</p>
            )}
            <p>{fill(c.yourScoreBand, { score: String(credit.score), band: c.bands[bandOf(credit.score)] })}</p>
            {showRange && <p className="muted"><RichText text={fill(c.estimateSecondary, { low: String(est.low), high: String(est.high) })} /></p>}
          </>
        ) : (
          <>
            <h2 id="credit-result-heading" className="flush-top">{c.estimateLabel}</h2>
            {showRange ? (
              <>
                <p className="stat-value" aria-live="polite" aria-atomic="true" data-testid="credit-range">{fill(c.estimateLine, { low: String(est.low), high: String(est.high) })}</p>
                <p className="figure-source">{t.figure.derived}</p>
                <p className="muted">{c.estimateNote}</p>
              </>
            ) : (
              <p className="muted" data-testid="credit-need-more">{c.needMore}</p>
            )}
          </>
        )}
        {showRange && (
          <>
            <div className="credit-scale" role="img" aria-label={fill(c.scaleLabel, { low: String(est.low), high: String(est.high) })}>
              <span className="credit-scale-range" style={{ left: `${at(est.low)}%`, width: `${at(est.high) - at(est.low)}%` } as CSSProperties} />
              {own && <span className="credit-scale-mark" style={{ left: `${at(credit.score)}%` } as CSSProperties} />}
            </div>
            <p className="credit-scale-ends muted" aria-hidden="true"><span>{SCORE_MIN}</span><span>{SCORE_MAX}</span></p>
            <p className="muted">{fill(c.middleBand, { band: c.bands[bandOf((est.low + est.high) / 2)] })}</p>
          </>
        )}
        {showRange && est.lead && (
          <p data-testid="credit-lead">
            <RichText text={fill(est.lead.tag === "holdsDownMost" ? c.leadDown : c.leadUp, { factor: c.factorsLower[est.lead.id], fact: fact(est.lead) })} />
          </p>
        )}
      </Card>

      <section aria-labelledby="credit-factors-heading" className="space-below">
        <h2 id="credit-factors-heading">{c.factorsHeading}</h2>
        <ul className="list">
          {est.factors.map((f) => (
            <li key={f.id} data-factor={f.id}>
              <div>
                <strong>{c.factors[f.id]}</strong>
                <p className="muted credit-fact"><RichText text={fact(f)} /></p>
                {f.id === "utilization" && est.cards.length > 1 && (
                  <p className="muted credit-fact">{est.cards.map((u) => fill(c.cardUse[u.kind], { n: String(u.n), pct: String(u.pct) })).join(". ")}.</p>
                )}
              </div>
              <span className="badge">{c.tags[f.tag]}</span>
            </li>
          ))}
        </ul>
        <p className="muted"><RichText text={c.weightsNote} /></p>
        <p className="muted"><RichText text={c.notUsed} /></p>
      </section>

      <fieldset>
        <legend>{c.questionsHeading}</legend>
        <div className="form-grid">
          <label>
            {c.lateLabel}
            <select id="credit-late" value={credit.late} onChange={(e) => set({ late: (e.target.value as LateAnswer) || "" })}>
              <option value="">{c.lateOptions.choose}</option>
              {LATE_ANSWERS.map((a) => (
                <option key={a} value={a}>{c.lateOptions[a]}</option>
              ))}
            </select>
          </label>
          <label>
            {c.oldestLabel}
            <input
              id="credit-oldest"
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_YEARS}
              step={1}
              value={credit.oldestYears ?? ""}
              onChange={(e) => set({ oldestYears: whole(e.target.value, MAX_YEARS) })}
            />
            <span className="muted">{c.oldestHint}</span>
          </label>
          <label>
            {c.inquiriesLabel}
            <input
              id="credit-inquiries"
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_INQUIRIES}
              step={1}
              value={credit.inquiries ?? ""}
              onChange={(e) => set({ inquiries: whole(e.target.value, MAX_INQUIRIES) })}
            />
            <span className="muted">{c.inquiriesHint}</span>
          </label>
        </div>
      </fieldset>

      <section aria-labelledby="credit-cards-heading" className="space-below">
        <h2 id="credit-cards-heading">{c.cardsHeading}</h2>
        <p className="muted">{c.cardsHint}</p>
        <DebtsEditor t={t} locale={locale} creditLink={false} />
      </section>

      <Card as="section" className="space-below" aria-labelledby="credit-reports-heading">
        <h2 id="credit-reports-heading" className="flush-top">{c.reportsHeading}</h2>
        <p>{c.reportsText}</p>
        <ul>
          <li><a href={CREDIT_SOURCES.equifaxReport} target="_blank" rel="noopener noreferrer">{c.equifaxReport}</a></li>
          <li><a href={CREDIT_SOURCES.transunionReport} target="_blank" rel="noopener noreferrer">{c.transunionReport}</a></li>
        </ul>
        <p className="muted">{c.reportsNote} <a href={CREDIT_SOURCES.fcacOrder} target="_blank" rel="noopener noreferrer">{c.sourceOrder}</a></p>
      </Card>

      <fieldset>
        <legend>{c.yourScoreHeading}</legend>
        <p className="muted"><RichText text={c.yourScoreHint} /></p>
        <div className="form-grid">
          <label>
            {c.scoreLabel}
            <input
              id="credit-own-score"
              type="number"
              inputMode="numeric"
              min={SCORE_MIN}
              max={SCORE_MAX}
              step={1}
              defaultValue={credit.score || ""}
              key={credit.score}
              onBlur={(e) => {
                const n = Math.round(Number(e.target.value));
                const ok = Number.isFinite(n) && n >= SCORE_MIN && n <= SCORE_MAX;
                set(ok ? { score: n } : { score: 0, scoreFrom: "", scoreOn: "" });
              }}
            />
          </label>
          <label>
            {c.fromLabel}
            <select id="credit-own-from" value={credit.scoreFrom} disabled={!own} onChange={(e) => set({ scoreFrom: (e.target.value as ScoreFrom) || "" })}>
              <option value="">{c.fromOptions.choose}</option>
              {SCORE_FROM.map((f) => (
                <option key={f} value={f}>{c.fromOptions[f]}</option>
              ))}
            </select>
          </label>
          <label>
            {c.onLabel}
            <input id="credit-own-on" type="date" value={credit.scoreOn} disabled={!own} onChange={(e) => set({ scoreOn: /^\d{4}-\d{2}-\d{2}$/.test(e.target.value) ? e.target.value : "" })} />
          </label>
        </div>
        {own && (
          <button type="button" className="btn secondary" onClick={() => set({ score: 0, scoreFrom: "", scoreOn: "" })}>{c.clearScore}</button>
        )}
      </fieldset>

      <section aria-labelledby="credit-related-heading" className="space-below">
        <h2 id="credit-related-heading">{c.related}</h2>
        <ul data-testid="credit-related">
          <li><Link href="/budget#coming-up">{c.relatedTiming}</Link></li>
          <li><Link href="/tools/credit-cards">{t.nav.creditCards}</Link></li>
          <li><Link href="/tools/next-1000">{t.nav.next1000}</Link></li>
          <li><Link href="/net-worth">{t.nav.netWorth}</Link></li>
        </ul>
      </section>

      <p className="muted">
        {fill(c.sources, { date: dateName(CREDIT_SOURCES.checkedOn) })}{" "}
        <a href={CREDIT_SOURCES.fcac} rel="noopener noreferrer" target="_blank">{c.sourceFcac}</a>,{" "}
        <a href={CREDIT_SOURCES.transunion} rel="noopener noreferrer" target="_blank">{c.sourceTu}</a>,{" "}
        <a href={CREDIT_SOURCES.equifaxBands} rel="noopener noreferrer" target="_blank">{c.sourceEq}</a>
      </p>
      <p className="muted">{c.bandsLine}</p>
    </div>
  );
}
