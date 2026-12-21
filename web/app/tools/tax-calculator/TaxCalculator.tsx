"use client";

import { WasThisUseful } from "@/components/WasThisUseful";
import { useMasked } from "@/lib/ui/HideAmounts";
import Link from "next/link";
import { RichText } from "@/components/RichText";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { EMPTY_INPUTS, calculateTax, marginalRates, type TaxInputs } from "@/lib/tax/engine";
import { PROVINCES, PROVINCE_CODES, isProvinceCode } from "@/lib/tax/provinces";
import { CURRENT_TAX_YEAR, TAX_YEARS, isTaxYear } from "@/lib/tax/years";
import { saveScenario, type SaveResult } from "./actions";
import { settle } from "@/lib/ui/safe";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { incomeTotals } from "@/lib/networth/income";

type NumericKey = keyof Omit<TaxInputs, "province" | "provCredits" | "year">;

const SECTIONS: { key: "employmentSection" | "seSection" | "investSection" | "deductionSection"; fields: NumericKey[] }[] = [
  { key: "employmentSection", fields: ["employment", "federalWithheld", "provincialWithheld", "pensionContrib", "pension2Contrib", "ei", "qpip", "dues"] },
  { key: "seSection", fields: ["seRevenue", "expEquip", "expFees", "expMeals", "expPhone", "expCCA", "seOtherExpenses", "homeOffice", "vehicle"] },
  { key: "investSection", fields: ["interest", "eligDiv", "nonEligDiv", "capGains", "capLosses"] },
  { key: "deductionSection", fields: ["rrsp", "fhsa", "childcare", "moving", "studentLoan", "medical", "donations", "tuition"] },
];

