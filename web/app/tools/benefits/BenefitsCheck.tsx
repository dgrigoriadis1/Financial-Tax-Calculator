"use client";

import { WasThisUseful } from "@/components/WasThisUseful";
import { useMasked } from "@/lib/ui/HideAmounts";
import { useMemo } from "react";
import Link from "next/link";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { PROVINCES, PROVINCE_CODES, isProvinceCode } from "@/lib/tax/provinces";
import { BENEFITS_CHECKED_ON, checkBenefits } from "@/lib/benefits/engine";
import { MAX_CHILDREN } from "@/lib/profile/schema";

const clampKids = (v: string) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, MAX_CHILDREN) : 0;
};

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

export function BenefitsCheck({ t, locale }: { t: Dictionary; locale: Locale }) {
  const b = t.benefits;
  const { profile, update } = useProfile();
  const { province, income, household, home } = profile;
  // Home costs are kept in the profile, so Next $1,000 counts the same Ontario credit.
  const { rentPaid, propertyTax, senior, northernOntario: northern, dentalCoverage } = home;
  const setHome = (patch: Partial<typeof home>) => update({ home: { ...home, ...patch } });
  const results = useMemo(
    () => checkBenefits({ province, income, workIncome: income, rentPaid, propertyTax, household, senior, northernOntario: northern, dentalCoverage }),
    [province, income, rentPaid, propertyTax, household, senior, northern, dentalCoverage],
  );

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((n: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const dateName = new Intl.DateTimeFormat(fmt, { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${BENEFITS_CHECKED_ON}T00:00:00Z`),
  );

  return (
    <div>
      <p className="muted"><RichText text={t.profile.sharedNote} /> <Link href="/profile">{t.profile.linkShort}</Link></p>
      <fieldset>
        <legend>{t.check.aboutYou}</legend>
        <div className="form-grid">
          <label>
            {t.check.province}
            <select value={province} onChange={(e) => isProvinceCode(e.target.value) && update({ province: e.target.value })}>
              {PROVINCE_CODES.map((c) => (
                <option key={c} value={c}>{PROVINCES[c].name}</option>
              ))}
            </select>
          </label>
          <label>
            {b.income}
            <input type="number" inputMode="decimal" min={0} step={1000} value={income || ""} onChange={(e) => update({ income: Number(e.target.value) || 0 })} />
            <span className="muted"><RichText text={b.incomeHint} /></span>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>{b.householdHeading}</legend>
        <p className="muted">{b.householdHint}</p>
        <div className="form-grid">
          <label className="checkbox">
            <input type="checkbox" checked={household.partner} onChange={(e) => update({ household: { ...household, partner: e.target.checked } })} />{" "}
            {b.partner}
          </label>
          {household.partner && (
            <label>
              {b.partnerIncome}
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step={1000}
                value={household.partnerIncome || ""}
                onChange={(e) => update({ household: { ...household, partnerIncome: Number(e.target.value) || 0 } })}
              />
            </label>
          )}
          <label>
            {b.childrenUnder6}
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_CHILDREN}
              step={1}
              value={household.childrenUnder6 || ""}
              onChange={(e) => update({ household: { ...household, childrenUnder6: clampKids(e.target.value) } })}
            />
          </label>
          <label>
            {b.children6to17}
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_CHILDREN}
              step={1}
              value={household.children6to17 || ""}
              onChange={(e) => update({ household: { ...household, children6to17: clampKids(e.target.value) } })}
            />
          </label>
        </div>
      </fieldset>

      {province === "ON" && (
        <fieldset>
          <legend>{b.homeHeading}</legend>
          <p className="muted"><RichText text={b.homeHint} /></p>
          <div className="form-grid">
            <label>
              {b.rentPaid}
              <input type="number" inputMode="decimal" min={0} step={100} value={rentPaid || ""} onChange={(e) => setHome({ rentPaid: Number(e.target.value) || 0 })} />
            </label>
            <label>
              {b.propertyTax}
              <input type="number" inputMode="decimal" min={0} step={100} value={propertyTax || ""} onChange={(e) => setHome({ propertyTax: Number(e.target.value) || 0 })} />
            </label>
          </div>
          <label className="checkbox">
            <input type="checkbox" checked={senior} onChange={(e) => setHome({ senior: e.target.checked })} />{" "}
            {b.senior}
          </label>
          <label className="checkbox">
            <input type="checkbox" checked={northern} onChange={(e) => setHome({ northernOntario: e.target.checked })} />{" "}
            {b.northern}
          </label>
        </fieldset>
      )}

      <label className="checkbox">
        <input type="checkbox" checked={dentalCoverage} onChange={(e) => setHome({ dentalCoverage: e.target.checked })} />{" "}
        {b.dental}
      </label>

      <section aria-live="polite">
        {income <= 0 ? (
          <p className="muted">{b.needIncome}</p>
        ) : (
          <div className="cards">
            {results.map((r) => (
              <div className="card" key={r.id}>
                <h2 className="minor">{b.names[r.id]}</h2>
                <p><strong>{b[r.status]}</strong></p>
                {r.upTo !== null && <p>{fill(b.upTo, { amount: money(r.upTo) })}</p>}
                {r.estimate !== null && r.estimate > 0 && <p><RichText text={fill(b.estimate, { amount: money(r.estimate) })} /></p>}
                <p className="muted"><RichText text={b.notes[r.id]} /></p>
                <p className="muted">
                  {fill(b.checkedOn, { date: dateName })}{" "}
                  <a href={r.sourceUrl} rel="noopener noreferrer" target="_blank">{b.official}</a>
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
      <WasThisUseful t={t} tool="benefits" shown={income > 0} />
    </div>
  );
}
