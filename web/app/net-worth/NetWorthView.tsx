"use client";

import { Card } from "@/components/Card";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { DebtsEditor } from "@/components/DebtsEditor";
import { reinsert, UndoToast, useUndo } from "@/components/UndoToast";
import { RichText } from "@/components/RichText";
import { Figure } from "@/components/Figure";
import { TYPED, worthSource } from "@/lib/profile/source";
import { formatMoney, typedAmount } from "@/lib/ui/money";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { ASSET_KINDS, INVESTMENT_KINDS, MAX_ASSETS, feeCheck, netWorth, type Asset, type AssetKind } from "@/lib/networth/engine";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { withLinked } from "@/lib/profile/source";
import { addPoint, recordMonth, worthChange } from "@/lib/networth/history";
import { TAXABLE_INCOME_KINDS, incomeAfterTax, incomeTotals } from "@/lib/networth/income";
import { todayIso } from "@/lib/budget/engine";
import { WorthChart } from "./WorthChart";
import { MIX_CLASSES, actualMix, mixPercents, splitNewMoney, targetAddsUp } from "@/lib/networth/mix";
import { useMasked } from "@/lib/ui/HideAmounts";
import { TableScroll } from "@/components/TableScroll";
import { BANK_IDS, type BankId } from "@/lib/accounts/banks";
import { AccountsByBank, type CardFact } from "./AccountsByBank";
import type { BankOffer } from "@/lib/accounts/offers";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

// Typed numbers are capped, so 50 pasted digits never reach a figure (docs/RESILIENCE.md case 13).
const num = typedAmount;

