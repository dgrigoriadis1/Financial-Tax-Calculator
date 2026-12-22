/**
 * Tax-year parameters. 2025 is the year being filed now; 2026 is the year
 * people file in spring 2027. Each year's figures are full-year amounts (not
 * the prorated mid-year payroll values).
 *
 * 2026 sources, read Dec 14, 2026; re-read Dec 22, 2026 where noted, no change:
 * - Federal brackets, basic personal amount ($16,452, down to $14,829 between
 *   $181,440 and $258,482), Canada employment amount ($1,501), medical
 *   expense threshold ($2,890): CRA "Indexation adjustment for personal income
 *   tax and benefit amounts", modified 2026-12-14, re-read Dec 22, 2026.
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
 *   Lowest federal rate 14% for the full year (CRA T4127, 123rd edition, Jul 1, 2026, Table 8.1).
 * - CPP 2026: maximum pensionable earnings $74,600, 5.95%, maximum $4,230.45
 *   (self-employed $8,460.90); CPP2: $85,000, 4%, maximum $416 (self-employed
 *   $832). CRA pages modified 2026-11-09, re-read Dec 22, 2026.
 *   https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
 *   https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html
 * - EI 2026: $68,900; 1.63% (maximum $1,123.07), Québec 1.30% ($895.70).
 *   Re-read Dec 22, 2026.
 *   https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html
 * - Québec 2026: QPP $74,600 at 6.30%, maximum $4,479.30; QPP2 $85,000 at 4%,
 *   maximum $416 (Revenu Québec, updated Apr 16, 2026); QPIP $103,000 at
 *   0.430%, maximum $442.90; brackets 14% to $54,345, 19% to $108,680, 24% to
 *   $132,245, 25.75% above (Revenu Québec income tax rates); basic personal
 *   amount $18,952, read from Revenu Québec's 2026 tax table for the
 *   self-employed (Québec tax starts above $18,952). Brackets and basic
 *   amount re-read Dec 22, 2026 in Québec Finance's 2027 parameters
 *   (2026 column, Table 3).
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
 *   Re-read Dec 22, 2026 (Tables 8.1 and 8.2, modified 2026-06-03): every
 *   bracket, rate and basic amount above matches. CRA has archived the
 *   edition at a new address:
 *   https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/payroll-deductions-t4127-payroll-deductions-formulas/t4127-jul-123rd-edition-effective-july-1-2026/t4127-jul-payroll-deductions-formulas.html
 * - 2026 medical expense thresholds (the lesser of 3% of net income and):
 *   Ontario $2,940 (Ontario 2026 Fall Statement, indexed amounts); B.C. $2,748
 *   (B.C. basic credits, updated Apr 20, 2026); Saskatchewan $2,735 (2026
 *   Personal Income Tax Structure); Newfoundland and Labrador $2,437 (NL
 *   Finance, modified 2026-09-29), which also confirms its basic amount of
 *   $13,094. Donation rates confirmed for 2026: Ontario 5.05% and 11.16%,
 *   Saskatchewan 10.5% and 14.5%, NL 8.7% and 21.8%, B.C. 20.5% on the part
 *   above $265,545. Re-read Dec 22, 2026: B.C. $2,748 and its 20.5% donation
 *   rate (basic credits page, updated 2026-04-20; indexing paused for 2027 to
 *   2030, so 2027 keeps $2,748), Ontario $2,940 (Fall Statement
 *   provisions), Saskatchewan $2,735 (2026 structure page), NL $13,094 and
 *   $2,437 (NL Finance, modified 2026-09-29) and Manitoba $1,728 and the $625
 *   renters credit (credits page) all unchanged; none of the four has
 *   published 2027 amounts yet. P.E.I. ($1,678) and Nova Scotia ($1,637) set theirs in
 *   statute, not indexed. Manitoba: medical threshold $1,728 and donation
 *   rates 10.8% and 17.4%, the same in 2024 and 2025 on Manitoba's credits
 *   page, and Budget 2026 (Information Bulletin 126, March 2026) changes
 *   neither, so 2025's carry on; the same bulletin confirms the $625 renters
 *   credit. Alberta: medical threshold $2,884 for 2025 (CRA form AB428 2025,
 *   line 48); Alberta says thresholds and credit amounts rise 2% in 2026
 *   (alberta.ca/personal-income-tax, published Mar 4, 2026, re-read Dec 22,
 *   2026), so 2026 is
 *   $2,942 and 2027 $3,001, worked out the same way as its 2026 and 2027
 *   brackets. New Brunswick: $2,798 for 2025 (CRA form NB428 2025, line 43).
 *   New Brunswick indexes its credit amounts by the same factor as its
 *   brackets (2.0% for 2026: $51,306 to $52,333; 2.6% for 2027: $52,333 to
 *   $53,693), so 2026 is worked out as $2,854 and 2027 as $2,928. T4127
 *   124th edition, Table 8.2, confirms the 2027 index rates these use
 *   (Alberta 2.0%, New Brunswick 2.6%; read Dec 22, 2026). Checked Dec 22,
 *   2026: CRA has published only the 2025 New Brunswick tax information
 *   (5004-PC), not the 2026 NB428 form, so both stay worked out until it
 *   appears; re-check in January (docs/DATA-REFRESH.md).
 *   https://www.gov.mb.ca/finance/personal/pcredits.html
 *   https://www.gov.mb.ca/finance/taxation/pubs/bulletins/2026budget.pdf
 *   https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5009-c/5009-c-fill-25e.pdf
 *   https://www.alberta.ca/personal-income-tax
 *   https://budget.ontario.ca/2026/fallstatement/provisions.html
 *   https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/credits/basic
 *   https://www.saskatchewan.ca/residents/taxes-and-investments/personal-income-tax/personal-income-tax-structure
 *   https://www.gov.nl.ca/fin/tax-programs-incentives/personal/personalincometax/
 *
 * 2027 sources, read Dec 14, 2026 and re-read Dec 22, 2026, no change (used
 * for take-home pay in 2027 months):
 * - Federal brackets from $60,044, $120,088, $186,157, $265,203; basic personal
 *   amount $16,879 down to $15,214; Canada employment amount $1,540; medical
 *   threshold $2,966: CRA indexation page above (modified 2026-12-14).
 * - CPP 2027: base rate cut from 9.90% to 9.50%, so employees pay 5.75%;
 *   $76,700, maximum $4,209 (self-employed $8,418); CPP2 $87,400, maximum $428.
 *   EI: $70,800, 1.64% ($1,161.12), Québec 1.29% ($913.32). CRA pages above and
 *   T4127, 124th edition (Jan 1, 2027, modified 2026-11-30), Tables 8.1, 8.2,
 *   8.3, 8.7 and 8.8, which also give every province's 2027 brackets, basic
 *   amounts and Ontario's surtax thresholds ($5,940 and $7,603). B.C. pauses
 *   indexing for 2027 to 2030, so its 2026 brackets and amount carry on.
 *   CPP, CPP2 and EI also re-read on the CRA pages above (Dec 22, 2026).
 *   https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jan/t4127-jan-payroll-deductions-formulas-computer-programs.html
 * - Québec 2027 (Revenu Québec, "Employers: Principal Changes for 2027",
 *   updated 2026-11-25, re-read Dec 22, 2026; indexing 3.15%): brackets 14%
 *   to $56,055, 19% to $112,105, 24% to $136,410, 25.75% above; basic
 *   personal amount $19,549; QPP $76,700 at 6.30%, maximum $4,611.60; QPP2
 *   $87,400, maximum $428; QPIP $106,000 at 0.430%, maximum $455.80. The
 *   brackets and basic amount match Québec Finance's 2027 parameters
 *   (Table 3, read Dec 22, 2026).
 *   https://www.revenuquebec.ca/en/businesses/source-deductions-and-employer-contributions/employers-principal-changes-for-2027/
 *   https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/finances/publications-adm/parametres/AUTEN_IncomeTax2027.pdf
 * - Carried from 2026: Manitoba (frozen); the Ontario, Saskatchewan and NL
 *   medical expense thresholds (no 2027 amount published as of Dec 22, 2026);
 *   and the same items listed as not re-checked for 2026.
 */
