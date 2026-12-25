/**
 * Benefits and credits check (backlog 8b, Dimitri, Dec 14, 2026: "Add both").
 * From the shared profile, list government benefits and credits a person
 * may qualify for, each with its official page and the date Anna checked it.
 * It's worded as "you may qualify", never as advice or a promise. The
 * profile's household (partner, partner's income, children by age) sets
 * family income and the family amounts; where Anna doesn't have a family
 * figure yet, it shows no amount and points to the official page.
 *
 * Figures, read Dec 14, 2026 and re-read Dec 22, 2026 (no change):
 * - Canada Groceries and Essentials Benefit (formerly the GST/HST credit),
 *   July 2026 to June 2027 (2025 base year), single with no children: up to
 *   $679, the full amount from $25,000 to $45,000 of adjusted family net
 *   income, $0 at $65,000 (CRA payments chart, modified 2026-06-08; CRA now
 *   serves it at the CGEB address in CGEB.source).
 * - Canada workers benefit, 2026 (claimed on the 2026 return, filed in spring
 *   2027), single: up to $1,665, reduced above $27,392 of adjusted net income,
 *   nothing above $38,492; family up to $2,869, reduced above $31,251 (CRA
 *   indexation page, modified 2026-12-14, read Dec 25, 2026); amounts differ in
 *   Québec, Alberta and Nunavut (CRA, modified 2026-04-08). Needs work income.
 *   On Dec 22, 2026 that page's tables didn't come through the reader, so the
 *   2025 maximums and thresholds were confirmed on the CRA indexation page
 *   (modified 2026-12-14), and the end points follow at the 15% rate.
 * - Québec solidarity tax credit, July 2026 to June 2027, person living alone:
 *   QST component $363 + $172, housing component $746, reduced above $43,195
 *   of family income (Québec Finance, Parameters of the Personal Income Tax
 *   System for 2026, November 2025; the same figures for July 2026 to June
 *   2027 appear in the 2027 parameters, Table 4, read Dec 22, 2026). The
 *   reduction rate isn't on that page, so Anna says "reduced" above the
 *   threshold and gives no end point.
 * - Québec work premium and the Manitoba renters credit come from the tax
 *   engine, which carries their sources.
 * - Ontario energy and property tax credit, July 2026 to June 2027 (2025 base
 *   year), under 64 (CRA 2026 OEPTC calculation sheets,
 *   modified 2026-07-30): occupancy cost is 20% of rent plus property tax;
 *   energy component is the lesser of that and $290; property tax component
 *   is the lesser of the occupancy cost and $73 plus 10% of it (capped at
 *   $944); the total drops by 2% of adjusted family net income above
 *   $29,047 for a single person, or above $36,309 for a couple or a single
 *   parent with sole care of a child. Maximum for non-seniors $1,307 (CRA OEPTC questions and answers,
 *   modified 2026-11-10). Single sheet and questions and answers re-read Dec 22, 2026.
 * - Ontario sales tax credit, same period: $378 per adult, reduced by 4% of
 *   adjusted family net income above $29,047 for a single person (CRA
 *   Province of Ontario page, modified 2026-07-30, re-read Dec 22, 2026).
 * - Canada child benefit, July 2026 to June 2027 (2025 base year): $8,157 a
 *   year per child under 6 and $6,883 per child 6 to 17; reduced above
 *   $38,237 of adjusted family net income by 7%, 13.5%, 19% or 23% (1, 2, 3,
 *   4+ children), and above $82,847 by $3,123, $6,022, $8,476 or $10,260 plus
 *   3.2%, 5.7%, 8% or 9.5% of the rest (CRA "How much you can get",
 *   modified 2026-10-22). The CRA indexation page (modified 2026-12-14) lists
 *   the July 2027 figures ($8,369 and $7,062, from $39,231 and $85,001); Anna
 *   switches to them when the July 2027 benefit year starts.
 * - Canada Groceries and Essentials Benefit for families (same CRA chart):
 *   couple with no children $890; with children $1,124, $1,358, $1,592,
 *   $1,826 (1 to 4+ children), the same for single parents; the most is paid
 *   up to $46,432 of family income, and the chart first shows $0 by $65,000
 *   (couple, no children) and $70,000, $75,000, $80,000, $85,000 (1 to 4+
 *   children).
 * - Canada workers benefit for families, 2025: up to $2,813, reduced above
 *   $30,639 of adjusted family net income, nothing above $49,393 (same CRA
 *   page as for singles).
 */
import { MB_RENTERS_CREDIT_MAX } from "../tax/engine";
import type { ProvinceCode } from "../tax/provinces";
import { EMPTY_HOUSEHOLD, type Household } from "../profile/schema";

/** The oldest read date among the figures below: everything first read Dec 14 was re-read Dec 22, 2026; the law sections were read Dec 19. */
export const BENEFITS_CHECKED_ON = "2026-12-25";

