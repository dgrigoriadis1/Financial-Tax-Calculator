"use client";

import Link from "next/link";
import { useMemo } from "react";
import { DebtsEditor } from "@/components/DebtsEditor";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { ASSET_KINDS, INVESTMENT_KINDS, MAX_ASSETS, feeCheck, netWorth, type Asset, type AssetKind } from "@/lib/networth/engine";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { useMasked } from "@/lib/ui/HideAmounts";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

const num = (raw: string) => {
  const v = Number(raw);
  return Number.isFinite(v) && v > 0 ? v : 0;
};

export function NetWorthView({ t, locale }: { t: Dictionary; locale: Locale }) {
  const w = t.worth;
  const { profile, update, ready } = useProfile();
  const { assets, debts } = profile;
  const worth = useMemo(() => netWorth(assets, debts), [assets, debts]);
  const fees = useMemo(() => feeCheck(assets), [assets]);
  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((n: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const pct = (n: number) => new Intl.NumberFormat(fmt, { style: "percent", maximumFractionDigits: 2 }).format(n / 100);
  const setAsset = (i: number, patch: Partial<Asset>) => update({ assets: assets.map((a, j) => (j === i ? { ...a, ...patch } : a)) });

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
              {w.value}
              <input type="number" inputMode="decimal" min={0} step={100} value={a.value || ""} onChange={(e) => setAsset(i, { value: num(e.target.value) })} />
            </label>
            {INVESTMENT_KINDS.includes(a.kind) && (
              <>
                <label>
                  {w.feePct}
                  <input type="number" inputMode="decimal" min={0} max={5} step={0.01} value={a.feePct || ""} onChange={(e) => setAsset(i, { feePct: num(e.target.value) })} />
                </label>
                <label>
                  {w.accountFee}
                  <input type="number" inputMode="decimal" min={0} step={10} value={a.accountFee || ""} onChange={(e) => setAsset(i, { accountFee: num(e.target.value) })} />
                </label>
              </>
            )}
            <button type="button" className="btn secondary" onClick={() => update({ assets: assets.filter((_, j) => j !== i) })} aria-label={`${w.remove}: ${a.name || w.kinds[a.kind]}`}>{w.remove}</button>
          </div>
        ))}
        {assets.some((a) => INVESTMENT_KINDS.includes(a.kind)) && <p className="muted">{w.feeHint}</p>}
        {assets.length < MAX_ASSETS && (
          <button type="button" className="btn" onClick={() => update({ assets: [...assets, { kind: "chequing", name: "", value: 0, feePct: 0, accountFee: 0 }] })}>{w.addAsset}</button>
        )}
      </fieldset>

      <fieldset>
        <legend>{w.oweHeading}</legend>
        <p className="muted">{w.oweHint}</p>
        <DebtsEditor t={t} />
      </fieldset>

      <section aria-live="polite">
        <h2>{w.resultHeading}</h2>
        {worth.own + worth.owe === 0 ? (
          <p className="muted">{w.empty}</p>
        ) : (
          <div className="cards">
            <div className="card">
              <p className="stat-value">{money(worth.net)}</p>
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
            </div>
            <div className="card">
              <h3>{w.feesTitle}</h3>
              {fees ? (
                <>
                  <p className="stat-value">{fill(w.feesLine, { amount: money(fees.yearly) })}</p>
                  {fees.averagePct > 0 && <p>{fill(w.feesAverage, { pct: pct(fees.averagePct) })}</p>}
                  <p className="muted">{fill(w.feesOver, { amount: money(fees.over25) })}</p>
                </>
              ) : (
                <p className="muted">{w.feesNone}</p>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
