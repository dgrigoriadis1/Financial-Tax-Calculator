/**
 * Canadian personal income tax estimate (federal + one province), 2025.
 *
 * A pure, framework-free port of `calculate()` from the original static
 * calculator. It takes plain numbers and returns plain numbers, so it can be
 * unit tested, run on the server, and reused by future tools.
 *
 * Income-side behaviour still matches the original page (see
 * tests/tax-engine.test.ts). Known accuracy issues are tracked in
 * docs/STATUS.md and are fixed in their own reviewed pull requests, never
 * silently. Fixed so far: the basic personal amount is a credit, not a
 * deduction (Dec 14, 2026).
 *
 * Not financial or tax advice.
 */
import { type Bracket, type ProvinceCode, type ProvinceParams } from "./provinces";
import { DEFAULT_TAX_YEAR, FEDERAL_BY_YEAR, PROVINCES_BY_YEAR, type TaxYear } from "./years";

export type { TaxYear } from "./years";

export const FEDERAL_BRACKETS: readonly Bracket[] = [
  [57375, 0.145],
  [57375, 0.205],
  [63132, 0.26],
  [75532, 0.29],
  [Infinity, 0.33],
];

/**
 * Federal basic personal amount, 2025. Full amount up to net income of
 * $177,882, reduced in a straight line to $14,538 at $253,414 and above.
 * Source: CRA, line 30000 basic personal amount (2025).
 * https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-30000-basic-personal-amount.html
 */
export const FEDERAL_BPA = 16129;
export const FEDERAL_BPA_MIN = 14538;
export const FEDERAL_BPA_REDUCTION_START = 177882;
export const FEDERAL_BPA_REDUCTION_END = 253414;

/**
 * Rate applied to the basic personal amount credit: the lowest federal rate.
 * For 2025 the full-year rate is 14.5% (15% to June 30, 14% from July 1).
 * Source: CRA, Income tax rates and income thresholds (2025).
 * https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/income-tax/reducing-remuneration-subject-income-tax.html
 * All federal non-refundable credits at the lowest rate use it, not only the
 * basic personal amount (CRA T4127, 121st edition: the credit rate follows
 * the lowest rate). Donations above $200 keep their own 29% rate (33% for
 * the part of taxable income in the top bracket).
 */
export const FEDERAL_LOWEST_RATE = 0.145;

/**
 * Canada employment amount, 2025: the lesser of $1,471 and employment income,
 * as a credit at the lowest rate. Source: CRA line 31260 (2025).
 * https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31260-canada-employment-amount.html
 */
export const CANADA_EMPLOYMENT_AMOUNT = 1471;

/**
 * Federal medical expense threshold, 2025: the lesser of $2,834 and 3% of net
 * income. Source: CRA RC4065 Medical Expenses 2025.
 * https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc4065/medical-expenses.html
 */
export const FEDERAL_MEDICAL_THRESHOLD = 2834;

/**
 * Québec Parental Insurance Plan, 2025: employee maximum $484.12 (0.494% of up
 * to $98,000). Premiums are a federal credit (CRA line 31205) and a Québec
 * credit. https://www.revenuquebec.ca/en/businesses/source-deductions-and-employer-contributions/calculating-source-deductions-and-employer-contributions/quebec-parental-insurance-plan-premiums/maximum-insurable-earnings-and-premium-rate/
 */
export const QPIP_MAX = 484.12;

/**
 * Share of CPP/QPP contributions that is the base amount (a credit, line
 * 30800); the rest, the first additional "enhanced" amount, is a deduction
 * (line 22215). 2025: CPP 4.95 of 5.95 points (max credit $3,356.10), QPP 5.4
 * of 6.4 points (max $3,661.20).
 * https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-30800-cpp-qpp-contributions-through-employment.html
 */
export const PENSION_ENHANCED_RATE = 0.01;
export function pensionBaseShare(pensionRate: number): number {
  return (pensionRate - PENSION_ENHANCED_RATE) / pensionRate;
}