export type BenefitId = "ccb" | "cgeb" | "cwb" | "qcSolidarity" | "qcWorkPremium" | "mbRenters" | "onEnergyProperty" | "onSales" | "onNorthern" | "abFamily" | "bcFamily" | "skLowIncome" | "nsChild" | "nsAffordable" | "nbChild" | "nbHst" | "nlChild" | "nlIncome" | "peChild" | "peEssentials" | "cdcp";
/** likely: income is in the range that gets the most. reduced: some, less than the most. no: income is past the cut-off. check: may qualify, and the official page has the family's amount. */
export type BenefitStatus = "likely" | "reduced" | "no" | "check";

export interface BenefitResult {
  id: BenefitId;
  status: BenefitStatus;
  /** The most this benefit pays someone in the person's situation; null when Anna doesn't have the family figure yet. */
  upTo: number | null;
  /** A worked-out amount when Anna has the full formula; otherwise null. */
  estimate: number | null;
  sourceUrl: string;
}

export interface BenefitsInputs {
  province: ProvinceCode;
  /** Net income estimate (Anna uses the salary until the profile has more). */
  income: number;
  /** Work income; with only a salary, the same as income. */
  workIncome: number;
  /** Rent paid for the home in 2025, if known (Ontario credit). */
  rentPaid?: number;
  /** Property tax paid for the home in 2025, if known (Ontario credit). */
  propertyTax?: number;
  /** Partner and children; leave out for one adult with no children. */
  household?: Household;
  /** 64 or older on December 31, 2025 (either partner, for a couple): Ontario's energy and property credit is larger. */
  senior?: boolean;
  /** Lived in Northern Ontario on December 31, 2025 (Northern Ontario energy credit). */
  northernOntario?: boolean;
  /** Has access to private dental coverage of any kind (Canadian Dental Care Plan). */
  dentalCoverage?: boolean;
}

export const CGEB = {
  max: 679,
  fullUpTo: 45000,
  endsAt: 65000,
  source: "https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-groceries-essentials-benefit/how-much/payments-chart.html",
};
/**
 * GST/HST credit, July 2026 to June 2027 (2025 base year): CRA payment
 * amounts page (modified 2026-06-08) and Income Tax Act s. 122.5(3), read
 * Dec 19, 2026 (https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-122.5.html).
 * $445 for the person, $445 for a spouse or the first child of a single
 * parent, $234 for each other child; a single person (or single parent) also
 * gets up to $234, which for someone with no children phases in at 2% of
 * income above $11,564. The total drops by 5% of adjusted family net income
 * above $46,432.
 */
export const CGEB_LAW = {
  individual: 445,
  spouseOrFirstChild: 445,
  child: 234,
  singleSupplement: 234,
  supplementFrom: 11564,
  supplementRate: 0.02,
  reducedAbove: 46432,
  reductionRate: 0.05,
  lawSource: "https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-122.5.html",
};

/** Yearly GST/HST credit from adjusted family net income (Income Tax Act s. 122.5(3)). */
export function gstCredit(familyIncome: number, partner: boolean, kids: number): number {
  const k = Math.max(0, Math.floor(kids));
  const c = CGEB_LAW;
  let max = c.individual;
  if (partner) max += c.spouseOrFirstChild + c.child * k;
  else if (k > 0) max += c.spouseOrFirstChild + c.child * (k - 1) + c.singleSupplement;
  else max += Math.min(c.singleSupplement, c.supplementRate * Math.max(0, nonNeg(familyIncome) - c.supplementFrom));
  return round2(Math.max(0, max - c.reductionRate * Math.max(0, nonNeg(familyIncome) - c.reducedAbove)));
}

/**
 * Canada workers benefit, basic amount (Income Tax Act s. 122.7(2), read Dec
 * 19, 2026, https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-122.7.html):
 * 27% of working income above $3,000, up to the maximum, less 15% of adjusted
 * net income above the threshold. The maximums and thresholds are the CRA's
 * (same as CWB and CWB_FAMILY, 2026: $1,665 / $27,392 single, $2,869 / $31,251 family).
 * Not for Québec or Alberta, which set their own amounts.
 */
export const CWB_RATES = { phaseIn: 0.27, phaseInFrom: 3000, reduction: 0.15, lawSource: "https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-122.7.html" };

/** Yearly Canada workers benefit, basic amount, without the disability supplement. */
export function canadaWorkersBenefit(workIncome: number, netIncome: number, family: boolean): number {
  const f = family ? CWB_FAMILY : CWB;
  const earned = Math.min(f.max, CWB_RATES.phaseIn * Math.max(0, nonNeg(workIncome) - CWB_RATES.phaseInFrom));
  return round2(Math.max(0, earned - CWB_RATES.reduction * Math.max(0, nonNeg(netIncome) - f.reducedAbove)));
}

export const CWB = {
  max: 1665,
  reducedAbove: 27392,
  endsAt: 38492,
  source: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45300-canada-workers-benefit-cwb/how-much-you-can-get.html",
};
export const QC_SOLIDARITY = {
  max: 363 + 172 + 746,
  reducedAbove: 43195,
  source: "https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/finances/publications-adm/parametres/AUTEN_IncomeTax2026.pdf",
};

