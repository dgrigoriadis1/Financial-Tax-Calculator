/**
 * Benefits and credits check (backlog 8b, Dimitri, Dec 14, 2026: "Add both").
 * From the shared profile, list government benefits and credits a person
 * may qualify for, each with its official page and the date Anna checked it.
 * It's worded as "you may qualify", never as advice or a promise, and it
 * assumes one adult with no children until the profile asks about household.
 *
 * Figures, read Dec 14, 2026:
 * - Canada Groceries and Essentials Benefit (formerly the GST/HST credit),
 *   July 2026 to June 2027 (2025 base year), single with no children: up to
 *   $679, the full amount from $25,000 to $45,000 of adjusted family net
 *   income, $0 at $65,000 (CRA payments chart, modified 2026-06-08).
 * - Canada workers benefit, 2025, single: up to $1,633, reduced above
 *   $26,855 of adjusted net income, nothing above $37,742; amounts differ in
 *   Québec, Alberta and Nunavut (CRA, modified 2026-04-08). Needs work income.
 * - Québec solidarity tax credit, July 2026 to June 2027, person living alone:
 *   QST component $363 + $172, housing component $746, reduced above $43,195
 *   of family income (Québec Finance, Parameters of the Personal Income Tax
 *   System for 2026, November 2025). The reduction rate isn't on that page,
 *   so Anna says "reduced" above the threshold and gives no end point.
 * - Québec work premium and the Manitoba renters credit come from the tax
 *   engine, which carries their sources.
 */
import { MB_RENTERS_CREDIT_MAX, QC_WORK_PREMIUM, quebecWorkPremium } from "../tax/engine";
import type { ProvinceCode } from "../tax/provinces";

export const BENEFITS_CHECKED_ON = "2026-12-14";

export type BenefitId = "cgeb" | "cwb" | "qcSolidarity" | "qcWorkPremium" | "mbRenters";
/** likely: income is in the range that gets the most. reduced: some, less than the most. no: income is past the cut-off. */
export type BenefitStatus = "likely" | "reduced" | "no";

export interface BenefitResult {
  id: BenefitId;
  status: BenefitStatus;
  /** The most this benefit pays someone in the person's situation. */
  upTo: number;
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
}

export const CGEB = {
  max: 679,
  fullUpTo: 45000,
  endsAt: 65000,
  source: "https://www.canada.ca/en/revenue-agency/services/child-family-benefits/goods-services-tax-harmonized-sales-tax-gst-hst-credit/goods-services-tax-harmonised-sales-tax-credit-payments-chart.html",
};
export const CWB = {
  max: 1633,
  reducedAbove: 26855,
  endsAt: 37742,
  source: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45300-canada-workers-benefit-cwb/how-much-you-can-get.html",
};
export const QC_SOLIDARITY = {
  max: 363 + 172 + 746,
  reducedAbove: 43195,
  source: "https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/finances/publications-adm/parametres/AUTEN_IncomeTax2026.pdf",
};
const QC_WORK_PREMIUM_SOURCE =
  "https://www.revenuquebec.ca/en/citizens/income-tax-return/completing-your-income-tax-return/how-to-complete-your-income-tax-return/line-by-line-help/451-to-480-refund-or-balance-due/line-456/";
const MB_RENTERS_SOURCE = "https://www.gov.mb.ca/finance/personal/pcredits.html";

const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function checkBenefits(raw: BenefitsInputs): BenefitResult[] {
  const income = nonNeg(raw.income);
  const work = nonNeg(raw.workIncome);
  const out: BenefitResult[] = [];

  out.push({
    id: "cgeb",
    status: income <= CGEB.fullUpTo ? "likely" : income < CGEB.endsAt ? "reduced" : "no",
    upTo: CGEB.max,
    estimate: null,
    sourceUrl: CGEB.source,
  });

  if (raw.province !== "QC" && raw.province !== "AB") {
    out.push({
      id: "cwb",
      status: work <= 0 || income >= CWB.endsAt ? "no" : income <= CWB.reducedAbove ? "likely" : "reduced",
      upTo: CWB.max,
      estimate: null,
      sourceUrl: CWB.source,
    });
  }

  if (raw.province === "QC") {
    out.push({
      id: "qcSolidarity",
      status: income <= QC_SOLIDARITY.reducedAbove ? "likely" : "reduced",
      upTo: QC_SOLIDARITY.max,
      estimate: null,
      sourceUrl: QC_SOLIDARITY.source,
    });
    const wp = quebecWorkPremium(work, income);
    out.push({
      id: "qcWorkPremium",
      status: wp <= 0 ? "no" : wp >= QC_WORK_PREMIUM.max ? "likely" : "reduced",
      upTo: QC_WORK_PREMIUM.max,
      estimate: Math.round(wp * 100) / 100,
      sourceUrl: QC_WORK_PREMIUM_SOURCE,
    });
  }

  if (raw.province === "MB") {
    out.push({ id: "mbRenters", status: "likely", upTo: MB_RENTERS_CREDIT_MAX, estimate: null, sourceUrl: MB_RENTERS_SOURCE });
  }

  return out;
}