/** Federal basic personal amount for a given net income. */
export function federalBasicPersonalAmount(netIncome: number, year: TaxYear = DEFAULT_TAX_YEAR): number {
  const f = FEDERAL_BY_YEAR[year];
  if (netIncome <= f.bpaReductionStart) return f.bpa;
  if (netIncome >= f.bpaReductionEnd) return f.bpaMin;
  const share = (netIncome - f.bpaReductionStart) / (f.bpaReductionEnd - f.bpaReductionStart);
  return f.bpa - (f.bpa - f.bpaMin) * share;
}

/**
 * CPP2 and QPP2 (second additional contributions), 2025: 4% on earnings from
 * the first ceiling up to $81,200, maximum $396. The whole amount is a
 * deduction: CRA line 22215 uses boxes 16, 16A, 17 and 17A of the T4, and
 * its maximum of $1,074 is $678 first additional plus $396 second additional
 * (2025 Income Tax and Benefit Guide, line 22215, page modified 2026-01-20,
 * read Dec 14, 2026,
 * https://www.canada.ca/en/revenue-agency/services/forms-publications/tax-packages-years/general-income-tax-benefit-package/non-residents/5013-g/guide-non-residents-deemed-residents-deductions-net-income-taxable-income.html).
 */
export const PENSION2_MAX = 396;

export interface TaxInputs {
  province: ProvinceCode;
  /** Tax year; 2025 when left out. */
  year?: TaxYear;
  employment: number;
  federalWithheld: number;
  provincialWithheld: number;
  pensionContrib: number;
  /** CPP2 or QPP2 (second additional) contributions, T4 box 16A or 17A. */
  pension2Contrib: number;
  ei: number;
  qpip: number;
  dues: number;
  seRevenue: number;
  /** Self-employment expenses. Meals are entered in full; 50% is applied here. */
  expEquip: number;
  expFees: number;
  expMeals: number;
  expPhone: number;
  expCCA: number;
  seOtherExpenses: number;
  homeOffice: number;
  vehicle: number;
  interest: number;
  eligDiv: number;
  nonEligDiv: number;
  capGains: number;
  capLosses: number;
  rrsp: number;
  fhsa: number;
  childcare: number;
  moving: number;
  studentLoan: number;
  medical: number;
  donations: number;
  tuition: number;
  /** Province-specific credit inputs, keyed by ProvinceParams.provCredits ids. */
  provCredits: Record<string, number>;
}

export const EMPTY_INPUTS: TaxInputs = {
  province: "QC",
  employment: 0,
  federalWithheld: 0,
  provincialWithheld: 0,
  pensionContrib: 0,
  pension2Contrib: 0,
  ei: 0,
  qpip: 0,
  dues: 0,
  seRevenue: 0,
  expEquip: 0,
  expFees: 0,
  expMeals: 0,
  expPhone: 0,
  expCCA: 0,
  seOtherExpenses: 0,
  homeOffice: 0,
  vehicle: 0,
  interest: 0,
  eligDiv: 0,
  nonEligDiv: 0,
  capGains: 0,
  capLosses: 0,
  rrsp: 0,
  fhsa: 0,
  childcare: 0,
  moving: 0,
  studentLoan: 0,
  medical: 0,
  donations: 0,
  tuition: 0,
  provCredits: {},
};

export interface TaxResult {
  province: ProvinceCode;
  year: TaxYear;
  /** Federal basic personal amount used, after any high-income reduction. */
  federalBPA: number;
  seNet: number;
  sePension: number;
  /** Self-employed CPP2/QPP2, deducted in full. */
  sePension2: number;
  sePensionDeduct: number;
  investmentIncome: number;
  totalIncome: number;
  totalDeductions: number;
  taxableIncome: number;
  federal: {
    grossTax: number;
    credits: number;
    abatement: number;
    tax: number;
    withheld: number;
    balance: number;
  };
  provincial: {
    grossTax: number;
    credits: number;
    refundableCredits: number;
    tax: number;
    withheld: number;
    balance: number;
  };
  totalTax: number;
  combinedBalance: number;
  /** Percent, e.g. 23.4 */
  effectiveRate: number;
}

const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function applyBrackets(amount: number, brackets: readonly Bracket[]): number {
  let tax = 0;
  let remaining = Math.max(0, amount);
  for (const [width, rate] of brackets) {
    const slice = Math.min(remaining, width);
    tax += slice * rate;
    remaining -= slice;
    if (remaining <= 0) break;
  }
  return tax;
}