/**
 * Québec solidarity tax credit, July 2026 to June 2027, for families
 * (Ministère des Finances, Parameters of the Personal Income Tax System for
 * 2026, November 2025): QST part $363 per adult (no living-alone amount);
 * housing part $906 for a couple or $746 for a single parent, plus $158 per
 * child. The reduction starts above $43,195 of family income for everyone.
 */
export function quebecSolidarityFamilyMax(partner: boolean, kids: number): number {
  const k = Math.max(0, Math.floor(kids));
  return partner ? 363 * 2 + 906 + 158 * k : 363 + 746 + 158 * k;
}

/**
 * Québec work premium for 2026 by household (same Finances document, and
 * Revenu Québec's work premium amounts page): the first $2,400 (one adult) or
 * $3,600 (two adults) of work income is excluded, and the premium is
 * reduced by 10% of family income above $12,808 (one adult) or $19,828
 * (couple). Rates follow from the published maximums: 11.6% without
 * children, 30% for a single parent, 25% for a couple with children
 * (for example ($12,808 - $2,400) x 30% = $3,122.40). The 10% reduction
 * matches the 2025 maximum family incomes on Revenu Québec's line 456 page.
 * Re-read Dec 22, 2026: the 2027 parameters (Table 3) repeat these 2026
 * maximums and thresholds.
 */
export const QC_WORK_PREMIUM_2026 = {
  single: { exclusion: 2400, rate: 0.116, max: 1207.33, threshold: 12808 },
  couple: { exclusion: 3600, rate: 0.116, max: 1882.45, threshold: 19828 },
  singleParent: { exclusion: 2400, rate: 0.3, max: 3122.4, threshold: 12808 },
  coupleWithChildren: { exclusion: 3600, rate: 0.25, max: 4057, threshold: 19828 },
  reduction: 0.1,
};

/** Yearly Québec work premium for 2026. A couple's work income and family income are both partners' together. */
export function quebecWorkPremium2026(workIncome: number, familyIncome: number, partner: boolean, kids: number): number {
  const p = partner
    ? kids > 0 ? QC_WORK_PREMIUM_2026.coupleWithChildren : QC_WORK_PREMIUM_2026.couple
    : kids > 0 ? QC_WORK_PREMIUM_2026.singleParent : QC_WORK_PREMIUM_2026.single;
  const work = nonNeg(workIncome);
  if (work <= p.exclusion) return 0;
  const gross = Math.min((work - p.exclusion) * p.rate, p.max);
  return round2(Math.max(0, gross - Math.max(0, nonNeg(familyIncome) - p.threshold) * QC_WORK_PREMIUM_2026.reduction));
}
const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const round2 = (n: number) => Math.round(n * 100) / 100;

export const CCB = {
  under6: 8157,
  age6to17: 6883,
  firstThreshold: 38237,
  secondThreshold: 82847,
  /** Index by number of children, 1 to 4+ (index 0 unused). */
  firstRates: [0, 0.07, 0.135, 0.19, 0.23],
  secondBase: [0, 3123, 6022, 8476, 10260],
  secondRates: [0, 0.032, 0.057, 0.08, 0.095],
  source: "https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit/how-much.html",
};

/** Yearly Canada child benefit, July 2026 to June 2027, before any disability benefit. */
export function canadaChildBenefit(familyIncome: number, under6: number, age6to17: number): number {
  const kids = Math.max(0, Math.floor(under6)) + Math.max(0, Math.floor(age6to17));
  if (kids === 0) return 0;
  const max = CCB.under6 * Math.max(0, Math.floor(under6)) + CCB.age6to17 * Math.max(0, Math.floor(age6to17));
  const i = Math.min(kids, 4);
  const income = nonNeg(familyIncome);
  let reduction = 0;
  if (income > CCB.secondThreshold) reduction = CCB.secondBase[i] + CCB.secondRates[i] * (income - CCB.secondThreshold);
  else if (income > CCB.firstThreshold) reduction = CCB.firstRates[i] * (income - CCB.firstThreshold);
  return round2(Math.max(0, max - reduction));
}

/** Family amounts from the CRA chart, by number of children (0 to 4+). */
export const CGEB_FAMILY = {
  coupleMax: 890,
  withChildrenMax: [0, 1124, 1358, 1592, 1826],
  fullUpTo: 46432,
  coupleEndsAt: 65000,
  withChildrenEndsAt: [0, 70000, 75000, 80000, 85000],
};
export const CWB_FAMILY = { max: 2869, reducedAbove: 31251, endsAt: 50378 };

