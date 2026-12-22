"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Card } from "@/components/Card";
import { RichText } from "@/components/RichText";
import { todayIso } from "@/lib/budget/engine";
import { newId } from "@/lib/budget/schema";
import { MAX_GOAL_MONTHS } from "@/lib/goals/engine";
import { MAX_GOALS } from "@/lib/goals/schema";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import {
  findFund,
  fundAccounts,
  MAX_COSTS,
  MAX_MONTHS,
  RAINY_BASES,
  RAINY_METHODS,
  RAINY_SOURCES,
  rainyFromProfile,
  withFund,
  type RainyBase,
  type RainyCost,
  type RainyDay,
  type RainyMethod,
} from "@/lib/rainy/engine";
import { humanDate } from "@/lib/ui/dates";
import { useMasked } from "@/lib/ui/HideAmounts";
import { formatMoney, formatMoneyCents, formatOneDecimal, numberLocale, typedAmount } from "@/lib/ui/money";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/** A whole number from a field, kept between min and max; null when empty or not a number. */
const whole = (raw: string, min: number, max: number): number | null => {
  if (raw.trim() === "") return null;
  const n = Math.round(Number(raw));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
};

/** Month and year pickers for a YYYY-MM value, from this year up to ten years ahead (the same pair as Your goals). */
function MonthYear({ id, label, value, onChange, locale, thisYear, words }: { id: string; label: string; value: string; onChange: (v: string) => void; locale: Locale; thisYear: number; words: { month: string; year: string } }) {
  const [y, m] = value.split("-").map(Number);
  const years = Array.from({ length: Math.floor(MAX_GOAL_MONTHS / 12) + 1 }, (_, i) => thisYear + i);
  const names = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(numberLocale(locale), { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, i, 1))));
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <div role="group" aria-labelledby={`${id}-label`} className="form-grid">
      <span id={`${id}-label`} className="visually-hidden">{label}</span>
      <label>
        {`${label}: ${words.month}`}
        <select id={`${id}-month`} value={m} onChange={(e) => onChange(`${y}-${pad(Number(e.target.value))}`)}>
          {names.map((name, i) => (
            <option key={name} value={i + 1}>{name}</option>
          ))}
        </select>
      </label>
      <label>
        {`${label}: ${words.year}`}
        <select id={`${id}-year`} value={y} onChange={(e) => onChange(`${e.target.value}-${pad(m)}`)}>
          {(years.includes(y) ? years : [y, ...years]).map((yr) => (
            <option key={yr} value={yr}>{yr}</option>
          ))}
        </select>
      </label>
    </div>
  );
}

/**
 * The rainy day fund (idea 42): a target worked out from the living budget, set the person's way
 * (months of costs, a share of a year of costs or of take-home pay, or specific costs ahead), how
 * many months of essential costs their savings cover, and what a small weekly amount adds.
 * What's saved and by when is the person's goal of kind "emergency", so the budget counts it once.
 */