import { PROVINCES, type Bracket, type ProvinceCode, type ProvinceParams } from "./provinces";

export const TAX_YEARS = [2025, 2026, 2027] as const;
export type TaxYear = (typeof TAX_YEARS)[number];
/** What the engine assumes when no year is given. */
export const DEFAULT_TAX_YEAR: TaxYear = 2025;
/** The year the tools plan for: RRSP contributions until Mar 1, 2027 and the next return are for 2026. */
export const CURRENT_TAX_YEAR: TaxYear = 2026;
/** When the CURRENT_TAX_YEAR figures were last read at their official sources (the 2026 list at the top of this file). */
export const CURRENT_TAX_YEAR_READ_ON = "2026-12-22";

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
  2027: {
    brackets: brackets([0, 60044, 120088, 186157, 265203], [0.14, 0.205, 0.26, 0.29, 0.33]),
    bpa: 16879,
    bpaMin: 15214,
    bpaReductionStart: 186157,
    bpaReductionEnd: 265203,
    lowestRate: 0.14,
    canadaEmploymentAmount: 1540,
    medicalThreshold: 2966,
    pension2Upper: 87400,
    pension2Max: 428,
    qpipMax: 455.8,
    qpipRate: 0.0043,
    qpipCeiling: 106000,
    onSurtax: [5940, 7603],
  },
};

/** The tax year whose figures apply to a month (YYYY-MM): its own year when Anna has it, otherwise the nearest. */
export function taxYearFor(month: string): TaxYear {
  const y = Number(month.slice(0, 4));
  const known = [...TAX_YEARS].sort((a, b) => a - b);
  let best: TaxYear = known[0];
  for (const k of known) if (k <= y) best = k;
  return best;
}