export const OEPTC = {
  energyMax: 290,
  propertyBase: 73,
  propertyRate: 0.1,
  propertyCap: 944,
  rentShare: 0.2,
  reducedAbove: 29047,
  reductionRate: 0.02,
  max: 1307,
  /** Couples and single parents with sole care: reduced above this adjusted family net income instead (CRA 2026 sheets for couples and for sole care, modified 2026-07-30). */
  familyReducedAbove: 36309,
  familySource:
    "https://www.canada.ca/en/revenue-agency/services/child-family-benefits/provincial-territorial-programs/ontario-energy-property-tax-credit-oeptc-calculation-sheets/2026-ontario-energy-property-tax-credit-calculation-sheets/2026-ontario-energy-property-tax-credit-calculation-sheet-married-common-laws-no-children.html",
  source:
    "https://www.canada.ca/en/revenue-agency/services/child-family-benefits/provincial-territorial-programs/ontario-energy-property-tax-credit-oeptc-calculation-sheets/2026-ontario-energy-property-tax-credit-calculation-sheets/2026-ontario-energy-property-tax-credit-calculation-sheet-single-individuals-no-children.html",
};
/**
 * OEPTC for seniors (64 or older on December 31, 2025), CRA 2026 sheets for
 * single seniors and for married or common-law seniors, modified 2026-07-30:
 * same energy component, property tax component $617 plus 10% of occupancy
 * cost capped at $581, reduced by 2% above $36,309 (single) or $43,571
 * (couple, or a single senior with sole care of a child).
 */
export const OEPTC_SENIOR = {
  propertyBase: 617,
  propertyCap: 581,
  reducedAbove: 36309,
  familyReducedAbove: 43571,
  max: 290 + 617 + 581,
  source:
    "https://www.canada.ca/en/revenue-agency/services/child-family-benefits/provincial-territorial-programs/ontario-energy-property-tax-credit-oeptc-calculation-sheets/2026-ontario-energy-property-tax-credit-calculation-sheets/2026-ontario-energy-property-tax-credit-calculation-sheet-single-senior-no-children.html",
  familySource:
    "https://www.canada.ca/en/revenue-agency/services/child-family-benefits/provincial-territorial-programs/ontario-energy-property-tax-credit-oeptc-calculation-sheets/2026-ontario-energy-property-tax-credit-calculation-sheets/2026-ontario-energy-property-tax-credit-married-common-law-seniors-no-children.html",
};
/**
 * Northern Ontario energy credit, July 2026 to June 2027 (2025 base year),
 * CRA 2026 NOEC calculation sheets (single, modified 2026-07-30, re-read
 * Dec 22, 2026; couples,
 * modified 2026-07-30; single parents with sole care, modified 2026-07-29):
 * $189 for a single person, reduced by 1% of adjusted family net income above
 * $50,833; $290 for a couple or single parent, reduced by 1% above $65,356.
 */
export const NOEC = {
  single: { max: 189, reducedAbove: 50833 },
  family: { max: 290, reducedAbove: 65356 },
  reductionRate: 0.01,
  source: "https://www.canada.ca/en/revenue-agency/services/child-family-benefits/provincial-territorial-programs/2026-northern-ontario-energy-credit-noec-calculation-sheets.html",
};

/** Yearly Northern Ontario energy credit. */
export function northernOntarioEnergyCredit(income: number, family: boolean): number {
  const p = family ? NOEC.family : NOEC.single;
  return round2(Math.max(0, p.max - NOEC.reductionRate * Math.max(0, nonNeg(income) - p.reducedAbove)));
}

export const OSTC = {
  max: 378,
  reducedAbove: 29047,
  /** Single parents and couples: reduced above this adjusted family net income instead (same CRA page). */
  familyReducedAbove: 36309,
  reductionRate: 0.04,
  source: "https://www.canada.ca/en/revenue-agency/services/child-family-benefits/provincial-territorial-programs/province-ontario.html",
};


/** OEPTC before the income reduction, from 2025 rent and property tax (CRA 2026 sheet, steps 1 to 3). */
export function ontarioEnergyPropertyBase(rentPaid: number, propertyTax: number, senior = false): number {
  const occupancy = OEPTC.rentShare * nonNeg(rentPaid) + nonNeg(propertyTax);
  const energy = Math.min(occupancy, OEPTC.energyMax);
  const base = senior ? OEPTC_SENIOR.propertyBase : OEPTC.propertyBase;
  const cap = senior ? OEPTC_SENIOR.propertyCap : OEPTC.propertyCap;
  const property = Math.min(occupancy, base + Math.min(OEPTC.propertyRate * occupancy, cap));
  return occupancy > 0 ? energy + property : 0;
}

/**
 * Yearly OEPTC for someone under 64 (CRA 2026 sheets, step 4). Pass
 * family = true for a couple or a single parent with sole care of a child:
 * the reduction then starts at $36,309 of adjusted family net income instead
 * of $29,047. A single parent who shares care of all children gets a mix of
 * the two on the CRA sheet; Anna uses the sole-care sheet and says so.
 */
export function ontarioEnergyPropertyCredit(rentPaid: number, propertyTax: number, income: number, family = false, senior = false): number {
  const base = ontarioEnergyPropertyBase(rentPaid, propertyTax, senior);
  const from = oeptcThreshold(family, senior);
  return round2(Math.max(0, base - OEPTC.reductionRate * Math.max(0, nonNeg(income) - from)));
}

/** Where the 2% OEPTC reduction starts, by household and age (CRA 2026 sheets). */
export function oeptcThreshold(family: boolean, senior: boolean): number {
  if (senior) return family ? OEPTC_SENIOR.familyReducedAbove : OEPTC_SENIOR.reducedAbove;
  return family ? OEPTC.familyReducedAbove : OEPTC.reducedAbove;
}

