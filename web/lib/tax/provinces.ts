/**
 * Province and territory tax parameters for the 2025 tax year.
 *
 * Ported unchanged from the original static calculator (repo root index.html,
 * Feb 2026). Values are the inputs the original engine used; see
 * docs/STATUS.md for figures the tester has flagged for review.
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
  provMedicalRate: number;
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
      "pensionMax": 4342,
      "pensionSEMax": 8683,
      "pensionCeiling": 71300,
      "pensionProvCreditRate": 0.14,
      "eiRate": 0.0131,
      "eiMax": 860,
      "eiCeiling": 65700,
      "eiProvCreditRate": 0.14,
      "hasQPIP": true,
      "hasSurtax": false,
      "abatement": 0.165,
      "provBPA": 17183,
      "provBrackets": [
        [53255, 0.14],
        [53255, 0.19],
        [18210, 0.24],
        [Infinity, 0.2575]
      ],
      "topProvRate": 0.2575,
      "provCreditRate": 0.14,
      "provDonationRate1": 0.2,
      "provDonationRate2": 0.24,
      "provMedicalRate": 0.2,
      "provTuitionRate": 0.2,
      "provStudentLoanRate": 0.2,
      "provCredits": ["rent", "political", "workPremiumIncome"]
    },
    "ON": {
      "name": "Ontario",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 3867,
      "pensionSEMax": 7735,
      "pensionCeiling": 68500,
      "pensionProvCreditRate": 0.0505,
      "eiRate": 0.0166,
      "eiMax": 1049,
      "eiCeiling": 63200,
      "eiProvCreditRate": 0.0505,
      "hasQPIP": false,
      "hasSurtax": true,
      "abatement": 0,
      "provBPA": 11865,
      "provBrackets": [
        [51446, 0.0505],
        [51446, 0.0915],
        [65397, 0.1116],
        [70000, 0.1216],
        [Infinity, 0.1316]
      ],
      "topProvRate": 0.1316,
      "provCreditRate": 0.0505,
      "provDonationRate1": 0.0505,
      "provDonationRate2": 0.1116,
      "provMedicalRate": 0.0505,
      "provTuitionRate": 0.0505,
      "provStudentLoanRate": 0.0505,
      "provCredits": ["otb"]
    },
    "BC": {
      "name": "British Columbia",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 3867,
      "pensionSEMax": 7735,
      "pensionCeiling": 68500,
      "pensionProvCreditRate": 0.0506,
      "eiRate": 0.0166,
      "eiMax": 1049,
      "eiCeiling": 63200,
      "eiProvCreditRate": 0.0506,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 11981,
      "provBrackets": [
        [45654, 0.0506],
        [45654, 0.077],
        [14962, 0.105],
        [21985, 0.1229],
        [53578, 0.147],
        [Infinity, 0.205]
      ],
      "topProvRate": 0.205,
      "provCreditRate": 0.0506,
      "provDonationRate1": 0.0506,
      "provDonationRate2": 0.165,
      "provMedicalRate": 0.0506,
      "provTuitionRate": 0.0506,
      "provStudentLoanRate": 0.0506,
      "provCredits": ["catc"]
    },
    "AB": {
      "name": "Alberta",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 3867,
      "pensionSEMax": 7735,
      "pensionCeiling": 68500,
      "pensionProvCreditRate": 0.1,
      "eiRate": 0.0166,
      "eiMax": 1049,
      "eiCeiling": 63200,
      "eiProvCreditRate": 0.1,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 21003,
      "provBrackets": [
        [148269, 0.1],
        [12292, 0.12],
        [24588, 0.13],
        [49294, 0.14],
        [Infinity, 0.15]
      ],
      "topProvRate": 0.15,
      "provCreditRate": 0.1,
      "provDonationRate1": 0.1,
      "provDonationRate2": 0.21,
      "provMedicalRate": 0.1,
      "provTuitionRate": 0.1,
      "provStudentLoanRate": 0.1,
      "provCredits": []
    },
    "MB": {
      "name": "Manitoba",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 3867,
      "pensionSEMax": 7735,
      "pensionCeiling": 68500,
      "pensionProvCreditRate": 0.108,
      "eiRate": 0.0166,
      "eiMax": 1049,
      "eiCeiling": 63200,
      "eiProvCreditRate": 0.108,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 15780,
      "provBrackets": [
        [47000, 0.108],
        [50900, 0.1275],
        [Infinity, 0.174]
      ],
      "topProvRate": 0.174,
      "provCreditRate": 0.108,
      "provDonationRate1": 0.108,
      "provDonationRate2": 0.174,
      "provMedicalRate": 0.108,
      "provTuitionRate": 0.108,
      "provStudentLoanRate": 0.108,
      "provCredits": ["rent"]
    },
    "SK": {
      "name": "Saskatchewan",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 3867,
      "pensionSEMax": 7735,
      "pensionCeiling": 68500,
      "pensionProvCreditRate": 0.105,
      "eiRate": 0.0166,
      "eiMax": 1049,
      "eiCeiling": 63200,
      "eiProvCreditRate": 0.105,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 17661,
      "provBrackets": [
        [49720, 0.105],
        [92338, 0.125],
        [Infinity, 0.145]
      ],
      "topProvRate": 0.145,
      "provCreditRate": 0.105,
      "provDonationRate1": 0.105,
      "provDonationRate2": 0.145,
      "provMedicalRate": 0.105,
      "provTuitionRate": 0.105,
      "provStudentLoanRate": 0.105,
      "provCredits": []
    },
    "NS": {
      "name": "Nova Scotia",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 3867,
      "pensionSEMax": 7735,
      "pensionCeiling": 68500,
      "pensionProvCreditRate": 0.0879,
      "eiRate": 0.0166,
      "eiMax": 1049,
      "eiCeiling": 63200,
      "eiProvCreditRate": 0.0879,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 8481,
      "provBrackets": [
        [29590, 0.0879],
        [29590, 0.1495],
        [33820, 0.1667],
        [57000, 0.175],
        [Infinity, 0.21]
      ],
      "topProvRate": 0.21,
      "provCreditRate": 0.0879,
      "provDonationRate1": 0.0879,
      "provDonationRate2": 0.21,
      "provMedicalRate": 0.0879,
      "provTuitionRate": 0.0879,
      "provStudentLoanRate": 0.0879,
      "provCredits": []
    },
    "NB": {
      "name": "New Brunswick",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 3867,
      "pensionSEMax": 7735,
      "pensionCeiling": 68500,
      "pensionProvCreditRate": 0.094,
      "eiRate": 0.0166,
      "eiMax": 1049,
      "eiCeiling": 63200,
      "eiProvCreditRate": 0.094,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 12458,
      "provBrackets": [
        [47715, 0.094],
        [47715, 0.14],
        [19570, 0.16],
        [Infinity, 0.195]
      ],
      "topProvRate": 0.195,
      "provCreditRate": 0.094,
      "provDonationRate1": 0.094,
      "provDonationRate2": 0.195,
      "provMedicalRate": 0.094,
      "provTuitionRate": 0.094,
      "provStudentLoanRate": 0.094,
      "provCredits": []
    },
    "PE": {
      "name": "Prince Edward Island",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 3867,
      "pensionSEMax": 7735,
      "pensionCeiling": 68500,
      "pensionProvCreditRate": 0.0965,
      "eiRate": 0.0166,
      "eiMax": 1049,
      "eiCeiling": 63200,
      "eiProvCreditRate": 0.0965,
      "hasQPIP": false,
      "hasSurtax": true,
      "abatement": 0,
      "provBPA": 12000,
      "provBrackets": [
        [32656, 0.0965],
        [63852, 0.1363],
        [Infinity, 0.1665]
      ],
      "topProvRate": 0.1665,
      "provCreditRate": 0.0965,
      "provDonationRate1": 0.0965,
      "provDonationRate2": 0.1665,
      "provMedicalRate": 0.0965,
      "provTuitionRate": 0.0965,
      "provStudentLoanRate": 0.0965,
      "provCredits": []
    },
    "NL": {
      "name": "Newfoundland & Labrador",
      "pensionPlan": "CPP",
      "pensionRate": 0.0595,
      "pensionSERate": 0.119,
      "pensionMax": 3867,
      "pensionSEMax": 7735,
      "pensionCeiling": 68500,
      "pensionProvCreditRate": 0.087,
      "eiRate": 0.0166,
      "eiMax": 1049,
      "eiCeiling": 63200,
      "eiProvCreditRate": 0.087,
      "hasQPIP": false,
      "hasSurtax": false,
      "abatement": 0,
      "provBPA": 10818,
      "provBrackets": [
        [43198, 0.087],
        [43198, 0.145],
        [71806, 0.158],
        [71806, 0.178],
        [Infinity, 0.213]
      ],
      "topProvRate": 0.213,
      "provCreditRate": 0.087,
      "provDonationRate1": 0.087,
      "provDonationRate2": 0.213,
      "provMedicalRate": 0.087,
      "provTuitionRate": 0.087,
      "provStudentLoanRate": 0.087,
      "provCredits": []
    }
};

export const PROVINCE_CODES = Object.keys(PROVINCES) as ProvinceCode[];

export function isProvinceCode(value: unknown): value is ProvinceCode {
  return typeof value === "string" && value in PROVINCES;
}
