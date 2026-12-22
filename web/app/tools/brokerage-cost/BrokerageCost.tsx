"use client";

import Link from "next/link";
import { useMemo } from "react";
import { humanDate } from "@/lib/ui/dates";
import { Card } from "@/components/Card";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { useMasked } from "@/lib/ui/HideAmounts";
import { formatMoney, numberLocale, typedAmount } from "@/lib/ui/money";
import { BROKERAGES as FX_BROKERAGES } from "@/lib/fx/engine";
import {
  BROKERAGE_CHECKED_ON,
  BROKERAGE_IDS,
  BROKERAGE_INFO,
  brokerageCost,
  feeApplies,
  type BrokerageSetup,
  type CostLine,
} from "@/lib/brokerage/engine";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/**
 * The true cost of your brokerage (strategy plan 5.4, item 5): what the person's own setup costs a
 * year, split into converting dollars, cash left uninvested, fund fees and account fees. Every input
 * is a profile field shared with the tools that work out each part on its own (net worth, the money
 * check), so nothing is typed twice. It states the cost; it never suggests another brokerage.
 */
export function BrokerageCost({ t, locale }: { t: Dictionary; locale: Locale }) {
  const b = t.brokerage;
  const { profile, ready, update } = useProfile();
  const setup = profile.brokerage;
  const set = (patch: Partial<BrokerageSetup>) => update({ brokerage: { ...setup, ...patch } });
  const setFx = (patch: Partial<typeof profile.fx>) => update({ fx: { ...profile.fx, ...patch } });

  const result = useMemo(
    () =>
      brokerageCost({
        setup,
        fx: profile.fx,
        assets: profile.assets,
        savingsRate: profile.idleCash.savingsRate,
        province: profile.province,
        income: profile.income,
      }),
    [setup, profile.fx, profile.assets, profile.idleCash.savingsRate, profile.province, profile.income],
  );

  const money = useMasked((n: number) => formatMoney(n, locale));
  const pct = (n: number) => new Intl.NumberFormat(numberLocale(locale), { style: "percent", maximumFractionDigits: 2 }).format(n / 100);
  const name = result.brokerage?.name ?? "";
  const fxSource = FX_BROKERAGES.find((x) => x.id === result.brokerage?.fxId)?.source ?? "";

  if (!ready) return null;

  const explain = (l: CostLine): string[] => {
    const d = l.detail;
    if (l.yearly === null) return [b.needs[l.need ?? "brokerage"]];
    switch (l.part) {
      case "fx":
        return [fill(d.from === "own" ? b.fxOwn : b.fxPublished, { amount: money(d.amount ?? 0), cost: money(l.yearly), pct: pct(d.pct ?? 0), name })];
      case "cash": {
        const out = [fill(b.cashLine, { amount: money(d.amount ?? 0), pct: pct(d.pct ?? 0), savings: pct(d.savingsPct ?? 0), cost: money(l.yearly) })];
        if (d.from === "published") out.push(fill(b.cashListed, { name, pct: pct(d.pct ?? 0) }));
        if (l.yearly > 0 && (d.afterTax ?? 0) !== l.yearly) out.push(fill(b.cashAfterTax, { amount: money(d.afterTax ?? 0) }));
        return out;
      }
      case "funds":
        return [fill(b.fundsLine, { pct: pct(d.pct ?? 0), amount: money(d.amount ?? 0), cost: money(l.yearly) })];
      case "account": {
        if (d.from === "typed") return [b.accountTyped];
        const rule = d.rule;
        if (!rule || rule.yearly <= 0) return [fill(b.accountNone, { name })];
        const vars = { name, fee: money(rule.yearly), under: money(rule.under) };
        if (rule.under <= 0) return [fill(rule.plusTax ? b.accountAlwaysTax : b.accountAlways, vars)];
        const held = { held: money(d.amount ?? 0) };
        return [
          fill(rule.orLess ? b.accountOrLess : b.accountUnder, vars),
          fill(feeApplies(rule, d.amount ?? 0) ? b.accountApplies : b.accountWaived, held),
          b.accountWaivers,
        ];
      }
    }
  };

  return (
    <div>
      <p className="muted"><RichText text={t.profile.sharedNote} /> <Link href="/profile">{t.profile.linkShort}</Link></p>

      <Card as="section" className="space-below" aria-labelledby="brokerage-result-heading">
        <h2 id="brokerage-result-heading" className="flush-top">{b.resultLabel}</h2>
        {result.counted > 0 ? (
          <>
            <p className="stat-value" aria-live="polite" aria-atomic="true" data-testid="brokerage-total">{fill(b.totalLine, { amount: money(result.total) })}</p>
            <p className="figure-source">{t.figure.derived}</p>
            {result.counted < 4 && <p className="muted">{fill(b.counted, { n: String(result.counted) })}</p>}
            {result.biggest && <p data-testid="brokerage-biggest">{fill(b.biggest, { part: b.partsLower[result.biggest] })}</p>}
          </>
        ) : (
          <p className="muted" data-testid="brokerage-none">{b.none}</p>
        )}
        <ul className="list">
          {result.lines.map((l) => (
            <li key={l.part} data-part={l.part}>
              <div>
                <strong>{b.parts[l.part]}</strong>
                {explain(l).map((line) => (
                  <p key={line} className="muted credit-fact"><RichText text={line} /></p>
                ))}
              </div>
              {l.yearly !== null && <span className="badge" data-testid={`brokerage-${l.part}`}>{money(l.yearly)}</span>}
            </li>
          ))}
        </ul>
      </Card>

      <fieldset>
        <legend>{b.inputs}</legend>
        <div className="form-grid">
          <label>
            {b.which}
            <select id="brokerage-which" value={setup.id} onChange={(e) => set({ id: (e.target.value as BrokerageSetup["id"]) || "" })}>
              <option value="">{b.choose}</option>
              {BROKERAGE_IDS.map((id) => (
                <option key={id} value={id}>{BROKERAGE_INFO.find((x) => x.id === id)?.name}</option>
              ))}
              <option value="other">{b.other}</option>
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>{b.fxHeading}</legend>
        <div className="form-grid">
          <label>
            {t.fx.yearly}
            <input id="brokerage-fx-yearly" type="number" inputMode="decimal" min={0} step={500} value={profile.fx.yearly || ""} onChange={(e) => setFx({ yearly: typedAmount(e.target.value) })} />
          </label>
          <label>
            {t.fx.size}
            <input id="brokerage-fx-size" type="number" inputMode="decimal" min={0} step={500} value={profile.fx.size || ""} onChange={(e) => setFx({ size: typedAmount(e.target.value) })} />
          </label>
          <label>
            {t.fx.own}
            <input id="brokerage-fx-own" type="number" inputMode="decimal" min={0} max={5} step={0.05} value={profile.fx.own} onChange={(e) => setFx({ own: e.target.value })} />
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>{b.cashHeading}</legend>
        <div className="form-grid">
          <label>
            {b.cash}
            <input id="brokerage-cash" type="number" inputMode="decimal" min={0} step={100} value={setup.cash || ""} onChange={(e) => set({ cash: typedAmount(e.target.value) })} />
          </label>
          <label>
            {b.cashRate}
            <input id="brokerage-cash-rate" type="number" inputMode="decimal" min={0} max={30} step={0.05} value={setup.cashRate} onChange={(e) => set({ cashRate: e.target.value })} />
            <span className="muted">{b.cashRateHint}</span>
          </label>
          <label>
            {t.cash.savingsRate}
            <input
              id="brokerage-savings-rate"
              type="number"
              inputMode="decimal"
              min={0}
              max={30}
              step={0.05}
              value={profile.idleCash.savingsRate || ""}
              onChange={(e) => update({ idleCash: { ...profile.idleCash, savingsRate: typedAmount(e.target.value, 30) } })}
            />
          </label>
        </div>
      </fieldset>

      <p className="muted">{b.accountsHint} <Link href="/net-worth">{b.accountsOpen}</Link></p>

      <section aria-labelledby="brokerage-related-heading" className="space-below">
        <h2 id="brokerage-related-heading">{b.related}</h2>
        <ul>
          <li><Link href="/net-worth#currency-cost">{t.fx.title}</Link></li>
          <li><Link href="/check#idle-cash">{t.cash.title}</Link></li>
          <li><Link href="/net-worth#fees-check">{t.worth.feesTitle}</Link></li>
        </ul>
      </section>

      <p className="muted">{fill(b.sources, { date: humanDate(BROKERAGE_CHECKED_ON, locale, { relative: false, withYear: true }) })}</p>
      {result.brokerage && (
        <ul className="muted">
          <li><a href={result.brokerage.source} target="_blank" rel="noopener noreferrer">{fill(b.sourceLink, { name })}</a></li>
          {fxSource && fxSource !== result.brokerage.source && (
            <li><a href={fxSource} target="_blank" rel="noopener noreferrer">{fill(b.fxSourceLink, { name })}</a></li>
          )}
        </ul>
      )}
    </div>
  );
}
