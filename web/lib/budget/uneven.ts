/**
 * Uneven-income mode (backlog 13) for the self-employed: no one withholds
 * tax from their payments, and money comes in unevenly. Anna works out the
 * share of each payment to set aside for tax and CPP/QPP, and the steady
 * monthly pay that's left to budget with, using the tax calculator's 2025
 * figures.
 *
 * The tax on business income is worked out on top of any salary (the salary's
 * own tax is withheld at work), so the set-aside is the extra tax the
 * business income adds, plus both halves of CPP/QPP and CPP2/QPP2 on it.
 * Québec's QPIP premium for the self-employed isn't included yet.
 *
 * Instalments (CRA "Who has to pay", modified 2026-01-20): required when net
 * tax owing is more than $3,000 ($1,800 in Québec) this year and in either of
 * the two previous years; due March 15, June 15, September 15 and
 * December 15 (CRA "Required tax instalments for individuals").
 */
import { EMPTY_INPUTS, calculateTax } from "../tax/engine";
import { CURRENT_TAX_YEAR } from "../tax/years";
import type { ProvinceCode } from "../tax/provinces";

export const INSTALMENT_THRESHOLD = 3000;
export const INSTALMENT_THRESHOLD_QC = 1800;
export const INSTALMENT_SOURCE =
  "https://www.canada.ca/en/revenue-agency/services/payments/payments-cra/individual-payments/income-tax-instalments/who-pays-instalments.html";

export interface UnevenResult {
  /** Business income after expenses for the year. */
  yearlyNet: number;
  /** Tax and CPP/QPP the business income adds for the year. */
  owing: number;
  /** Share of each payment to set aside, 0 to 1. */
  setAsideShare: number;
  /** What's left each month to pay yourself, evened out. */
  steadyMonthly: number;
  /** True when the yearly amount owing is over the instalment threshold. */
  instalmentsLikely: boolean;
}

const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function unevenIncome(province: ProvinceCode, salary: number, yearlyNet: number): UnevenResult {
  const net = nonNeg(yearlyNet);
  const employment = nonNeg(salary);
  if (net === 0) return { yearlyNet: 0, owing: 0, setAsideShare: 0, steadyMonthly: 0, instalmentsLikely: false };
  const withBusiness = calculateTax({ ...EMPTY_INPUTS, province, year: CURRENT_TAX_YEAR, employment, seRevenue: net });
  const salaryOnly = calculateTax({ ...EMPTY_INPUTS, province, year: CURRENT_TAX_YEAR, employment });
  const extraTax = Math.max(0, withBusiness.totalTax - salaryOnly.totalTax);
  const owing = Math.round((extraTax + withBusiness.sePension + withBusiness.sePension2) * 100) / 100;
  // The CRA's test uses net tax owing to the CRA: in Québec that's federal tax only (QPP goes to Revenu Québec).
  const federalExtra = Math.max(0, withBusiness.federal.tax - salaryOnly.federal.tax);
  const instalmentsLikely =
    province === "QC" ? federalExtra > INSTALMENT_THRESHOLD_QC : owing > INSTALMENT_THRESHOLD;
  return {
    yearlyNet: net,
    owing,
    setAsideShare: Math.min(1, owing / net),
    steadyMonthly: Math.round(((net - owing) / 12) * 100) / 100,
    instalmentsLikely,
  };
}