/**
 * CPP/QPP for the self-employed, 2025, read Dec 14, 2026: contributions are on
 * earnings between the $3,500 basic exemption and the ceiling (Service Canada,
 * https://www.canada.ca/en/services/benefits/publicpensions/cpp/contributions.html);
 * self-employed CPP2 is 8% up to $81,200, maximum $792 (CRA, Nov 1, 2024,
 * https://www.canada.ca/en/revenue-agency/news/newsroom/tax-tips/tax-tips-2024/canada-revenue-agency-announces-maximum-pensionable-earnings-contributions-2025.html).
 */
export const PENSION_EXEMPTION = 3500;
export const PENSION2_UPPER = 81200;
export const SE_PENSION2_RATE = 0.08;

/** Self-employment earnings inside [low, high] once employment earnings have used their share. */
export function selfEmployedBand(employment: number, seNet: number, low: number, high: number): number {
  const band = (x: number) => Math.max(0, Math.min(x, high) - low);
  return Math.max(0, band(employment + seNet) - band(employment));
}

/**
 * Québec work premium, 2025, for a person living alone (no spouse, no
 * children): 11.6% of work income above $2,400, up to $1,185.52, reduced by
 * 10% of family income above $12,620. Refundable (line 456).
 * Sources, read Dec 14, 2026:
 * - Maximum $1,185.52, exclusion $2,400, reduction threshold $12,620:
 *   Québec Finance, Parameters of the Personal Income Tax System for 2025
 *   (November 2024), https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/finances/publications-adm/parametres/AUTEN_IncomeTax2025.pdf
 * - Refundable, and a person living alone stops qualifying at $23,857 of
 *   family income (2024), which fixes the 10% reduction rate
 *   ($12,334 + $1,152.34 / 10%): Revenu Québec, line 456,
 *   https://www.revenuquebec.ca/en/citizens/income-tax-return/completing-your-income-tax-return/how-to-complete-your-income-tax-return/line-by-line-help/451-to-480-refund-or-balance-due/line-456/
 * - The 11.6% rate follows from the same figures: the maximum is reached
 *   exactly at the reduction threshold, $1,185.52 / ($12,620 - $2,400), and
 *   $1,152.34 / ($12,334 - $2,400) for 2024.
 * Couples and families get different amounts; Anna assumes a person living
 * alone until the profile asks about household.
 */
export const QC_WORK_PREMIUM = { exclusion: 2400, rate: 0.116, max: 1185.52, threshold: 12620, reduction: 0.1 };

/**
 * By tax year. 2026 (Finances Québec, Parameters of the Personal Income Tax
 * System for 2026, Nov 2025): first $2,400 excluded, up to $1,207.33 for a
 * person living alone, reduced above $12,808 of family income; 11.6% is the
 * rate that reaches that maximum at that threshold, and the 10% reduction is
 * carried from 2025. 2027 (Finances Québec, Parameters of the Personal Income
 * Tax System for 2027, Table 3, read Dec 22, 2026, which also repeats the 2026
 * figures): first $2,400 still excluded, up to $1,244.91, reduced above
 * $13,132; ($13,132 - $2,400) x 11.6% = $1,244.91, so the rate is unchanged.
 * Until Dec 22, 2026 Anna carried the 2026 figures into 2027.
 * https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/finances/publications-adm/parametres/AUTEN_IncomeTax2027.pdf
 */
export const QC_WORK_PREMIUM_BY_YEAR: Record<TaxYear, typeof QC_WORK_PREMIUM> = {
  2025: QC_WORK_PREMIUM,
  2026: { exclusion: 2400, rate: 0.116, max: 1207.33, threshold: 12808, reduction: 0.1 },
  2027: { exclusion: 2400, rate: 0.116, max: 1244.91, threshold: 13132, reduction: 0.1 },
};

export function quebecWorkPremium(workIncome: number, familyIncome: number, year: TaxYear = DEFAULT_TAX_YEAR): number {
  const w = QC_WORK_PREMIUM_BY_YEAR[year];
  if (workIncome <= w.exclusion) return 0;
  const gross = Math.min((workIncome - w.exclusion) * w.rate, w.max);
  return Math.max(0, gross - Math.max(0, familyIncome - w.threshold) * w.reduction);
}