export function TaxCalculator({ t, locale, signedIn }: { t: Dictionary; locale: Locale; signedIn: boolean }) {
  const { profile, ready, update } = useProfile();
  const [inputs, setInputs] = useState<TaxInputs>({ ...EMPTY_INPUTS, year: CURRENT_TAX_YEAR });
  // Fill in what the shared profile already knows, once it has loaded.
  const seeded = useRef(false);
  useEffect(() => {
    if (!ready || seeded.current) return;
    seeded.current = true;
    const invest = incomeTotals(profile.assets);
    setInputs((prev) => ({ ...prev, province: profile.province, employment: profile.income, rrsp: profile.rrsp, interest: invest.interest, eligDiv: invest.eligDiv, nonEligDiv: invest.nonEligDiv }));
  }, [ready, profile]);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"idle" | "saved" | "error" | "signedOut">("idle");
  const [pending, startTransition] = useTransition();

  const result = useMemo(() => calculateTax(inputs), [inputs]);
  const marginal = useMemo(() => marginalRates(result.totalIncome, inputs.province, inputs.year), [result.totalIncome, inputs.province, inputs.year]);
  const province = PROVINCES[inputs.province];

  const money = useMasked((n: number) =>
    new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const pct = (n: number) => (locale === "fr" ? `${n.toFixed(1).replace(".", ",")} %` : `${n.toFixed(1)}%`);
  const balance = (n: number) => `${n > 0 ? t.tax.youOwe : t.tax.refund}: ${money(Math.abs(n))}`;

  // Amounts are never below zero: a minus sign typed by mistake counts as nothing, like an empty box.
  const amount = (raw: string) => {
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : 0;
  };
  const setNumber = (key: NumericKey, raw: string) => {
    const clean = amount(raw);
    setInputs((prev) => ({ ...prev, [key]: clean }));
    if (key === "employment") update({ income: clean });
    if (key === "rrsp") update({ rrsp: clean });
    setStatus("idle");
  };
  const setCredit = (id: string, raw: string) => {
    setInputs((prev) => ({ ...prev, provCredits: { ...prev.provCredits, [id]: amount(raw) } }));
    setStatus("idle");
  };

  const onSave = () =>
    startTransition(async () => {
      // A name of only spaces gets the default name, so the save never fails on it.
      const r = await settle<SaveResult>(() => saveScenario(name.trim() || `${province.name} ${new Date().toISOString().slice(0, 10)}`, inputs), { ok: false, reason: "error" });
      setStatus(r.ok ? "saved" : r.reason === "signed_out" ? "signedOut" : "error");
    });

  const visibleFields = (fields: NumericKey[]) => fields.filter((f) => f !== "qpip" || province.hasQPIP);

  return (
    <div>
      <p className="muted"><RichText text={t.profile.sharedNote} /> <Link href="/profile">{t.profile.linkShort}</Link></p>
      <fieldset>
        <legend>{t.tax.province}</legend>
        <label>
          {t.tax.year}
          <select
            value={inputs.year ?? CURRENT_TAX_YEAR}
            onChange={(e) => {
              const y = Number(e.target.value);
              if (isTaxYear(y)) setInputs((prev) => ({ ...prev, year: y }));
            }}
          >
            {[...TAX_YEARS].filter((y) => y <= CURRENT_TAX_YEAR).reverse().map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <span className="muted">{(inputs.year ?? CURRENT_TAX_YEAR) === CURRENT_TAX_YEAR ? t.tax.yearHintNext : t.tax.yearHintPast}</span>
        </label>
        <label>
          {t.tax.province}
          <select
            value={inputs.province}
            onChange={(e) => {
              const code = e.target.value;
              if (isProvinceCode(code)) {
                setInputs((prev) => ({ ...prev, province: code, provCredits: {} }));
                update({ province: code });
              }
            }}
          >
            {PROVINCE_CODES.map((code) => (
              <option key={code} value={code}>{PROVINCES[code].name}</option>
            ))}
          </select>
        </label>
      </fieldset>

      {SECTIONS.map((section) => (
        <fieldset key={section.key}>
          <legend>{t.tax[section.key]}</legend>
          <div className="form-grid">
            {visibleFields(section.fields).map((field) => (
              <label key={field}>
                {t.fields[field]}
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={inputs[field] === 0 ? "" : String(inputs[field])}
                  onChange={(e) => setNumber(field, e.target.value)}
                />
              </label>
            ))}
          </div>
        </fieldset>
      ))}

      {province.provCredits.length > 0 && (
        <fieldset>
          <legend>{t.tax.provSection}</legend>
          <div className="form-grid">
            {province.provCredits.map((id) => (
              <label key={id}>
                {(t.fields as Record<string, string>)[id] ?? id}
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={inputs.provCredits[id] ? String(inputs.provCredits[id]) : ""}
                  onChange={(e) => setCredit(id, e.target.value)}
                />
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <section aria-live="polite">
        <h2>{t.tax.results}</h2>
        <div className="results">
          <div className="stat"><div className="label">{t.tax.totalTax}</div><div className="value">{money(result.totalTax)}</div></div>
          <div className="stat"><div className="label">{t.tax.federalBalance}</div><div className={`value ${result.federal.balance > 0 ? "owe" : ""}`}>{balance(result.federal.balance)}</div></div>
          <div className="stat"><div className="label">{t.tax.provincialBalance}</div><div className={`value ${result.provincial.balance > 0 ? "owe" : ""}`}>{balance(result.provincial.balance)}</div></div>
          <div className="stat"><div className="label">{t.tax.combinedBalance}</div><div className={`value ${result.combinedBalance > 0 ? "owe" : ""}`}>{balance(result.combinedBalance)}</div></div>
          <div className="stat"><div className="label">{t.tax.taxableIncome}</div><div className="value">{money(result.taxableIncome)}</div></div>
          <div className="stat"><div className="label">{t.tax.effectiveRate}</div><div className="value">{pct(result.effectiveRate)}</div></div>
          <div className="stat"><div className="label">{t.tax.marginalRate}</div><div className="value">{pct(marginal.combined * 100)}</div></div>
        </div>
        <p className="notice" style={{ marginTop: 16 }}>{t.tax.disclaimer}</p>
        <p className="notice">{t.tax.benefitsNote}</p>

        {signedIn ? (
          <div className="btn-row" style={{ alignItems: "flex-end" }}>
            <label style={{ minWidth: 240 }}>
              {t.tax.scenarioName}
              <input type="text" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <button className="btn" type="button" onClick={onSave} disabled={pending}>{t.tax.save}</button>
            {status === "saved" && <span role="status">{t.tax.saved}</span>}
            {status === "error" && <span className="error" role="alert">{t.auth.error}</span>}
            {status === "signedOut" && <Link href="/sign-in">{t.tax.signInToSave}</Link>}
          </div>
        ) : (
          <p><Link href="/sign-in">{t.tax.signInToSave}</Link></p>
        )}
      </section>
      <WasThisUseful t={t} tool="tax" shown={result.totalIncome > 0} />
    </div>
  );
}