/** Yearly Ontario sales tax credit for a single person with no children. */
export function ontarioSalesTaxCredit(income: number): number {
  return round2(Math.max(0, OSTC.max - OSTC.reductionRate * Math.max(0, nonNeg(income) - OSTC.reducedAbove)));
}

/**
 * Yearly Ontario sales tax credit for a couple or single parent: $378 for
 * each adult and each child, reduced by 4% of adjusted family net income
 * above $36,309 (CRA Province of Ontario page, modified 2026-07-30).
 */
export function ontarioSalesTaxCreditFamily(familyIncome: number, adults: number, kids: number): number {
  const max = OSTC.max * (Math.max(1, Math.floor(adults)) + Math.max(0, Math.floor(kids)));
  return round2(Math.max(0, max - OSTC.reductionRate * Math.max(0, nonNeg(familyIncome) - OSTC.familyReducedAbove)));
}

const QC_WORK_PREMIUM_SOURCE =
  "https://www.revenuquebec.ca/en/citizens/income-tax-return/completing-your-income-tax-return/how-to-complete-your-income-tax-return/line-by-line-help/451-to-480-refund-or-balance-due/line-456/";
const MB_RENTERS_SOURCE = "https://www.gov.mb.ca/finance/personal/pcredits.html";


/**
 * Alberta child and family benefit, July 2026 to June 2027 (2025 base year).
 * CRA Province of Alberta page (modified 2026-05-11) and alberta.ca, read
 * Dec 20, 2026. Base component $1,529 for the first child and $764 for each
 * of the second to fourth; working component $782, $712, $426, $141 for the
 * first to fourth child, phasing in at 15% of family work income above
 * $2,760. The base part is reduced above $28,116 of adjusted family net
 * income and the working part above $47,115. Neither page gives the
 * reduction rates, so Anna gives the most it pays and no estimate.
 */
export const ACFB = {
  base: [1529, 764, 764, 764],
  working: [782, 712, 426, 141],
  workFrom: 2760,
  workRate: 0.15,
  baseReducedAbove: 28116,
  workingReducedAbove: 47115,
  source: "https://www.canada.ca/en/revenue-agency/services/child-family-benefits/provincial-territorial-programs/province-alberta.html",
};

function sumFirst(list: number[], n: number): number {
  return list.slice(0, Math.min(n, list.length)).reduce((a, b) => a + b, 0);
}

/** The most the Alberta benefit pays a family: the base part plus the working part as far as work income has phased it in. */
export function albertaFamilyMax(kids: number, familyWork: number): number {
  const n = Math.max(0, Math.floor(kids));
  if (n === 0) return 0;
  const workingMax = sumFirst(ACFB.working, n);
  const phasedIn = Math.min(workingMax, ACFB.workRate * Math.max(0, nonNeg(familyWork) - ACFB.workFrom));
  return round2(sumFirst(ACFB.base, n) + phasedIn);
}

/**
 * B.C. family benefit, July 2026 to June 2027 (2025 base year): gov.bc.ca
 * (updated 2026-06-17), read Dec 20, 2026. Up to $1,750, $1,100 and $900 for
 * the first, second and each other child, plus up to $500 for a single
 * parent; reduced by 4% of adjusted family net income above $30,176 but not
 * below $775, $750 and $725 per child up to $96,562; above that, those
 * amounts are reduced by 4% of the income over $96,562 (B.C. Income Tax Act
 * s. 13.092).
 */
export const BCFB = {
  max: [1750, 1100, 900],
  floor: [775, 750, 725],
  singleParent: 500,
  rate: 0.04,
  from: 30176,
  floorUntil: 96562,
  source: "https://www2.gov.bc.ca/gov/content/family-social-supports/affordability/family-benefit",
};

function perChild(list: number[], n: number): number {
  let t = 0;
  for (let i = 0; i < n; i++) t += list[Math.min(i, list.length - 1)];
  return t;
}

/** Yearly B.C. family benefit from adjusted family net income. */
export function bcFamilyBenefit(familyIncome: number, kids: number, singleParent: boolean): number {
  const n = Math.max(0, Math.floor(kids));
  if (n === 0) return 0;
  const income = nonNeg(familyIncome);
  const max = perChild(BCFB.max, n) + (singleParent ? BCFB.singleParent : 0);
  const floor = perChild(BCFB.floor, n);
  if (income <= BCFB.floorUntil) {
    return round2(Math.max(floor, max - BCFB.rate * Math.max(0, income - BCFB.from)));
  }
  return round2(Math.max(0, floor - BCFB.rate * (income - BCFB.floorUntil)));
}

/**
 * Canadian Dental Care Plan: Canada.ca "Do you qualify" (modified 2026-12-17),
 * read Dec 21, 2026. All four must hold: no access to private dental
 * coverage (work, pension, a family member's plan, one bought, or a health
 * spending account that covers dental), both partners filed a return,
 * adjusted family net income under $90,000, and both are Canadian residents
 * for tax purposes. It pays part of the cost of care rather than a fixed sum,
 * so Anna shows no amount.
 */