export function RainyDayFund({ t, locale }: { t: Dictionary; locale: Locale }) {
  const r = t.rainy;
  const { profile, ready, update } = useProfile();
  const today = useMemo(() => todayIso(), []);
  const thisYear = Number(today.slice(0, 4));
  const settings = profile.rainyDay;
  const fund = findFund(profile.goals);
  const result = useMemo(() => rainyFromProfile(profile, today), [profile, today]);
  const money = useMasked((n: number) => formatMoney(n, locale));
  const money2 = useMasked((n: number) => formatMoneyCents(n, locale));
  const one = (n: number) => formatOneDecimal(n, locale);
  const pct = (n: number) => new Intl.NumberFormat(numberLocale(locale), { style: "percent", maximumFractionDigits: 0 }).format(n / 100);
  const dateName = (iso: string) => humanDate(iso, locale, { relative: false, withYear: true });

  if (!ready) return null;

  const ctx = { today, name: r.goalName, id: newId() };
  /** Settings change: the fund goal's target follows, when there's a goal. */
  const set = (patch: Partial<RainyDay>) => {
    const next = { ...settings, ...patch };
    const target = rainyFromProfile({ ...profile, rainyDay: next }, today).target;
    const goals = fund ? withFund(profile.goals, { target }, ctx) : null;
    update(goals ? { rainyDay: next, goals } : { rainyDay: next });
  };
  /** Saved or date typed, or the goal brought up to date: the fund goal takes today's target, or is added with it. */
  const setFund = (patch: { saved?: number; date?: string }) => {
    const goals = withFund(profile.goals, { target: result.target, ...patch }, ctx);
    if (goals) update({ goals });
  };
  /** Picking the account the fund sits in: the fund goal's saved amount takes that account's balance too, so the budget counts the same figure. */
  const setHeld = (name: string) => {
    const next = { ...settings, heldIn: name };
    const after = rainyFromProfile({ ...profile, rainyDay: next }, today);
    const goals = fund ? withFund(profile.goals, after.held ? { target: after.target, saved: after.saved } : { target: after.target }, ctx) : null;
    update(goals ? { rainyDay: next, goals } : { rainyDay: next });
  };
  const setCost = (id: string, patch: Partial<RainyCost>) => set({ costs: settings.costs.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  const goalsFull = !fund && profile.goals.length >= MAX_GOALS;
  const stale = fund && Math.round(fund.target) !== result.target;
  const usesBase = settings.method === "months" || settings.method === "expenses";
  const usesPct = settings.method === "expenses" || settings.method === "income";
  const thisMonth = today.slice(0, 7);
  const accounts = fundAccounts(profile.assets);
  const held = result.held;
  /** Thin profile (design step 13): no costs, nothing saved and no account picked, so one easy question goes first. */
  const thin = result.costs.all === 0 && result.saved === 0 && !held;
  const heldStale = held && fund && Math.round(fund.saved) !== Math.round(result.saved);
  const where = (
    <fieldset data-testid="rainy-where">
      <legend>{thin ? r.whereQuestion : r.whereHeading}</legend>
      {accounts.length > 0 ? (
        <>
          <div className="form-grid">
            <label>
              {r.whereLabel}
              <select id="rainy-held" value={held ? held.name : ""} onChange={(e) => setHeld(e.target.value)}>
                <option value="">{r.whereNone}</option>
                {accounts.map((a) => (
                  <option key={a.name} value={a.name}>{a.name}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="muted">{r.whereHint}</p>
        </>
      ) : (
        <p className="muted">{r.whereEmpty} <Link href="/net-worth">{r.whereLink}</Link></p>
      )}
    </fieldset>
  );
  const words = { month: t.goals.dateMonth, year: t.goals.dateYear };

  return (
    <div>
      <p className="muted"><RichText text={t.profile.sharedNote} /> <Link href="/profile">{t.profile.linkShort}</Link></p>

      <Card as="section" className="space-below" aria-labelledby="rainy-result-heading">
        <h2 id="rainy-result-heading" className="flush-top">{r.resultLabel}</h2>
        {result.coverMonths !== null ? (
          <p className="stat-value" aria-live="polite" aria-atomic="true" data-testid="rainy-cover">
            {result.coverMonths === 1 ? r.coverOne : fill(r.cover, { months: one(result.coverMonths) })}
          </p>
        ) : (
          <p className="muted" data-testid="rainy-cover-none">{r.coverNone} <Link href="/budget">{r.budgetLink}</Link></p>
        )}
        {result.target > 0 && (
          <>
            <p data-testid="rainy-target">{fill(r.target, { amount: money(result.target) })}</p>
            <p className="muted" data-testid="rainy-saved">{fill(r.savedOf, { saved: money(result.saved), target: money(result.target), pct: pct(result.progress) })}</p>
            <progress className="rainy-progress" max={100} value={result.progress} aria-label={fill(r.savedOf, { saved: money(result.saved), target: money(result.target), pct: pct(result.progress) })} />
            <ul className="muted rainy-parts">
              {settings.method !== "costs" && <li>{fill(r.partMethod, { amount: money(result.fromMethod) })}</li>}
              {result.fromCosts > 0 && <li>{fill(r.partCosts, { amount: money(result.fromCosts) })}</li>}
            </ul>
            <p className="figure-source">{t.figure.derived}</p>
          </>
        )}
        {result.needs === "costs" && <p className="notice" data-testid="rainy-needs">{r.needsCosts} <Link href="/budget">{r.budgetLink}</Link></p>}
        {result.needs === "pay" && <p className="notice" data-testid="rainy-needs">{r.needsPay} <Link href="/profile">{t.profile.linkShort}</Link></p>}
        {stale && (
          <p data-testid="rainy-stale">
            {fill(r.goalStale, { goal: money(fund.target), target: money(result.target) })}{" "}
            <button type="button" className="btn secondary btn-small" onClick={() => setFund({})}>
              {fill(r.goalUpdate, { target: money(result.target) })}
            </button>
          </p>
        )}
      </Card>

      {thin && where}

      <fieldset>
        <legend>{r.savedHeading}</legend>
        {goalsFull ? (
          <p className="notice"><RichText text={fill(r.goalsFull, { n: String(MAX_GOALS) })} /> <Link href="/budget#goals">{t.goals.heading}</Link></p>
        ) : (
          <>
            {held ? (
              <>
                <p data-testid="rainy-held">{fill(r.savedFromAccount, { account: held.name })}</p>
                {heldStale && (
                  <p data-testid="rainy-held-stale">
                    {fill(r.goalSavedStale, { goal: money(fund.saved), account: held.name, saved: money(result.saved) })}{" "}
                    <button type="button" className="btn secondary btn-small" onClick={() => setFund({ saved: result.saved })}>
                      {fill(r.goalSavedUpdate, { saved: money(result.saved) })}
                    </button>
                  </p>
                )}
              </>
            ) : (
              <div className="form-grid">
                <label>
                  {r.savedLabel}
                  <input id="rainy-saved" type="number" inputMode="decimal" min={0} step={100} value={fund?.saved || ""} onChange={(e) => setFund({ saved: typedAmount(e.target.value) })} />
                </label>
              </div>
            )}
            <MonthYear id="rainy-date" label={r.dateLabel} value={fund?.date ?? `${thisYear + 1}-${thisMonth.slice(5)}`} onChange={(date) => setFund({ date })} locale={locale} thisYear={thisYear} words={words} />
            <p className="muted">{r.savedHint} <Link href="/budget#goals">{t.goals.heading}</Link></p>
          </>
        )}
      </fieldset>

      {!thin && where}

      <fieldset>
        <legend>{r.howHeading}</legend>
        <p className="muted"><RichText text={r.fcacLine} /></p>
        {result.fcac && (
          <p className="muted" data-testid="rainy-fcac">
            {result.fcac.costsLow > 0 && result.fcac.incomeLow > 0
              ? fill(r.fcacYou, { low: money(result.fcac.costsLow), high: money(result.fcac.costsHigh), ilow: money(result.fcac.incomeLow), ihigh: money(result.fcac.incomeHigh) })
              : result.fcac.costsLow > 0
                ? fill(r.fcacYouCosts, { low: money(result.fcac.costsLow), high: money(result.fcac.costsHigh) })
                : fill(r.fcacYouPay, { ilow: money(result.fcac.incomeLow), ihigh: money(result.fcac.incomeHigh) })}
          </p>
        )}
        <div className="form-grid">
          <label>
            {r.methodLabel}
            <select id="rainy-method" value={settings.method} onChange={(e) => set({ method: e.target.value as RainyMethod })}>
              {RAINY_METHODS.map((m) => (
                <option key={m} value={m}>{r.methods[m]}</option>
              ))}
            </select>
          </label>
          {settings.method === "months" && (
            <label>
              {r.monthsLabel}
              <input id="rainy-months" type="number" inputMode="numeric" min={1} max={MAX_MONTHS} step={1} value={settings.months} onChange={(e) => { const n = whole(e.target.value, 1, MAX_MONTHS); if (n !== null) set({ months: n }); }} />
            </label>
          )}
          {settings.method === "amount" && (
            <label>
              {r.amountLabel}
              <input id="rainy-amount" type="number" inputMode="decimal" min={0} step={100} value={settings.amount || ""} onChange={(e) => set({ amount: typedAmount(e.target.value) })} />
            </label>
          )}
          {usesPct && (
            <label>
              {r.pctLabel}
              <input id="rainy-pct" type="number" inputMode="numeric" min={1} max={200} step={1} value={settings.pct} onChange={(e) => { const n = whole(e.target.value, 1, 200); if (n !== null) set({ pct: n }); }} />
            </label>
          )}
          {usesBase && (
            <label>
              {r.baseLabel}
              <select id="rainy-base" value={settings.base} onChange={(e) => set({ base: e.target.value as RainyBase })}>
                {RAINY_BASES.map((b) => (
                  <option key={b} value={b}>{r.bases[b]}</option>
                ))}
              </select>
            </label>
          )}
        </div>
        <p className="muted">{r.essentialNote}</p>
      </fieldset>

      <fieldset>
        <legend>{r.costsHeading}</legend>
        <p className="muted">{settings.method === "costs" ? r.costsOnlyHint : r.costsHint}</p>
        <ul className="list rainy-costs">
          {settings.costs.map((c) => (
            <li key={c.id} data-cost={c.id}>
              <div className="form-grid">
                <label>
                  {r.costName}
                  <input type="text" maxLength={60} value={c.name} onChange={(e) => setCost(c.id, { name: e.target.value })} />
                </label>
                <label>
                  {r.costAmount}
                  <input type="number" inputMode="decimal" min={0} step={50} value={c.amount || ""} onChange={(e) => setCost(c.id, { amount: typedAmount(e.target.value) })} />
                </label>
              </div>
              <MonthYear id={`rainy-cost-${c.id}`} label={r.costDate} value={c.date} onChange={(date) => setCost(c.id, { date })} locale={locale} thisYear={thisYear} words={words} />
              {c.date < thisMonth && <p className="muted">{r.costPast}</p>}
              <button type="button" className="btn secondary btn-small" onClick={() => set({ costs: settings.costs.filter((x) => x.id !== c.id) })}>
                {fill(r.removeCost, { name: c.name || r.newCost })}
              </button>
            </li>
          ))}
        </ul>
        {settings.costs.length < MAX_COSTS ? (
          <button
            type="button"
            className="btn secondary"
            onClick={() => set({ costs: [...settings.costs, { id: newId(), name: r.newCost, amount: 0, date: `${thisYear + 1}-${thisMonth.slice(5)}` }] })}
          >
            {r.addCost}
          </button>
        ) : (
          <p className="muted"><RichText text={fill(r.costsFull, { n: String(MAX_COSTS) })} /></p>
        )}
      </fieldset>

      <fieldset>
        <legend>{r.weeklyHeading}</legend>
        <div className="form-grid">
          <label>
            {r.weeklyLabel}
            <input id="rainy-weekly" type="number" inputMode="decimal" min={0} step={5} value={settings.weekly || ""} onChange={(e) => set({ weekly: typedAmount(e.target.value, 10_000) })} />
          </label>
        </div>
        {settings.weekly > 0 && (
          <>
            <p data-testid="rainy-weekly">{fill(r.weeklyLine, { weekly: money2(settings.weekly), year: money(result.weeklyYear) })}</p>
            {result.weeklyMonths !== null && <p className="muted">{fill(r.weeklyCover, { months: one(result.weeklyMonths) })}</p>}
          </>
        )}
        {result.weeksToTarget === 0 ? (
          <p className="muted">{r.weeklyDone}</p>
        ) : result.weeksToTarget !== null ? (
          <p className="muted" data-testid="rainy-reach">
            {result.weeksToTarget <= 104 ? fill(r.weeklyReach, { weeks: String(result.weeksToTarget) }) : fill(r.weeklyReachYears, { years: one(result.weeksToTarget / 52) })}
          </p>
        ) : null}
        <p className="muted">{r.weeklyFcac}</p>
      </fieldset>

      <section aria-labelledby="rainy-related-heading" className="space-below">
        <h2 id="rainy-related-heading">{r.related}</h2>
        <ul data-testid="rainy-related">
          <li><Link href="/budget">{r.relatedBudget}</Link></li>
          <li><Link href="/budget#goals">{t.goals.heading}</Link></li>
          <li><Link href="/tools/next-1000">{t.nav.next1000}</Link></li>
        </ul>
      </section>

      <p className="muted">
        {fill(r.sources, { modified: dateName(RAINY_SOURCES.pageModified), date: dateName(RAINY_SOURCES.checkedOn) })}{" "}
        <a href={locale === "fr" ? RAINY_SOURCES.fcacFr : RAINY_SOURCES.fcac} target="_blank" rel="noopener noreferrer">{r.sourceLink}</a>
      </p>
    </div>
  );
}
