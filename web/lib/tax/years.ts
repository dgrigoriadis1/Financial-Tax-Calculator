/**
 * Tax-year parameters. 2025 is the year being filed now; 2026 is the year
 * people file in spring 2027. Each year's figures are full-year amounts (not
 * the prorated mid-year payroll values).
 *
 * 2026 sources, read Dec 14, 2026:
 * - Federal brackets, basic personal amount ($16,452, down to $14,829 between
 *   $181,440 and $258,482), Canada employment amount ($1,501), medical
 *   expense threshold ($2,890): CRA "Indexation adjustment for personal income
 *   tax and benefit amounts", modified 2026-11-26.
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
 *   Lowest federal rate 14% for the full year (CRA T4127, 123rd edition, Jul 1, 2026, Table 8.1).
 * - CPP 2026: maximum pensionable earnings $74,600, 5.95%, maximum $4,230.45
 *   (self-employed $8,460.90); CPP2: $85,000, 4%, maximum $416 (self-employed
 *   $832). CRA pages modified 2026-11-09.
 *   https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
 *   https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html
 * - EI 2026: $68,900; 1.63% (maximum $1,123.07), Québec 1.30% ($895.70).
 *   https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html
 * - Québec 2026: QPP $74,600 at 6.30%, maximum $4,479.30; QPP2 $85,000 at 4%,
 *   maximum $416 (Revenu Québec, updated Apr 16, 2026); QPIP $103,000 at
 *   0.430%, maximum $442.90; brackets 14% to $54,345, 19% to $108,680, 24% to
 *   $132,245, 25.75% above (Revenu Québec income tax rates); basic personal
 *   amount $18,952, read from Revenu Québec's 2026 tax table for the
 *   self-employed (Québec tax starts above $18,952).
 *   https://www.revenuquebec.ca/en/businesses/source-deductions-and-employer-contributions/calculating-source-deductions-and-contributions/qpp-contributions/maximum-pensionable-earnings-and-contribution-rate/
 *   https://www.revenuquebec.ca/en/businesses/source-deductions-and-employer-contributions/calculating-source-deductions-and-contributions/qpip-premiums/maximum-insurable-earnings-and-premium-rate/
 *   https://www.revenuquebec.ca/en/citizens/income-tax-return/completing-your-income-tax-return/income-tax-rates/
 *   https://www.revenuquebec.ca/en/citizens/income-tax-return/completing-your-income-tax-return/self-employed-persons-income-tax-return/self-employed-persons-tax-tables-and-contributions/
 * - Other provinces 2026: CRA T4127, 123rd edition (Jul 1, 2026), Tables 8.1
 *   and 8.2, with the full-year values from its mid-year notes: B.C. lowest
 *   rate 5.60% (payroll uses a prorated 6.14%), Newfoundland and Labrador
 *   basic personal amount $13,094 (payroll uses a prorated $15,000), P.E.I. new
 *   20% bracket above $200,000 (payroll uses a prorated 21%). Ontario surtax
 *   20% of tax above $5,818 and 36% above $7,446. Manitoba's brackets and
 *   basic personal amount ($15,780, reduced between $200,000 and $400,000)
 *   stay frozen; Manitoba's own page shows $15,780 for 2024 and 2025.
 *   https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jul/t4127-jul-payroll-deductions-formulas.html
 * - Not re-checked for 2026 yet, carried from 2025: provincial medical
 *   expense thresholds and provincial donation credit rates (see STATUS).
 */
import { PROVINCES, type Bracket, type ProvinceCode, type ProvinceParams } from "./provinces";

export const TAX_YEARS = [2025, 2026] as const;
export type TaxYear = (typeof TAX_YEARS)[number];
/** What the engine assumes when no year is given. */
export const DEFAULT_TAX_YEAR: TaxYear = 2025;
/** The year the tools plan for: RRSP contributions until Mar 1, 2027 and the next return are for 2026. */
export const CURRENT_TAX_YEAR: TaxYear = 2026;

export const isTaxYear = (n: unknown): n is TaxYear => (TAX_YEARS as readonly unknown[]).includes(n);

export interface FederalParams {
  brackets: readonly Bracket[];
  bpa: number;
  bpaMin: number;
  bpaReductionStart: number;
  bpaReductionEnd: number;
  lowestRate: number;
  canadaEmploymentAmount: number;
  medicalThreshold: number;
  /** CPP2/QPP2 ceiling, rate and employee maximum. */
  pension2Upper: number;
  pension2Max: number;
  qpipMax: number;
  qpipRate: number;
  qpipCeiling: number;
  /** Ontario surtax thresholds: 20% above the first, 36% above the second. */
  onSurtax: readonly [number, number];
}

