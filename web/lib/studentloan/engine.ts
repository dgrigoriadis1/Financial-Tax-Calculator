/**
 * Student loan payment check (idea 17, approved by Dimitri Dec 19): from
 * family income and size, whether the federal Repayment Assistance Plan (RAP)
 * could set the monthly payment at $0 or lower it. Québec runs its own loans
 * through Aide financière aux études, with its own deferred repayment program.
 *
 * Sources, read 2026-12-19:
 * - RAP: monthly gross family income thresholds by family size, below which
 *   there may be no payment for 6 months; above them, reduced payments may
 *   still apply; re-apply every 6 months; loans in repayment at least 6
 *   months after leaving school. Page modified 2026-07-31.
 *   https://www.canada.ca/en/services/benefits/education/student-aid/grants-loans/repay/assistance/rap.html
 * - "The monthly affordable payment is capped at 10% of household income."
 *   ESDC news release, November 2022.
 *   https://www.canada.ca/en/employment-social-development/news/2022/11/the-repayment-assistance-plan.html
 * - Québec's Programme de remboursement différé: lowers or suspends payments
 *   for 6 months at a time, the government pays the interest; for people in a
 *   precarious financial situation, out of school more than 6 months and less
 *   than 10 years, up to 60 months in all. Page updated 2026-12-15.
 *   https://www.quebec.ca/en/education/student-financial-assistance/repayment/deferred-payment
 */
import type { ProvinceCode } from "../tax/provinces";

export const LOAN_CHECKED_ON = "2026-12-19";
export const RAP_SOURCE = "https://www.canada.ca/en/services/benefits/education/student-aid/grants-loans/repay/assistance/rap.html";
export const RAP_CAP_SOURCE = "https://www.canada.ca/en/employment-social-development/news/2022/11/the-repayment-assistance-plan.html";
export const QC_SOURCE = { en: "https://www.quebec.ca/en/education/student-financial-assistance/repayment/deferred-payment", fr: "https://www.quebec.ca/education/aide-financiere-aux-etudes/remboursement/remboursement-differe" } as const;

/** Monthly gross family income thresholds by family size (7 means 7 or more). */
export const RAP_THRESHOLDS: Record<number, number> = { 1: 3866, 2: 4535, 3: 5556, 4: 6412, 5: 7170, 6: 7854, 7: 8483 };
export const RAP_CAP_SHARE = 0.1;

export interface LoanInput {
  province: ProvinceCode;
  /** Yearly gross income of the person and their partner. */
  familyIncome: number;
  familySize: number;
  /** What the person pays now each month. 0 = not entered. */
  payment: number;
}

export interface LoanResult {
  familySize: number;
  monthlyIncome: number;
  threshold: number;
  /** Family income is under the threshold, so the payment could be $0 for 6 months. */
  zeroPayment: boolean;
  /** The most a RAP payment could be: 10% of monthly family income. */
  cap: number;
  /** How much a month the current payment is above that cap; 0 when it isn't. */
  overCap: number;
  /** Loans from Québec's own program, which RAP doesn't cover. */
  quebec: boolean;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

export function loanCheck({ province, familyIncome, familySize, payment }: LoanInput): LoanResult {
  const size = Math.min(7, Math.max(1, Math.floor(familySize) || 1));
  const monthlyIncome = Math.max(0, familyIncome) / 12;
  const threshold = RAP_THRESHOLDS[size];
  const zeroPayment = monthlyIncome < threshold;
  const cap = zeroPayment ? 0 : monthlyIncome * RAP_CAP_SHARE;
  return {
    familySize: size,
    monthlyIncome: r2(monthlyIncome),
    threshold,
    zeroPayment,
    cap: r2(cap),
    overCap: r2(Math.max(0, payment - cap)),
    quebec: province === "QC",
  };
}