const CPP_2026 = { pensionRate: 0.0595, pensionSERate: 0.119, pensionMax: 4230.45, pensionSEMax: 8460.9, pensionCeiling: 74600 };
const EI_2026 = { eiRate: 0.0163, eiMax: 1123.07, eiCeiling: 68900 };
const CPP_2027 = { pensionRate: 0.0575, pensionSERate: 0.115, pensionMax: 4209, pensionSEMax: 8418, pensionCeiling: 76700 };
const EI_2027 = { eiRate: 0.0164, eiMax: 1161.12, eiCeiling: 70800 };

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

const PROVINCES_2026: Record<ProvinceCode, ProvinceParams> = {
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
    ON: { ...year2026("ON", [0, 53891, 107785, 150000, 220000], [0.0505, 0.0915, 0.1116, 0.1216, 0.1316], 12989), provMedicalThreshold: 2940 },
    BC: { ...year2026("BC", [0, 50363, 100728, 115648, 140430, 190405, 265545], [0.056, 0.077, 0.105, 0.1229, 0.147, 0.168, 0.205], 13216, 0.056), provMedicalThreshold: 2748 },
    AB: { ...year2026("AB", [0, 61200, 154259, 185111, 246813, 370220], [0.08, 0.1, 0.12, 0.13, 0.14, 0.15], 22769), provMedicalThreshold: 2942 },
    MB: year2026("MB", [0, 47000, 100000], [0.108, 0.1275, 0.174], 15780),
    SK: { ...year2026("SK", [0, 54532, 155805], [0.105, 0.125, 0.145], 20381), provMedicalThreshold: 2735 },
    NS: year2026("NS", [0, 30995, 61991, 97417, 157124], [0.0879, 0.1495, 0.1667, 0.175, 0.21], 11932),
    NB: { ...year2026("NB", [0, 52333, 104666, 193861], [0.094, 0.14, 0.16, 0.195], 13664), provMedicalThreshold: 2854 },
    PE: year2026("PE", [0, 33928, 65820, 106890, 142520, 200000], [0.095, 0.1347, 0.166, 0.1762, 0.19, 0.2], 15000),
    NL: {
      ...year2026(
        "NL",
        [0, 44678, 89354, 159528, 223340, 285319, 570638, 1141275],
        [0.087, 0.145, 0.158, 0.178, 0.198, 0.208, 0.213, 0.218],
        13094,
      ),
      provMedicalThreshold: 2437,
    },
};

/** A province's 2027 parameters: its 2026 parameters with the 2027 brackets, basic amount and payroll figures. */
function year2027(code: ProvinceCode, starts: number[], rates: number[], provBPA: number): ProvinceParams {
  const base = PROVINCES_2026[code];
  return {
    ...base,
    ...(code === "QC" ? {} : CPP_2027),
    ...(code === "QC" ? {} : EI_2027),
    provBPA,
    provBrackets: brackets(starts, rates),
    topProvRate: rates[rates.length - 1],
  };
}

export const PROVINCES_BY_YEAR: Record<TaxYear, Record<ProvinceCode, ProvinceParams>> = {
  2025: PROVINCES,
  2026: PROVINCES_2026,
  2027: {
    QC: {
      ...year2027("QC", [0, 56055, 112105, 136410], [0.14, 0.19, 0.24, 0.2575], 19549),
      pensionRate: 0.063,
      pensionSERate: 0.126,
      pensionMax: 4611.6,
      pensionSEMax: 9223.2,
      pensionCeiling: 76700,
      eiRate: 0.0129,
      eiMax: 913.32,
      eiCeiling: 70800,
    },
    ON: year2027("ON", [0, 55023, 110049, 150000, 220000], [0.0505, 0.0915, 0.1116, 0.1216, 0.1316], 13261),
    BC: year2027("BC", [0, 50363, 100728, 115648, 140430, 190405, 265545], [0.056, 0.077, 0.105, 0.1229, 0.147, 0.168, 0.205], 13216),
    AB: { ...year2027("AB", [0, 62424, 157344, 188813, 251750, 377625], [0.08, 0.1, 0.12, 0.13, 0.14, 0.15], 23225), provMedicalThreshold: 3001 },
    MB: year2027("MB", [0, 47000, 100000], [0.108, 0.1275, 0.174], 15780),
    SK: year2027("SK", [0, 55950, 159856], [0.105, 0.125, 0.145], 21411),
    NS: year2027("NS", [0, 32080, 64160, 100827, 162624], [0.0879, 0.1495, 0.1667, 0.175, 0.21], 12350),
    NB: { ...year2027("NB", [0, 53693, 107388, 198902], [0.094, 0.14, 0.16, 0.195], 14019), provMedicalThreshold: 2928 },
    PE: year2027("PE", [0, 33928, 65820, 106890, 142520, 200000], [0.095, 0.1347, 0.166, 0.1762, 0.19, 0.2], 15000),
    NL: year2027(
      "NL",
      [0, 46152, 92303, 164792, 230710, 294734, 589469, 1178938],
      [0.087, 0.145, 0.158, 0.178, 0.198, 0.208, 0.213, 0.218],
      15495,
    ),
  },
};