/** Turns bracket start points into [width, rate] pairs. */
function brackets(starts: number[], rates: number[]): Bracket[] {
  return rates.map((r, i) => [i + 1 < starts.length ? starts[i + 1] - starts[i] : Infinity, r] as Bracket);
}

export const FEDERAL_BY_YEAR: Record<TaxYear, FederalParams> = {
  2025: {
    brackets: [
      [57375, 0.145],
      [57375, 0.205],
      [63132, 0.26],
      [75532, 0.29],
      [Infinity, 0.33],
    ],
    bpa: 16129,
    bpaMin: 14538,
    bpaReductionStart: 177882,
    bpaReductionEnd: 253414,
    lowestRate: 0.145,
    canadaEmploymentAmount: 1471,
    medicalThreshold: 2834,
    pension2Upper: 81200,
    pension2Max: 396,
    qpipMax: 484.12,
    qpipRate: 0.00494,
    qpipCeiling: 98000,
    onSurtax: [5710, 7307],
  },
  2026: {
    brackets: brackets([0, 58523, 117045, 181440, 258482], [0.14, 0.205, 0.26, 0.29, 0.33]),
    bpa: 16452,
    bpaMin: 14829,
    bpaReductionStart: 181440,
    bpaReductionEnd: 258482,
    lowestRate: 0.14,
    canadaEmploymentAmount: 1501,
    medicalThreshold: 2890,
    pension2Upper: 85000,
    pension2Max: 416,
    qpipMax: 442.9,
    qpipRate: 0.0043,
    qpipCeiling: 103000,
    onSurtax: [5818, 7446],
  },
};

const CPP_2026 = { pensionRate: 0.0595, pensionSERate: 0.119, pensionMax: 4230.45, pensionSEMax: 8460.9, pensionCeiling: 74600 };
const EI_2026 = { eiRate: 0.0163, eiMax: 1123.07, eiCeiling: 68900 };

/** A province's 2026 parameters: 2025 with the 2026 brackets, basic amount and payroll figures. */
function year2026(code: ProvinceCode, starts: number[], rates: number[], provBPA: number, creditRate?: number): ProvinceParams {
  const base = PROVINCES[code];
  const rate = creditRate ?? base.provCreditRate;
  const lowest = creditRate !== undefined ? { provCreditRate: rate, pensionProvCreditRate: rate, eiProvCreditRate: rate, provMedicalRate: rate, provTuitionRate: rate, provStudentLoanRate: rate, provDonationRate1: rate } : {};
  return {
    ...base,
    ...(code === "QC" ? {} : CPP_2026),
    ...(code === "QC" ? {} : EI_2026),
    ...lowest,
    provBPA,
    provBrackets: brackets(starts, rates),
    topProvRate: rates[rates.length - 1],
  };
}

export const PROVINCES_BY_YEAR: Record<TaxYear, Record<ProvinceCode, ProvinceParams>> = {
  2025: PROVINCES,
  2026: {
    QC: {
      ...year2026("QC", [0, 54345, 108680, 132245], [0.14, 0.19, 0.24, 0.2575], 18952),
      pensionRate: 0.063,
      pensionSERate: 0.126,
      pensionMax: 4479.3,
      pensionSEMax: 8958.6,
      pensionCeiling: 74600,
      eiRate: 0.013,
      eiMax: 895.7,
      eiCeiling: 68900,
    },
    ON: year2026("ON", [0, 53891, 107785, 150000, 220000], [0.0505, 0.0915, 0.1116, 0.1216, 0.1316], 12989),
    BC: year2026("BC", [0, 50363, 100728, 115648, 140430, 190405, 265545], [0.056, 0.077, 0.105, 0.1229, 0.147, 0.168, 0.205], 13216, 0.056),
    AB: year2026("AB", [0, 61200, 154259, 185111, 246813, 370220], [0.08, 0.1, 0.12, 0.13, 0.14, 0.15], 22769),
    MB: year2026("MB", [0, 47000, 100000], [0.108, 0.1275, 0.174], 15780),
    SK: year2026("SK", [0, 54532, 155805], [0.105, 0.125, 0.145], 20381),
    NS: year2026("NS", [0, 30995, 61991, 97417, 157124], [0.0879, 0.1495, 0.1667, 0.175, 0.21], 11932),
    NB: year2026("NB", [0, 52333, 104666, 193861], [0.094, 0.14, 0.16, 0.195], 13664),
    PE: year2026("PE", [0, 33928, 65820, 106890, 142520, 200000], [0.095, 0.1347, 0.166, 0.1762, 0.19, 0.2], 15000),
    NL: year2026(
      "NL",
      [0, 44678, 89354, 159528, 223340, 285319, 570638, 1141275],
      [0.087, 0.145, 0.158, 0.178, 0.198, 0.208, 0.213, 0.218],
      13094,
    ),
  },
};
