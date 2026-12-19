/**
 * Investment income after tax (Dimitri's pick, Dec 19, 2026): the interest
 * and dividends the person types for each taxable account, and what's left
 * after tax on top of their salary, from the same tax calculator. Income in
 * a TFSA, RRSP or FHSA isn't taxed in the year, so it isn't asked for.
 */
import { calculateTax, EMPTY_INPUTS } from "../tax/engine";
import type { ProvinceCode } from "../tax/provinces";
import { CURRENT_TAX_YEAR } from "../tax/years";
import type { Asset, AssetKind } from "./engine";

/** Accounts whose income is taxed in the year it's earned. */
export const TAXABLE_INCOME_KINDS: AssetKind[] = ["chequing", "savings", "nonRegistered"];

const round2 = (n: number) => Math.round(n * 100) / 100;
const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export interface IncomeTotals {
  interest: number;
  eligDiv: number;
  nonEligDiv: number;
}

export function incomeTotals(assets: Asset[]): IncomeTotals {
  const t = { interest: 0, eligDiv: 0, nonEligDiv: 0 };
  for (const a of assets) {
    if (!TAXABLE_INCOME_KINDS.includes(a.kind)) continue;
    t.interest += pos(a.interest);
    t.eligDiv += pos(a.eligDiv);
    t.nonEligDiv += pos(a.nonEligDiv);
  }
  return { interest: round2(t.interest), eligDiv: round2(t.eligDiv), nonEligDiv: round2(t.nonEligDiv) };
}

export interface IncomeTypeResult {
  amount: number;
  /** Tax on this kind alone, on top of the salary. */
  tax: number;
  /** tax / amount */
  rate: number;
}

export interface IncomeAfterTax {
  income: number;
  /** Tax on all of it together, on top of the salary. */
  tax: number;
  kept: number;
  byType: Record<keyof IncomeTotals, IncomeTypeResult>;
}

export function incomeAfterTax(province: ProvinceCode, salary: number, rrsp: number, totals: IncomeTotals): IncomeAfterTax | null {
  const income = round2(totals.interest + totals.eligDiv + totals.nonEligDiv);
  if (income <= 0) return null;
  const base = { ...EMPTY_INPUTS, province, year: CURRENT_TAX_YEAR, employment: pos(salary), rrsp: Math.min(pos(rrsp), pos(salary)) };
  const without = calculateTax(base).totalTax;
  const taxWith = (extra: Partial<IncomeTotals>) => round2(calculateTax({ ...base, ...extra }).totalTax - without);
  const tax = taxWith(totals);
  const one = (k: keyof IncomeTotals): IncomeTypeResult => {
    const amount = totals[k];
    const t = amount > 0 ? taxWith({ [k]: amount }) : 0;
    return { amount, tax: t, rate: amount > 0 ? round2(t / amount * 10000) / 10000 : 0 };
  };
  return { income, tax, kept: round2(income - tax), byType: { interest: one("interest"), eligDiv: one("eligDiv"), nonEligDiv: one("nonEligDiv") } };
}