export function NetWorthView({ t, locale, cards = [], offers = [] }: { t: Dictionary; locale: Locale; cards?: CardFact[]; offers?: readonly BankOffer[] }) {
  const w = t.worth;
  const { profile, update, ready } = useProfile();
  const { assets, debts, worthHistory, province, income, rrsp } = profile;
  const assetsRef = useRef(assets);
  assetsRef.current = assets;
  const undoAsset = useUndo();
  const removeAsset = (i: number) => {
    const item = assets[i];
    update({ assets: assets.filter((_, j) => j !== i) });
    undoAsset.offer({ name: item.name || w.kinds[item.kind], undo: () => update({ assets: reinsert(assetsRef.current, item, i) }) });
  };
  const worth = useMemo(() => netWorth(assets, debts), [assets, debts]);
  const fees = useMemo(() => feeCheck(assets), [assets]);
  const invest = useMemo(() => incomeAfterTax(province, income, rrsp, incomeTotals(assets)), [province, income, rrsp, assets]);
  const thisMonth = useMemo(() => todayIso().slice(0, 7), []);
  const change = useMemo(() => worthChange(worthHistory), [worthHistory]);
  const [past, setPast] = useState({ month: "", net: "", note: "" });
  const [newMoney, setNewMoney] = useState(1000);
  const mix = useMemo(() => actualMix(assets), [assets]);
  const mixPct = useMemo(() => mixPercents(mix), [mix]);
  const target = profile.targetMix;
  const targetTotal = target.stocks + target.bonds + target.cash;
  // Targets that don't add up to 100% mark their fields (transitions doc, row 10).
  const mixOff = targetTotal > 0 && !targetAddsUp(target);
  const split = useMemo(() => splitNewMoney(mix, target, newMoney), [mix, target, newMoney]);
  const hasMix = mix.stocks + mix.bonds > 0;
  const hasWorth = worth.own + worth.owe > 0;
  // One point a month: whenever the total changes, this month's point follows it.
  useEffect(() => {
    if (!ready || !hasWorth) return;
    const next = recordMonth(worthHistory, thisMonth, worth.net);
    if (next !== worthHistory) update({ worthHistory: next });
  }, [ready, hasWorth, worth.net, worthHistory, thisMonth, update]);
  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((n: number) => formatMoney(n, locale));
  // Headline figures, each with where it came from (components/Figure.tsx).
  const fig = { locale, labels: t.figure };
  const pct = (n: number) => new Intl.NumberFormat(fmt, { style: "percent", maximumFractionDigits: 2 }).format(n / 100);
  const monthName = (m: string) => new Intl.DateTimeFormat(fmt, { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`));
  // Typing over a value a connection wrote makes it the person's own again (withLinked drops the emptied mark).
  const setAsset = (i: number, patch: Partial<Asset>) => update({ assets: assets.map((a, j) => (j === i ? withLinked({ ...a, ...patch }) : a)) });

  if (!ready) return null;

  return (
    <div>
      <p className="muted"><RichText text={t.profile.sharedNote} /> <Link href="/profile">{t.profile.linkShort}</Link></p>
      <fieldset>
        <legend>{w.ownHeading}</legend>
        {assets.map((a, i) => (
          <div className="form-grid" key={i}>
            <label>
              {w.kind}
              <select value={a.kind} onChange={(e) => setAsset(i, { kind: e.target.value as AssetKind })}>
                {ASSET_KINDS.map((k) => (
                  <option key={k} value={k}>{w.kinds[k]}</option>
                ))}
              </select>
            </label>
            <label>
              {w.name}
              <input type="text" maxLength={40} value={a.name} onChange={(e) => setAsset(i, { name: e.target.value })} />
            </label>
            <label>
              {w.bank}
              <select value={a.bank ?? ""} onChange={(e) => setAsset(i, { bank: (e.target.value || undefined) as BankId | undefined })}>
                <option value="">{w.bankNone}</option>
                {BANK_IDS.map((b) => (
                  <option key={b} value={b}>{w.bankNames[b]}</option>
                ))}
              </select>
            </label>
            <label>
              {w.value}
              <input type="number" inputMode="decimal" min={0} step={100} value={a.value || ""} onChange={(e) => setAsset(i, { value: num(e.target.value), linked: undefined })} />
            </label>
            {INVESTMENT_KINDS.includes(a.kind) && (
              <>
                <label>
                  {w.feePct}
                  <input type="number" inputMode="decimal" min={0} max={5} step={0.01} value={a.feePct || ""} onChange={(e) => setAsset(i, { feePct: num(e.target.value) })} />
                </label>
                <label>
                  {t.mix.stocksPct}
                  <input type="number" inputMode="decimal" min={0} max={100} step={5} value={a.stocksPct || ""} onChange={(e) => setAsset(i, { stocksPct: Math.min(100, num(e.target.value)) })} />
                </label>
                <label>
                  {w.accountFee}
                  <input type="number" inputMode="decimal" min={0} step={10} value={a.accountFee || ""} onChange={(e) => setAsset(i, { accountFee: num(e.target.value) })} />
                </label>
              </>
            )}
            {TAXABLE_INCOME_KINDS.includes(a.kind) && (
              <>
                <label>
                  {w.interest}
                  <input type="number" inputMode="decimal" min={0} step={10} value={a.interest || ""} onChange={(e) => setAsset(i, { interest: num(e.target.value) })} />
                </label>
                {a.kind === "nonRegistered" && (
                  <>
                    <label>
                      {w.eligDiv}
                      <input type="number" inputMode="decimal" min={0} step={10} value={a.eligDiv || ""} onChange={(e) => setAsset(i, { eligDiv: num(e.target.value) })} />
                    </label>
                    <label>
                      {w.nonEligDiv}
                      <input type="number" inputMode="decimal" min={0} step={10} value={a.nonEligDiv || ""} onChange={(e) => setAsset(i, { nonEligDiv: num(e.target.value) })} />
                    </label>
                  </>
                )}
              </>
            )}
            <button type="button" className="btn secondary" onClick={() => removeAsset(i)} aria-label={`${w.remove}: ${a.name || w.kinds[a.kind]}`}>{w.remove}</button>
          </div>
        ))}
        {assets.some((a) => INVESTMENT_KINDS.includes(a.kind)) && <p className="muted">{w.feeHint}</p>}
        {assets.length < MAX_ASSETS && (
          <button type="button" className="btn" onClick={() => update({ assets: [...assets, { kind: "chequing", name: "", value: 0, feePct: 0, accountFee: 0, interest: 0, eligDiv: 0, nonEligDiv: 0, stocksPct: 0 }] })}>{w.addAsset}</button>
        )}
      </fieldset>

      <fieldset>
        <legend>{w.oweHeading}</legend>
        <p className="muted">{w.oweHint}</p>
        <DebtsEditor t={t} locale={locale} />
      </fieldset>

      <section>
        <h2>{w.resultHeading}</h2>
        {!hasWorth ? (
          <p className="muted">{w.empty}</p>
        ) : (
          <div className="cards">
            <Card>
              <Figure {...fig} source={worthSource(assets, profile.debts)} amount={worth.net} owed={worth.net < 0} live />
              <p>{fill(w.ownLine, { amount: money(worth.own) })}</p>
              <p>{fill(w.oweLine, { amount: money(worth.owe) })}</p>
              {worth.byKind.length > 0 && (
                <ul className="list">
                  {worth.byKind.map((k) => (
                    <li key={k.kind}>
                      <span>{w.kinds[k.kind]}</span>
                      <strong>{money(k.value)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card>
              <h3 id="fees-check">{w.feesTitle}</h3>
              {fees ? (
                <>
                  <Figure {...fig} source={TYPED} amount={fees.yearly} line={w.feesLine} />
                  {fees.averagePct > 0 && <p>{fill(w.feesAverage, { pct: pct(fees.averagePct) })}</p>}
                  <p className="muted">{fill(w.feesOver, { amount: money(fees.over25) })}</p>
                </>
              ) : (
                <p className="muted">{w.feesNone}</p>
              )}
              <Link href="/tools/brokerage-cost">{t.brokerage.openFrom}</Link>
            </Card>
            <AccountsByBank t={t} locale={locale} cards={cards} offers={offers} />
            <Card>
              <h3>{w.incomeTitle}</h3>
              {invest ? (
                <>
                  <p className="stat-value">{fill(w.incomeLine, { kept: money(invest.kept), income: money(invest.income) })}</p>
                  <p>{fill(w.incomeTax, { tax: money(invest.tax) })}</p>
                  <ul>
                    {(["interest", "eligDiv", "nonEligDiv"] as const)
                      .filter((k) => invest.byType[k].amount > 0)
                      .map((k) => (
                        <li key={k}>{fill(w.incomeRate, { name: w.incomeTypes[k], amount: money(invest.byType[k].amount), rate: pct(invest.byType[k].rate * 100) })}</li>
                      ))}
                  </ul>
                  <p className="muted">{w.incomeToTax} <Link href="/tools/tax-calculator">{t.nav.taxCalculator}</Link></p>
                </>
              ) : (
                <p className="muted">{w.incomeNone}</p>
              )}
              <p className="muted"><Link href="/tools/capital-gains">{t.gains.open}</Link></p>
              <p className="muted">{w.incomeRegistered}</p>
            </Card>
          </div>
        )}
      </section>

      <section>
        <h2>{t.mix.title}</h2>
        <p className="muted"><RichText text={t.mix.intro} /></p>
        <p className="muted">{t.mix.stocksHint}</p>
        <fieldset>
          <legend>{t.mix.targetHeading}</legend>
          <div className="form-grid">
            {MIX_CLASSES.map((c) => (
              <label key={c}>
                {t.mix.classes[c]} (%)
                <input type="number" inputMode="decimal" min={0} max={100} step={5} value={target[c] || ""} aria-invalid={mixOff ? true : undefined} aria-describedby={mixOff ? "mix-error" : undefined} onChange={(e) => update({ targetMix: { ...target, [c]: Math.min(100, num(e.target.value)) } })} />
              </label>
            ))}
            <label>
              {t.mix.newMoney}
              <input type="number" inputMode="decimal" min={0} step={100} value={newMoney || ""} onChange={(e) => setNewMoney(num(e.target.value))} />
            </label>
          </div>
        </fieldset>
        {mixOff && <p className="error" id="mix-error">{fill(t.mix.notHundred, { total: pct(targetTotal) })}</p>}
        {hasMix && targetAddsUp(target) ? (
          <div className="cards">
            <Card>
              <ul>
                {MIX_CLASSES.map((c) => (
                  <li key={c}>{fill(t.mix.compare, { name: t.mix.classes[c], actual: pct(mixPct[c]), target: pct(target[c]) })}</li>
                ))}
              </ul>
            </Card>
            {newMoney > 0 && (
              <Card>
                <h3>{t.mix.splitHeading}</h3>
                <ul className="list">
                  {MIX_CLASSES.map((c) => (
                    <li key={c}>
                      <span>{t.mix.classes[c]}</span>
                      <strong>{money(split[c])}</strong>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
        ) : (
          <p className="muted">{t.mix.none}</p>
        )}
        <p className="muted"><RichText text={t.mix.note} /></p>
      </section>

      <section>
        <h2>{w.historyTitle}</h2>
        <p className="muted"><RichText text={w.historyIntro} /></p>
        {change && <Figure {...fig} source={TYPED} amount={change.since} sign={change.since >= 0 ? "+" : ""} line={w.historyChange} vars={{ month: monthName(change.first.month) }} />}
        {worthHistory.length >= 2 ? (
          <>
            <WorthChart points={worthHistory} money={money} monthName={monthName} label={w.historyLabel} />
            <details>
              <summary>{w.historyTable}</summary>
              <TableScroll label={w.historyTable}>
              <table>
                <thead>
                  <tr><th scope="col">{w.colMonth}</th><th scope="col" className="num">{w.colNet}</th><th scope="col">{w.colNote}</th><th scope="col"><span className="visually-hidden">{w.remove}</span></th></tr>
                </thead>
                <tbody>
                  {worthHistory.map((p) => (
                    <tr key={p.month}>
                      <td>{monthName(p.month)}</td>
                      <td className="num">{money(p.net)}</td>
                      <td>{p.note}</td>
                      <td>
                        {p.month !== thisMonth && (
                          <button type="button" className="btn secondary" onClick={() => update({ worthHistory: worthHistory.filter((q) => q.month !== p.month) })} aria-label={`${w.remove}: ${monthName(p.month)}`}>{w.remove}</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </TableScroll>
            </details>
          </>
        ) : (
          <p className="muted">{w.historyNone}</p>
        )}
        <fieldset>
          <legend>{w.pastHeading}</legend>
          <div className="form-grid">
            <label>
              {w.pastMonth}
              <input type="month" max={thisMonth} value={past.month} onChange={(e) => setPast({ ...past, month: e.target.value })} />
            </label>
            <label>
              {w.pastNet}
              <input type="number" inputMode="decimal" step={1000} value={past.net} onChange={(e) => setPast({ ...past, net: e.target.value })} />
            </label>
            <label>
              {w.pastNote}
              <input type="text" maxLength={60} value={past.note} onChange={(e) => setPast({ ...past, note: e.target.value })} />
            </label>
          </div>
          <button
            type="button"
            className="btn"
            disabled={!past.month || past.month >= thisMonth || past.net === "" || !Number.isFinite(Number(past.net))}
            onClick={() => {
              update({ worthHistory: addPoint(worthHistory, past.month, Number(past.net), past.note) });
              setPast({ month: "", net: "", note: "" });
            }}
          >
            {w.pastAdd}
          </button>
        </fieldset>
      </section>
      {undoAsset.removed && <UndoToast message={t.budget.removedLine.replace("{name}", undoAsset.removed.name)} undoLabel={t.budget.undo} onUndo={undoAsset.removed.undo} onDone={undoAsset.done} />}
    </div>
  );
}
