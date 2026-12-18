/**
 * Province and territory tax parameters for the 2025 tax year.
 *
 * Brackets, basic personal amounts and lowest-rate credit rates are the
 * full-year 2025 figures (audited Dec 14, 2026). Sources:
 * - CRA T4127 Payroll Deductions Formulas, 120th edition (Jan 1, 2025),
 *   Tables 8.1 and 8.2, and 121st edition (Jul 1, 2025) for mid-year changes:
 *   Alberta's new 8% bracket on the first $60,000 (credits now at 8%; the
 *   2% supplemental credit on credits above $60,000 is not modelled yet),
 *   Saskatchewan BPA $19,491, PEI BPA $14,650, Nova Scotia BPA $11,744 for
 *   all incomes, Manitoba thresholds and BPA frozen at 2024 levels.
 *   https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/payroll-deductions-t4127-payroll-deductions-formulas/t4127-jan-120th-edition-effective-january-1-2025/t4127-jan-payroll-deductions-formulas-computer-programs.html
 *   https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/payroll-deductions-t4127-payroll-deductions-formulas/t4127-jul-121st-edition-effective-july-1-2025/t4127-jul-payroll-deductions-formulas.html
 * - Québec: Revenu Québec income tax rates (2025) and line 350 ($18,571).
 *   https://www.revenuquebec.ca/en/citizens/income-tax-return/completing-your-income-tax-return/income-tax-rates/
 * PEI has no surtax for 2025.
 * CPP, QPP and EI (2025, audited Dec 14, 2026):
 * - CPP: YMPE $71,300, 5.95%, employee max $4,034.10, self-employed $8,068.20.
 *   https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
 * - QPP: $71,300, 6.40%, employee max $4,339.20 (self-employed: twice that).
 *   https://www.revenuquebec.ca/en/businesses/source-deductions-and-employer-contributions/calculating-source-deductions-and-contributions/qpp-contributions/maximum-pensionable-earnings-and-contribution-rate/
 * - EI: $65,700; 1.64% (max $1,077.48), Québec 1.31% (max $860.67).
 *   https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html
 * - Donation credit rates (2025), read Dec 14, 2026. First $200 at the lowest
 *   rate unless noted; above $200:
 *   QC 20% / 24%, 25.75% on the part in the top bracket (Revenu Québec, line 395):
 *   https://www.revenuquebec.ca/en/citizens/income-tax-return/completing-your-income-tax-return/how-to-complete-your-income-tax-return/line-by-line-help/350-to-398-1-non-refundable-tax-credits/line-395/
 *   BC 16.8%, 20.5% on the part of taxable income above $259,829 (B.C. basic
 *   credits, updated Apr 20, 2026):
 *   https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/credits/basic
 *   AB 60% on the first $200, 21% above (Alberta Personal Income Tax
 *   (Charitable and Other Gifts) Amendment Act, 2022, SA 2022 c18, in force
 *   Jan 1, 2023 by Bill 10, 2023):
 *   https://docs.assembly.ab.ca/LADDAR_files/docs/bills/bill/legislature_30/session_4/20221129_bill-202.pdf
 *   https://docs.assembly.ab.ca/LADDAR_files/docs/bills/bill/legislature_30/session_4/20221129_bill-010.pdf
 *   NB 17.95% (New Brunswick Income Tax Act s. 25):
 *   https://laws.gnb.ca/en/document/cs/N-6.001
 *   PE 19% (PEI Income Tax Act s. 10 and s. 7(e), current to Jul 1, 2025):
 *   https://www.princeedwardisland.ca/sites/default/files/legislation/i-01-income_tax_act.pdf
 *   NL 21.8% (NL Finance, personal income tax, 2025):
 *   https://www.gov.nl.ca/fin/tax-programs-incentives/personal/personalincometax/
 *   NS 8.79% and 21%: Nova Scotia Income Tax Act s. 11 gives the first $200
 *   at the "appropriate percentage" and the rest at the "highest percentage",
 *   which s. 7 defines as the lowest and highest bracket rates in s. 8
 *   (consolidated Act read Dec 18, 2026, same address as below). ON, MB and SK
 *   were confirmed for 2026 (see years.ts).
 * - Medical expense thresholds (2025), read Dec 14, 2026: the lesser of 3% of
 *   net income and ON $2,885 (Ontario 2025 Fall Statement, indexed amounts,
 *   https://budget.ontario.ca/2025/fallstatement/provisions.html), BC $2,689
 *   (B.C. basic credits page), SK $2,681 (2025 Personal Income Tax Structure,
 *   https://www.saskatchewan.ca/residents/taxes-and-investments/personal-income-tax/2025-personal-income-tax-structure),
 *   MB $1,728 (https://www.gov.mb.ca/finance/personal/pcredits.html), NL $2,410
 *   (NL Finance page above), PE $1,678 (PEI Income Tax Act s. 11), NS $1,637
 *   (Nova Scotia Income Tax Act s. 12, not indexed, consolidated Sep 3, 2026,
 *   https://nslegislature.ca/sites/default/files/legc/statutes/income%20tax.pdf).
 *   Québec: 3% of family income with no dollar cap (Revenu Québec, line 381,
 *   https://www.revenuquebec.ca/en/citizens/income-tax-return/completing-your-income-tax-return/how-to-complete-your-income-tax-return/line-by-line-help/350-to-398-1-non-refundable-tax-credits/line-381/).
 *   Alberta $2,884 (CRA form AB428 2025, line 48). New Brunswick $2,798 (CRA
 *   form NB428 2025, line 43, 5004-C E (25), read Dec 15, 2026).
 * Refundable credits (Québec work premium, Manitoba renters credit) are in
 * engine.ts with their sources.
 */