/**
 * Manitoba Renters Affordability Tax Credit, 2025: up to $575 (Manitoba
 * Finance, personal tax credits, read Dec 14, 2026,
 * https://www.gov.mb.ca/finance/personal/pcredits.html). Anna gives the full
 * amount to anyone who paid at least that much rent; a part year can get less.
 */
export const MB_RENTERS_CREDIT_MAX = 575;

/** By tax year: $575 for 2025, $625 for 2026 (same Manitoba page, re-read Dec 22, 2026, which announces no 2027 change). 2027 carries 2026. */
export const MB_RENTERS_BY_YEAR: Record<TaxYear, number> = { 2025: 575, 2026: 625, 2027: 625 };

/** Income where the last bracket starts. */
export function topThreshold(brackets: readonly Bracket[]): number {
  return brackets.slice(0, -1).reduce((sum, [width]) => sum + width, 0);
}

/**
 * Federal gifts above $200: 33% on the lesser of that excess and taxable
 * income above the top bracket threshold, 29% on the rest (Income Tax Act
 * s. 118.1(3), current to 2026-05-26,
 * https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.1.html).
 */
export const FEDERAL_TOP_DONATION_RATE = 0.33;

/** Credit on gifts above $200, with an optional higher rate for the part in the top bracket. */
export function donationsAbove200(
  donations: number,
  taxable: number,
  top: number,
  rate: number,
  topRate?: number,
): number {
  const excess = Math.max(0, donations - 200);
  const atTop = topRate ? Math.min(excess, Math.max(0, taxable - top)) : 0;
  return atTop * (topRate ?? 0) + (excess - atTop) * rate;
}

export function federalTax(taxable: number, year: TaxYear = DEFAULT_TAX_YEAR): number {
  return applyBrackets(taxable, FEDERAL_BY_YEAR[year].brackets);
}

/**
 * Provincial basic personal amount for a given net income. Manitoba's 2025
 * amount ($15,780) is reduced in a straight line to zero between net incomes
 * of $200,000 and $400,000 (CRA T4127, 2025, BPAMB). Others are flat.
 */
export function provincialBasicPersonalAmount(code: ProvinceCode, netIncome: number, year: TaxYear = DEFAULT_TAX_YEAR): number {
  const bpa = PROVINCES_BY_YEAR[year][code].provBPA;
  if (code !== "MB" || netIncome <= 200000) return bpa;
  if (netIncome >= 400000) return 0;
  return bpa * (1 - (netIncome - 200000) / 200000);
}

/** Provincial tax from the brackets alone, before any credit or surtax. */
export function provincialTax(taxable: number, code: ProvinceCode, year: TaxYear = DEFAULT_TAX_YEAR): number {
  return applyBrackets(taxable, PROVINCES_BY_YEAR[year][code].provBrackets);
}

/**
 * Ontario and PEI surtax, added to provincial tax that is already net of
 * non-refundable credits (ON428 and PE428 compute it after those credits).
 * PEI has had no surtax since 2024, so only Ontario applies for 2025.
 */
export function provincialSurtax(taxAfterCredits: number, code: ProvinceCode, year: TaxYear = DEFAULT_TAX_YEAR): number {
  const p = PROVINCES_BY_YEAR[year][code];
  const tax = Math.max(0, taxAfterCredits);
  if (p.hasSurtax && code === "ON") {
    // 20% of tax above the first threshold plus 36% above the second: 2025
    // $5,710 and $7,307 (T4127, 120th edition); 2026 $5,818 and $7,446
    // (T4127, 123rd edition), Ontario surtax V1.
    const [t1, t2] = FEDERAL_BY_YEAR[year].onSurtax;
    return (tax > t1 ? (tax - t1) * 0.2 : 0) + (tax > t2 ? (tax - t2) * 0.36 : 0);
  }
  if (p.hasSurtax && code === "PE") {
    return tax > 12500 ? (tax - 12500) * 0.1 : 0;
  }
  return 0;
}

export function seExpensesTotal(i: TaxInputs): number {
  return (
    nonNeg(i.expEquip) +
    nonNeg(i.expFees) +
    nonNeg(i.expMeals) * 0.5 +
    nonNeg(i.expPhone) +
    nonNeg(i.expCCA) +
    nonNeg(i.seOtherExpenses)
  );
}