export const CDCP = {
  incomeUnder: 90000,
  source: "https://www.canada.ca/en/services/benefits/dental/dental-care-plan/qualify.html",
};

const CRA_PROVINCE = "https://www.canada.ca/en/revenue-agency/services/child-family-benefits/provincial-territorial-programs/province-";

/**
 * Saskatchewan, Nova Scotia, New Brunswick, Newfoundland and Labrador and
 * Prince Edward Island, July 2026 to June 2027 (2025 base year), from the
 * CRA's page for each province, read Dec 20, 2026 (modified 2026-11-30,
 * 2026-07-30, 2026-06-12, 2026-06-08 and 2026-10-15). Where a page gives
 * the full rule, Anna works the amount out; where it gives only the most
 * and where the reduction starts, Anna gives the most and no estimate.
 */
export const SLITC = { person: 460, spouse: 460, child: 181, maxChildren: 2, familyMax: 1282, reducedAbove: 39345, partUpTo: 81668, source: `${CRA_PROVINCE}saskatchewan.html` };
export const NSCB = { perChild: 1524.96, fullUpTo: 26000, partUpTo: 34000, source: `${CRA_PROVINCE}nova-scotia.html` };
export const NSALTC = { base: 255, child: 60, rate: 0.05, reducedAbove: 30000, source: `${CRA_PROVINCE}nova-scotia.html` };
export const NBCTB = { perChild: 250, reducedAbove: 20000, source: `${CRA_PROVINCE}new-brunswick.html` };
export const NBHSTC = { person: 300, spouse: 300, child: 100, firstChildSingle: 300, rate: 0.02, reducedAbove: 35000, source: `${CRA_PROVINCE}new-brunswick.html` };
export const NLCB = { perMonth: [157.33, 166.83, 179.16, 192.5], reducedAbove: 20397, source: `${CRA_PROVINCE}newfoundland-labrador.html` };
export const NLIS = { single: 520, couple: 589, child: 231, source: `${CRA_PROVINCE}newfoundland-labrador.html` };
export const PEICB = { lowPerMonth: 34.16, midPerMonth: 24.16, lowUnder: 45000, upTo: 80000, source: `${CRA_PROVINCE}prince-edward-island.html` };
export const PEIEB = { min: 175, single: { max: 310, fullUpTo: 95000, minFrom: 108500 }, family: { max: 365, fullUpTo: 95000, minFrom: 114000 }, source: `${CRA_PROVINCE}prince-edward-island.html` };

/** Nova Scotia affordable living tax credit: $255 plus $60 a child, less 5% of family income above $30,000. */
export function novaScotiaAffordable(familyIncome: number, kids: number): number {
  const max = NSALTC.base + NSALTC.child * Math.max(0, Math.floor(kids));
  return round2(Math.max(0, max - NSALTC.rate * Math.max(0, nonNeg(familyIncome) - NSALTC.reducedAbove)));
}

/** New Brunswick HST credit: $300 each adult, $100 a child ($300 for a single parent's first), less 2% above $35,000. */
export function newBrunswickHst(familyIncome: number, partner: boolean, kids: number): number {
  const n = Math.max(0, Math.floor(kids));
  const children = n === 0 ? 0 : !partner ? NBHSTC.firstChildSingle + NBHSTC.child * (n - 1) : NBHSTC.child * n;
  const max = NBHSTC.person + (partner ? NBHSTC.spouse : 0) + children;
  return round2(Math.max(0, max - NBHSTC.rate * Math.max(0, nonNeg(familyIncome) - NBHSTC.reducedAbove)));
}

/** Prince Edward Island child benefit: $34.16 a month a child under $45,000, $24.16 up to $80,000, then nothing. */
export function peiChild(familyIncome: number, kids: number): number {
  const n = Math.max(0, Math.floor(kids));
  const income = nonNeg(familyIncome);
  const monthly = income < PEICB.lowUnder ? PEICB.lowPerMonth : income <= PEICB.upTo ? PEICB.midPerMonth : 0;
  return round2(monthly * 12 * n);
}

/** Prince Edward Island essentials benefit: the most up to $95,000, then down in a straight line to $175, which everyone who qualifies gets. */
export function peiEssentials(familyIncome: number, family: boolean): number {
  const p = family ? PEIEB.family : PEIEB.single;
  const income = nonNeg(familyIncome);
  if (income <= p.fullUpTo) return p.max;
  if (income >= p.minFrom) return PEIEB.min;
  return round2(p.max - ((p.max - PEIEB.min) * (income - p.fullUpTo)) / (p.minFrom - p.fullUpTo));
}