export type ProvinceCode = "QC" | "ON" | "BC" | "AB" | "MB" | "SK" | "NS" | "NB" | "PE" | "NL";

/** [width of bracket, rate]. The last bracket's width is Infinity. */
export type Bracket = readonly [number, number];

export interface ProvinceParams {
  name: string;
  pensionPlan: "QPP" | "CPP";
  pensionRate: number;
  pensionSERate: number;
  pensionMax: number;
  pensionSEMax: number;
  pensionCeiling: number;
  pensionProvCreditRate: number;
  eiRate: number;
  eiMax: number;
  eiCeiling: number;
  eiProvCreditRate: number;
  hasQPIP: boolean;
  hasSurtax: boolean;
  abatement: number;
  provBPA: number;
  provBrackets: readonly Bracket[];
  topProvRate: number;
  provCreditRate: number;
  provDonationRate1: number;
  provDonationRate2: number;
  /**
   * Higher rate on gifts above $200, limited to the part of taxable income in
   * the top bracket (Québec 25.75%, British Columbia 20.5%). Absent elsewhere.
   */
  provDonationRateTop?: number;
  provMedicalRate: number;
  /**
   * Medical expenses count above the lesser of 3% of net income and this
   * amount (2025). Absent: 3% with no dollar cap (Québec), or not yet
   * checked (Alberta, New Brunswick).
   */
  provMedicalThreshold?: number;
  provTuitionRate: number;
  provStudentLoanRate: number;
  /** Ids of province-specific credit inputs the calculator shows. */
  provCredits: readonly string[];
}

export const TAX_YEAR = 2025;