/** Highest federal (after abatement) and provincial rates at a given income. */
export function marginalRates(totalIncome: number, code: ProvinceCode, year: TaxYear = DEFAULT_TAX_YEAR) {
  const p: ProvinceParams = PROVINCES_BY_YEAR[year][code];
  const fb = FEDERAL_BY_YEAR[year].brackets;
  let fedRate = fb[0][1];
  let cum = 0;
  for (const [s, r] of fb) {
    cum += s;
    fedRate = r;
    if (totalIncome < cum) break;
  }
  const federal = fedRate * (1 - p.abatement);
  let provincial = p.provBrackets[0][1];
  let cumP = 0;
  for (const [s, r] of p.provBrackets) {
    cumP += s;
    provincial = r;
    if (totalIncome < cumP) break;
  }
  return { federal, provincial, combined: federal + provincial };
}

export function calculateTax(raw: TaxInputs): TaxResult {
  const code = raw.province;
  const year: TaxYear = raw.year ?? DEFAULT_TAX_YEAR;
  const p = PROVINCES_BY_YEAR[year][code];
  const f = FEDERAL_BY_YEAR[year];
  const isQC = p.pensionPlan === "QPP";
  const v = (k: keyof Omit<TaxInputs, "province" | "provCredits" | "year">) => nonNeg(raw[k]);
  const cr = (id: string) => nonNeg(raw.provCredits?.[id] ?? 0);

  const employment = v("employment");
  const fedWithheld = v("federalWithheld");
  const provWithheld = v("provincialWithheld");
  const pension = v("pensionContrib");
  const pension2Deduct = Math.min(v("pension2Contrib"), f.pension2Max);
  const ei = v("ei");
  const qpip = isQC ? Math.min(v("qpip"), f.qpipMax) : 0;
  const seNet = Math.max(0, v("seRevenue") - seExpensesTotal(raw) - v("homeOffice") - v("vehicle"));
  const interest = v("interest");
  const medical = v("medical");
  const donations = v("donations");
  const tuition = v("tuition");
  const studentLoan = v("studentLoan");

  // Employee contributions: base share is a credit, enhanced share a deduction.
  const baseShare = pensionBaseShare(p.pensionRate);
  const pensionCapped = Math.min(pension, p.pensionMax);
  const pensionCredit = pensionCapped * baseShare;
  const pensionEnhancedDeduct = pensionCapped - pensionCredit;
  // Self-employed: the employer half is a deduction (line 22200); the employee
  // half splits like an employee's.
  // Only earnings between the $3,500 basic exemption and the ceiling count,
  // and employment earnings use them up first (Schedule 8).
  const sePension = Math.min(selfEmployedBand(employment, seNet, PENSION_EXEMPTION, p.pensionCeiling) * p.pensionSERate, p.pensionSEMax);
  // Self-employed CPP2/QPP2: 8% between the ceiling and $81,200, max $792,
  // deducted in full.
  const sePension2 = selfEmployedBand(employment, seNet, p.pensionCeiling, f.pension2Upper) * SE_PENSION2_RATE;
  const seEmployeeHalf = sePension / 2;
  const sePensionCredit = seEmployeeHalf * baseShare;
  const sePensionDeduct = sePension - sePensionCredit;

  const eligGross = v("eligDiv") * 1.38;
  const nonEligGross = v("nonEligDiv") * 1.15;
  const netCapGains = Math.max(0, v("capGains") - v("capLosses")) * 0.5;
  const investmentIncome = interest + eligGross + nonEligGross + netCapGains;

  const totalIncome = employment + seNet + investmentIncome;
  // Union and professional dues are a deduction federally (CRA line 21200,
  // https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-21200-annual-union-professional-like-dues.html).
  // Québec instead gives a 10% credit (Revenu Québec line 397, 2025,
  // https://www.revenuquebec.ca/en/citizens/income-tax-return/completing-your-income-tax-return/how-to-complete-your-income-tax-return/line-by-line-help/350-to-398-1-non-refundable-tax-credits/line-397/),
  // so dues are added back for Québec's own taxable income.
  const dues = v("dues");
  const totalDeductions =
    v("rrsp") + v("fhsa") + v("childcare") + v("moving") + sePensionDeduct + sePension2 + pensionEnhancedDeduct + pension2Deduct + dues;
  const taxableIncome = Math.max(0, totalIncome - totalDeductions);
  const provTaxableIncome = isQC ? Math.max(0, totalIncome - (totalDeductions - dues)) : taxableIncome;

  // Federal. The basic personal amount is a non-refundable credit at the
  // lowest rate, not a deduction from income.
  const federalBPA = federalBasicPersonalAmount(taxableIncome, year);
  const fedGross = federalTax(taxableIncome, year);
  const fedCredits =
    (federalBPA +
      Math.min(employment, f.canadaEmploymentAmount) +
      pensionCredit +
      sePensionCredit +
      Math.min(ei, p.eiMax) +
      qpip +
      Math.max(0, medical - Math.min(f.medicalThreshold, taxableIncome * 0.03)) +
      Math.min(donations, 200) +
      tuition +
      studentLoan) *
      f.lowestRate +
    donationsAbove200(donations, taxableIncome, topThreshold(f.brackets), 0.29, FEDERAL_TOP_DONATION_RATE) +
    eligGross * 0.150198 +
    nonEligGross * 0.090301;
  const fedAfterCredits = Math.max(0, fedGross - fedCredits);
  const abatement = fedAfterCredits * p.abatement;
  const fedTax = fedAfterCredits - abatement;
  const fedBalance = fedTax - fedWithheld;

  // Provincial. Same rule: the provincial basic personal amount is a credit
  // at the province's lowest rate (provCreditRate). Surtax comes after credits.
  const provGross = provincialTax(provTaxableIncome, code, year);
  const provCredits =
    provincialBasicPersonalAmount(code, provTaxableIncome, year) * p.provCreditRate +
    (isQC ? dues * 0.1 : 0) +
    pensionCredit * p.pensionProvCreditRate +
    sePensionCredit * p.pensionProvCreditRate +
    Math.min(ei, p.eiMax) * p.eiProvCreditRate +
    (isQC ? qpip * 0.14 : 0) +
    Math.max(0, medical - Math.min(p.provMedicalThreshold ?? Infinity, provTaxableIncome * 0.03)) * p.provMedicalRate +
    (Math.min(donations, 200) * p.provDonationRate1 +
      donationsAbove200(donations, provTaxableIncome, topThreshold(p.provBrackets), p.provDonationRate2, p.provDonationRateTop)) +
    tuition * p.provTuitionRate +
    studentLoan * p.provStudentLoanRate +
    (isQC ? eligGross * 0.1172 : eligGross * 0.0903) +
    (isQC ? nonEligGross * 0.0585 : nonEligGross * 0.0456);
  const provAfterCredits = Math.max(0, provGross - provCredits);
  const provTax = provAfterCredits + provincialSurtax(provAfterCredits, code, year);

  // Refundable credits claimed on the return itself. Benefits paid outside
  // the return (GST/HST credit, Ontario Trillium benefit, Québec solidarity
  // credit) are not part of the balance.
  let refundable = 0;
  if (isQC) {
    refundable = quebecWorkPremium(employment + seNet, provTaxableIncome, year);
  } else if (p.provCredits.includes("rent")) {
    refundable = Math.min(MB_RENTERS_BY_YEAR[year], cr("rent"));
  }

  const provBalance = provTax - refundable - provWithheld;
  const totalTax = fedTax + provTax;

  return {
    province: code,
    year,
    federalBPA,
    seNet,
    sePension,
    sePension2,
    sePensionDeduct,
    investmentIncome,
    totalIncome,
    totalDeductions,
    taxableIncome,
    federal: {
      grossTax: fedGross,
      credits: fedCredits,
      abatement,
      tax: fedTax,
      withheld: fedWithheld,
      balance: fedBalance,
    },
    provincial: {
      grossTax: provGross,
      credits: provCredits,
      refundableCredits: refundable,
      tax: provTax,
      withheld: provWithheld,
      balance: provBalance,
    },
    totalTax,
    combinedBalance: fedBalance + provBalance,
    effectiveRate: totalIncome > 0 ? (totalTax / totalIncome) * 100 : 0,
  };
}