export function checkBenefits(raw: BenefitsInputs): BenefitResult[] {
  const h = raw.household ?? EMPTY_HOUSEHOLD;
  const under6 = Math.max(0, Math.floor(h.childrenUnder6));
  const older = Math.max(0, Math.floor(h.children6to17));
  const kids = under6 + older;
  const family = h.partner || kids > 0;
  const own = nonNeg(raw.income);
  // Family benefits use adjusted family net income: both partners' incomes.
  const income = own + (h.partner ? nonNeg(h.partnerIncome) : 0);
  const work = nonNeg(raw.workIncome);
  const out: BenefitResult[] = [];

  if (kids > 0) {
    const ccb = canadaChildBenefit(income, under6, older);
    const max = CCB.under6 * under6 + CCB.age6to17 * older;
    out.push({
      id: "ccb",
      status: ccb <= 0 ? "no" : ccb >= max ? "likely" : "reduced",
      upTo: max,
      estimate: ccb,
      sourceUrl: CCB.source,
    });
  }

  {
    const gst = gstCredit(income, h.partner, kids);
    const max = gstCredit(0, h.partner, kids) + (family ? 0 : CGEB_LAW.singleSupplement);
    out.push({ id: "cgeb", status: gst <= 0 ? "no" : gst >= max ? "likely" : "reduced", upTo: max, estimate: gst, sourceUrl: CGEB.source });
  }

  if (raw.province !== "QC" && raw.province !== "AB") {
    const f = family ? CWB_FAMILY : CWB;
    const familyWork = work + (h.partner ? nonNeg(h.partnerIncome) : 0);
    const cwb = canadaWorkersBenefit(familyWork, income, family);
    out.push({
      id: "cwb",
      status: work <= 0 || cwb <= 0 ? "no" : cwb >= f.max ? "likely" : "reduced",
      upTo: f.max,
      estimate: cwb,
      sourceUrl: CWB.source,
    });
  }

  if (raw.province === "QC") {
    // The solidarity credit's reduction rate isn't in the Finances document,
    // so Anna gives the most it pays and whether income is past where the
    // reduction starts. The work premium is worked out in full for 2026.
    out.push({
      id: "qcSolidarity",
      status: income <= QC_SOLIDARITY.reducedAbove ? "likely" : "reduced",
      upTo: family ? quebecSolidarityFamilyMax(h.partner, kids) : QC_SOLIDARITY.max,
      estimate: null,
      sourceUrl: QC_SOLIDARITY.source,
    });
    const familyWork = work + (h.partner ? nonNeg(h.partnerIncome) : 0);
    const wp = quebecWorkPremium2026(familyWork, income, h.partner, kids);
    const wpMax = h.partner
      ? kids > 0 ? QC_WORK_PREMIUM_2026.coupleWithChildren.max : QC_WORK_PREMIUM_2026.couple.max
      : kids > 0 ? QC_WORK_PREMIUM_2026.singleParent.max : QC_WORK_PREMIUM_2026.single.max;
    out.push({
      id: "qcWorkPremium",
      status: wp <= 0 ? "no" : wp >= wpMax ? "likely" : "reduced",
      upTo: wpMax,
      estimate: wp,
      sourceUrl: QC_WORK_PREMIUM_SOURCE,
    });
  }

  if (raw.province === "ON") {
    const rent = nonNeg(raw.rentPaid ?? 0);
    const tax = nonNeg(raw.propertyTax ?? 0);
    const senior = raw.senior === true;
    const from = oeptcThreshold(family, senior);
    const oeptcMax = senior ? OEPTC_SENIOR.max : OEPTC.max;
    const oeptcSource = senior ? (family ? OEPTC_SENIOR.familySource : OEPTC_SENIOR.source) : family ? OEPTC.familySource : OEPTC.source;
    const reducedOver = income > from;
    if (rent > 0 || tax > 0) {
      const est = ontarioEnergyPropertyCredit(rent, tax, income, family, senior);
      out.push({
        id: "onEnergyProperty",
        status: est <= 0 ? "no" : reducedOver ? "reduced" : "likely",
        upTo: Math.min(oeptcMax, ontarioEnergyPropertyBase(rent, tax, senior)),
        estimate: est,
        sourceUrl: oeptcSource,
      });
    } else {
      // Without the home cost, only the income side is known: the most
      // anyone can get runs out at the threshold + the maximum / 2%.
      const endsAt = from + oeptcMax / OEPTC.reductionRate;
      out.push({
        id: "onEnergyProperty",
        status: income >= endsAt ? "no" : reducedOver ? "reduced" : "likely",
        upTo: oeptcMax,
        estimate: null,
        sourceUrl: oeptcSource,
      });
    }
    if (family) {
      const adults = h.partner ? 2 : 1;
      const salesMax = OSTC.max * (adults + kids);
      const sales = ontarioSalesTaxCreditFamily(income, adults, kids);
      out.push({
        id: "onSales",
        status: sales <= 0 ? "no" : sales >= salesMax ? "likely" : "reduced",
        upTo: salesMax,
        estimate: sales,
        sourceUrl: OSTC.source,
      });
    } else {
      const sales = ontarioSalesTaxCredit(income);
      out.push({
        id: "onSales",
        status: sales <= 0 ? "no" : sales >= OSTC.max ? "likely" : "reduced",
        upTo: OSTC.max,
        estimate: sales,
        sourceUrl: OSTC.source,
      });
    }
  }

  if (raw.province === "ON" && raw.northernOntario === true) {
    const p = family ? NOEC.family : NOEC.single;
    const est = northernOntarioEnergyCredit(income, family);
    out.push({
      id: "onNorthern",
      status: est <= 0 ? "no" : income > p.reducedAbove ? "reduced" : "likely",
      upTo: p.max,
      estimate: est,
      sourceUrl: NOEC.source,
    });
  }

  if (raw.province === "MB") {
    out.push({ id: "mbRenters", status: "likely", upTo: MB_RENTERS_CREDIT_MAX, estimate: null, sourceUrl: MB_RENTERS_SOURCE });
  }

  if (raw.province === "AB" && kids > 0) {
    const familyWork = work + (h.partner ? nonNeg(h.partnerIncome) : 0);
    const max = albertaFamilyMax(kids, familyWork);
    out.push({
      id: "abFamily",
      // Without the reduction rates, past the working threshold Anna can
      // only say some may still be paid.
      status: income <= ACFB.baseReducedAbove ? "likely" : income <= ACFB.workingReducedAbove ? "reduced" : "check",
      upTo: max,
      estimate: null,
      sourceUrl: ACFB.source,
    });
  }

  if (raw.province === "BC" && kids > 0) {
    const single = !h.partner;
    const est = bcFamilyBenefit(income, kids, single);
    const max = perChild(BCFB.max, kids) + (single ? BCFB.singleParent : 0);
    out.push({
      id: "bcFamily",
      status: est <= 0 ? "no" : est >= max ? "likely" : "reduced",
      upTo: max,
      estimate: est,
      sourceUrl: BCFB.source,
    });
  }

  if (raw.province === "SK") {
    const max = Math.min(SLITC.familyMax, SLITC.person + (h.partner || kids > 0 ? SLITC.spouse : 0) + SLITC.child * Math.min(kids, SLITC.maxChildren));
    out.push({ id: "skLowIncome", status: income <= SLITC.reducedAbove ? "likely" : income < SLITC.partUpTo ? "reduced" : "no", upTo: max, estimate: null, sourceUrl: SLITC.source });
  }

  if (raw.province === "NS") {
    if (kids > 0) {
      const max = round2(NSCB.perChild * kids);
      const full = income <= NSCB.fullUpTo;
      out.push({ id: "nsChild", status: full ? "likely" : income < NSCB.partUpTo ? "reduced" : "no", upTo: max, estimate: full ? max : income >= NSCB.partUpTo ? 0 : null, sourceUrl: NSCB.source });
    }
    const max = NSALTC.base + NSALTC.child * kids;
    const est = novaScotiaAffordable(income, kids);
    out.push({ id: "nsAffordable", status: est <= 0 ? "no" : est >= max ? "likely" : "reduced", upTo: max, estimate: est, sourceUrl: NSALTC.source });
  }

  if (raw.province === "NB") {
    if (kids > 0) {
      out.push({ id: "nbChild", status: income <= NBCTB.reducedAbove ? "likely" : "check", upTo: NBCTB.perChild * kids, estimate: null, sourceUrl: NBCTB.source });
    }
    const max = newBrunswickHst(0, h.partner, kids);
    const est = newBrunswickHst(income, h.partner, kids);
    out.push({ id: "nbHst", status: est <= 0 ? "no" : est >= max ? "likely" : "reduced", upTo: max, estimate: est, sourceUrl: NBHSTC.source });
  }

  if (raw.province === "NL") {
    if (kids > 0) {
      let max = 0;
      for (let i = 0; i < kids; i++) max += NLCB.perMonth[Math.min(i, NLCB.perMonth.length - 1)] * 12;
      out.push({ id: "nlChild", status: income <= NLCB.reducedAbove ? "likely" : "check", upTo: round2(max), estimate: null, sourceUrl: NLCB.source });
    }
    // The CRA page gives the most but not the income limits, so Anna points to it.
    out.push({ id: "nlIncome", status: "check", upTo: (h.partner ? NLIS.couple : NLIS.single) + NLIS.child * kids, estimate: null, sourceUrl: NLIS.source });
  }

  if (raw.province === "PE") {
    if (kids > 0) {
      const est = peiChild(income, kids);
      const max = round2(PEICB.lowPerMonth * 12 * kids);
      out.push({ id: "peChild", status: est <= 0 ? "no" : est >= max ? "likely" : "reduced", upTo: max, estimate: est, sourceUrl: PEICB.source });
    }
    const est = peiEssentials(income, family);
    const max = family ? PEIEB.family.max : PEIEB.single.max;
    out.push({ id: "peEssentials", status: est >= max ? "likely" : "reduced", upTo: max, estimate: est, sourceUrl: PEIEB.source });
  }

  if (raw.dentalCoverage !== true && income < CDCP.incomeUnder) {
    out.push({ id: "cdcp", status: "check", upTo: null, estimate: null, sourceUrl: CDCP.source });
  } else {
    out.push({ id: "cdcp", status: "no", upTo: null, estimate: null, sourceUrl: CDCP.source });
  }

  return out;
}