export const PROVINCES: Record<ProvinceCode, ProvinceParams> =
{
    "QC": {
      "name": "Québec",
      "pensionPlan": "QPP",
      "pensionRate": 0.064,
      "pensionSERate": 0.128,
      "pensionMax": 4339.2,
      "pensionSEMax": 8678.4,
      "pensionCeiling": 71300,
      "pensionProvCreditRate": 0.14,
      "eiRate": 0.0131,
      "eiMax": 860.67,
      "eiCeiling": 65700,
      "eiProvCreditRate": 0.14,
      "hasQPIP": true,
      "hasSurtax": false,
      "abatement": 0.165,
      "provBPA": 18571,
      "provBrackets": [
        [53255, 0.14],
        [53240, 0.19],
        [23095, 0.24],
        [Infinity, 0.2575]
      ],
      "topProvRate": 0.2575,
      "provCreditRate": 0.14,
      "provDonationRate1": 0.2,
      "provDonationRate2": 0.24,
      "provDonationRateTop": 0.2575,
      // Medical expenses (line 381) and student loan interest (line 385) are
      // added at line 388 and multiplied by 20%: Revenu Québec, TP-1.D-V
      // (2025-12), page 4, line 389, read Dec 17, 2026. Other non-refundable
      // credits use 14% (line 377.1).
      "provMedicalRate": 0.2,
      // Tuition fees paid for 2014 and later give the credit at 8%; 20% is only
      // for unused fees from 1997 to 2013 (Revenu Québec, line 398 help page,
      // updated Nov 2, 2026, read Dec 17, 2026). Not used by the engine yet.
      "provTuitionRate": 0.08,
      "provStudentLoanRate": 0.2,
      "provCredits": []
    },
    "ON": {
      "name": "Ontario",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 4034.1,
      "pensionSEMax": 8068.2,
      "pensionCeiling": 71300,
      "pensionProvCreditRate": 0.0505,
      "eiRate": 0.0164,
      "eiMax": 1077.48,
      "eiCeiling": 65700,
      "eiProvCreditRate": 0.0505,
      "hasQPIP": false,
      "hasSurtax": true,
      "abatement": 0,
      "provBPA": 12747,
      "provBrackets": [
        [52886, 0.0505],
        [52889, 0.0915],
        [44225, 0.1116],
        [70000, 0.1216],
        [Infinity, 0.1316]
      ],
      "topProvRate": 0.1316,
      "provCreditRate": 0.0505,
      "provDonationRate1": 0.0505,
      "provDonationRate2": 0.1116,
      "provMedicalRate": 0.0505,
      "provMedicalThreshold": 2885,
      "provTuitionRate": 0.0505,
      "provStudentLoanRate": 0.0505,
      "provCredits": []
    },
    "BC": {
      "name": "British Columbia",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 4034.1,
      "pensionSEMax": 8068.2,
      "pensionCeiling": 71300,
      "pensionProvCreditRate": 0.0506,
      "eiRate": 0.0164,
      "eiMax": 1077.48,
      "eiCeiling": 65700,
      "eiProvCreditRate": 0.0506,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 12932,
      "provBrackets": [
        [49279, 0.0506],
        [49281, 0.077],
        [14598, 0.105],
        [24249, 0.1229],
        [48899, 0.147],
        [73523, 0.168],
        [Infinity, 0.205]
      ],
      "topProvRate": 0.205,
      "provCreditRate": 0.0506,
      "provDonationRate1": 0.0506,
      "provDonationRate2": 0.168,
      "provDonationRateTop": 0.205,
      "provMedicalRate": 0.0506,
      "provMedicalThreshold": 2689,
      "provTuitionRate": 0.0506,
      "provStudentLoanRate": 0.0506,
      "provCredits": []
    },
    "AB": {
      "name": "Alberta",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 4034.1,
      "pensionSEMax": 8068.2,
      "pensionCeiling": 71300,
      "pensionProvCreditRate": 0.08,
      "eiRate": 0.0164,
      "eiMax": 1077.48,
      "eiCeiling": 65700,
      "eiProvCreditRate": 0.08,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 22323,
      "provBrackets": [
        [60000, 0.08],
        [91234, 0.1],
        [30247, 0.12],
        [60493, 0.13],
        [120987, 0.14],
        [Infinity, 0.15]
      ],
      "topProvRate": 0.15,
      "provCreditRate": 0.08,
      "provDonationRate1": 0.6,
      "provDonationRate2": 0.21,
      "provMedicalRate": 0.08,
      "provMedicalThreshold": 2884,
      "provTuitionRate": 0.08,
      "provStudentLoanRate": 0.08,
      "provCredits": []
    },
    "MB": {
      "name": "Manitoba",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 4034.1,
      "pensionSEMax": 8068.2,
      "pensionCeiling": 71300,
      "pensionProvCreditRate": 0.108,
      "eiRate": 0.0164,
      "eiMax": 1077.48,
      "eiCeiling": 65700,
      "eiProvCreditRate": 0.108,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 15780,
      "provBrackets": [
        [47000, 0.108],
        [53000, 0.1275],
        [Infinity, 0.174]
      ],
      "topProvRate": 0.174,
      "provCreditRate": 0.108,
      "provDonationRate1": 0.108,
      "provDonationRate2": 0.174,
      "provMedicalRate": 0.108,
      "provMedicalThreshold": 1728,
      "provTuitionRate": 0.108,
      "provStudentLoanRate": 0.108,
      "provCredits": ["rent"]
    },
    "SK": {
      "name": "Saskatchewan",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 4034.1,
      "pensionSEMax": 8068.2,
      "pensionCeiling": 71300,
      "pensionProvCreditRate": 0.105,
      "eiRate": 0.0164,
      "eiMax": 1077.48,
      "eiCeiling": 65700,
      "eiProvCreditRate": 0.105,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 19491,
      "provBrackets": [
        [53463, 0.105],
        [99287, 0.125],
        [Infinity, 0.145]
      ],
      "topProvRate": 0.145,
      "provCreditRate": 0.105,
      "provDonationRate1": 0.105,
      "provDonationRate2": 0.145,
      "provMedicalRate": 0.105,
      "provMedicalThreshold": 2681,
      "provTuitionRate": 0.105,
      "provStudentLoanRate": 0.105,
      "provCredits": []
    },
    "NS": {
      "name": "Nova Scotia",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 4034.1,
      "pensionSEMax": 8068.2,
      "pensionCeiling": 71300,
      "pensionProvCreditRate": 0.0879,
      "eiRate": 0.0164,
      "eiMax": 1077.48,
      "eiCeiling": 65700,
      "eiProvCreditRate": 0.0879,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 11744,
      "provBrackets": [
        [30507, 0.0879],
        [30508, 0.1495],
        [34868, 0.1667],
        [58767, 0.175],
        [Infinity, 0.21]
      ],
      "topProvRate": 0.21,
      "provCreditRate": 0.0879,
      "provDonationRate1": 0.0879,
      "provDonationRate2": 0.21,
      "provMedicalRate": 0.0879,
      "provMedicalThreshold": 1637,
      "provTuitionRate": 0.0879,
      "provStudentLoanRate": 0.0879,
      "provCredits": []
    },
    "NB": {
      "name": "New Brunswick",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 4034.1,
      "pensionSEMax": 8068.2,
      "pensionCeiling": 71300,
      "pensionProvCreditRate": 0.094,
      "eiRate": 0.0164,
      "eiMax": 1077.48,
      "eiCeiling": 65700,
      "eiProvCreditRate": 0.094,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 13396,
      "provBrackets": [
        [51306, 0.094],
        [51308, 0.14],
        [87446, 0.16],
        [Infinity, 0.195]
      ],
      "topProvRate": 0.195,
      "provCreditRate": 0.094,
      "provDonationRate1": 0.094,
      "provDonationRate2": 0.1795,
      "provMedicalRate": 0.094,
      "provMedicalThreshold": 2798,
      "provTuitionRate": 0.094,
      "provStudentLoanRate": 0.094,
      "provCredits": []
    },
    "PE": {
      "name": "Prince Edward Island",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 4034.1,
      "pensionSEMax": 8068.2,
      "pensionCeiling": 71300,
      "pensionProvCreditRate": 0.095,
      "eiRate": 0.0164,
      "eiMax": 1077.48,
      "eiCeiling": 65700,
      "eiProvCreditRate": 0.095,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 14650,
      "provBrackets": [
        [33328, 0.095],
        [31328, 0.1347],
        [40344, 0.166],
        [35000, 0.1762],
        [Infinity, 0.19]
      ],
      "topProvRate": 0.19,
      "provCreditRate": 0.095,
      "provDonationRate1": 0.095,
      "provDonationRate2": 0.19,
      "provMedicalRate": 0.095,
      "provMedicalThreshold": 1678,
      "provTuitionRate": 0.095,
      "provStudentLoanRate": 0.095,
      "provCredits": []
    },
    "NL": {
      "name": "Newfoundland & Labrador",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 4034.1,
      "pensionSEMax": 8068.2,
      "pensionCeiling": 71300,
      "pensionProvCreditRate": 0.087,
      "eiRate": 0.0164,
      "eiMax": 1077.48,
      "eiCeiling": 65700,
      "eiProvCreditRate": 0.087,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 11067,
      "provBrackets": [
        [44192, 0.087],
        [44190, 0.145],
        [69410, 0.158],
        [63118, 0.178],
        [61304, 0.198],
        [282215, 0.208],
        [564429, 0.213],
        [Infinity, 0.218]
      ],
      "topProvRate": 0.218,
      "provCreditRate": 0.087,
      "provDonationRate1": 0.087,
      "provDonationRate2": 0.218,
      "provMedicalRate": 0.087,
      "provMedicalThreshold": 2410,
      "provTuitionRate": 0.087,
      "provStudentLoanRate": 0.087,
      "provCredits": []
    }
};

export const PROVINCE_CODES = Object.keys(PROVINCES) as ProvinceCode[];

export function isProvinceCode(value: unknown): value is ProvinceCode {
  return typeof value === "string" && value in PROVINCES;
}
