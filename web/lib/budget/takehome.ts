/**
 * Take-home pay for a salaried employee: salary minus income tax and payroll
 * deductions, for the same tax year as the tax calculator (2025).
 *
 * Payroll figures (2025), read Dec 14, 2026:
 * - CPP: basic exemption $3,500; rate, ceiling and maximum from provinces.ts.
 *   https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
 * - CPP2: 4% on earnings from $71,300 to $81,200, maximum $396.
 *   https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html
 * - QPP: basic exemption $3,500; QPP2 4% up to $81,200, maximum $396.
 *   https://www.revenuquebec.ca/en/businesses/source-deductions-and-employer-contributions/calculating-source-deductions-and-contributions/qpp-contributions/maximum-pensionable-earnings-and-contribution-rate/
 * - QPIP: 0.494% on up to $98,000, maximum $484.12.
 *   https://www.revenuquebec.ca/en/businesses/source-deductions-and-employer-contributions/calculating-source-deductions-and-contributions/qpip-premiums/maximum-insurable-earnings-and-premium-rate/
 * - EI: rate, ceiling and maximum from provinces.ts.
 *
 * CPP2/QPP2 is deducted for income tax (line 22215) by the tax engine.
 * Benefits, workplace pensions and other pay-stub deductions are entered by
 * the user.
 */
import { EMPTY_INPUTS, PENSION2_MAX, calculateTax } from "../tax/engine";
import { type ProvinceCode } from "../tax/provinces";
import { CURRENT_TAX_YEAR, FEDERAL_BY_YEAR, PROVINCES_BY_YEAR, type TaxYear } from "../tax/years";

export const PENSION_BASIC_EXEMPTION = 3500;
export const PENSION2_CEILING = 81200;
export const PENSION2_RATE = 0.04;
export { PENSION2_MAX };
export const QPIP_RATE = 0.00494;
export const QPIP_CEILING = 98000;

export interface TakeHome {
  salary: number;
  pension: number;
  pension2: number;
  ei: number;
  qpip: number;
  incomeTax: number;
  /** Yearly take-home after tax and payroll deductions. */
  net: number;
  /** The tax year the figures are for. */
  year: TaxYear;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function takeHome(province: ProvinceCode, salary: number, year: TaxYear = CURRENT_TAX_YEAR): TakeHome {
  const s = Number.isFinite(salary) && salary > 0 ? salary : 0;
  const p = PROVINCES_BY_YEAR[year][province];
  const f = FEDERAL_BY_YEAR[year];
  const pension = round2(Math.min(Math.max(0, Math.min(s, p.pensionCeiling) - PENSION_BASIC_EXEMPTION) * p.pensionRate, p.pensionMax));
  const pension2 = round2(Math.min(Math.max(0, Math.min(s, f.pension2Upper) - p.pensionCeiling) * PENSION2_RATE, f.pension2Max));
  const ei = round2(Math.min(Math.min(s, p.eiCeiling) * p.eiRate, p.eiMax));
  const qpip = p.hasQPIP ? round2(Math.min(Math.min(s, f.qpipCeiling) * f.qpipRate, f.qpipMax)) : 0;
  const incomeTax =
    s > 0 ? calculateTax({ ...EMPTY_INPUTS, province, year, employment: s, pensionContrib: pension, pension2Contrib: pension2, ei, qpip }).totalTax : 0;
  const net = Math.max(0, s - incomeTax - pension - pension2 - ei - qpip);
  return { salary: s, pension, pension2, ei, qpip, incomeTax, net, year };
}
