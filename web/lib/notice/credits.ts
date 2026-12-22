/**
 * Credits and deductions a notice shows, and ones the person's profile points to that the notice doesn't
 * show (idea 41). Facts with CRA's own page, never a recommendation: Anna says what the line is and when
 * CRA says it applies; claiming is the person's call. Each page below was found on Canada.ca on Dec 22,
 * 2026 (Firecrawl).
 *
 * The profile comes first: a line is listed as "may be able to claim" only when the shared profile holds
 * the figure CRA's page names (employment income, union dues, student loan payments, medical costs,
 * donations, tuition), or when the benefits engine works out a Canada workers benefit for it.
 */
import type { Profile } from "../profile/schema";
import { canadaWorkersBenefit } from "../benefits/engine";
import type { NoticeFacts } from "./parse";

const LINE_BASE = "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/";

export const NOTICE_SOURCES = {
  notice: "https://www.canada.ca/en/services/taxes/income-tax/personal-income-tax/after-you-file/noa-nor.html",
  unusedRrsp: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/contributing-a-rrsp-prpp/what-unused-rrsp-prpp-contributions.html",
  signIn: "https://www.canada.ca/en/revenue-agency/services/e-services/cra-login-services.html",
};
export const NOTICE_CHECKED_ON = "2026-12-22";

export const CREDIT_LINES = {
  "20800": { source: NOTICE_SOURCES.unusedRrsp },
  "21200": { source: `${LINE_BASE}line-21200-annual-union-professional-like-dues.html` },
  "31260": { source: `${LINE_BASE}line-31260-canada-employment-amount.html` },
  "31900": { source: `${LINE_BASE}line-31900-interest-paid-on-your-student-loans.html` },
  "32300": { source: `${LINE_BASE}line-32300-your-tuition-education-textbook-amounts.html` },
  "33099": { source: `${LINE_BASE}lines-33099-33199-eligible-medical-expenses-you-claim-on-your-tax-return.html` },
  "34900": { source: `${LINE_BASE}line-34900-donations-gifts.html` },
  "45300": { source: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45300-canada-workers-benefit-cwb/how-much-you-can-get.html" },
} as const;
export type CreditLine = keyof typeof CREDIT_LINES;
export const CREDIT_LINE_IDS = Object.keys(CREDIT_LINES) as CreditLine[];

/** Why the profile points to a line: which of its figures. */
export type CreditReason = "employment" | "dues" | "studentLoan" | "medical" | "donations" | "tuition" | "cwb" | "unusedRrsp";

export interface CreditCheck {
  line: CreditLine;
  /** On the notice: the amount it shows. Not on it: null. */
  shown: number | null;
  /** The profile figure that points to this line, when the notice doesn't show it. */
  reason: CreditReason | null;
  sourceUrl: string;
}

type CreditInputs = Pick<Profile, "income" | "studentLoanPayment" | "taxReturn" | "household">;

/**
 * Every listed line the notice shows, then every listed line it doesn't show that the profile points to.
 * `unusedRrsp` comes from the notice itself: unused contributions can be deducted on a later return.
 */
export function creditChecks(facts: Pick<NoticeFacts, "lines" | "unusedRrsp">, p: CreditInputs): CreditCheck[] {
  const shown: CreditCheck[] = [];
  const may: CreditCheck[] = [];
  const r = p.taxReturn;
  const family = p.household.partner || p.household.childrenUnder6 + p.household.children6to17 > 0;
  const reasons: Record<CreditLine, CreditReason | null> = {
    "20800": (facts.unusedRrsp ?? 0) > 0 ? "unusedRrsp" : null,
    "21200": r.dues > 0 ? "dues" : null,
    "31260": p.income > 0 ? "employment" : null,
    "31900": p.studentLoanPayment > 0 || r.studentLoan > 0 ? "studentLoan" : null,
    "32300": r.tuition > 0 ? "tuition" : null,
    "33099": r.medical > 0 ? "medical" : null,
    "34900": r.donations > 0 ? "donations" : null,
    "45300": p.income > 0 && canadaWorkersBenefit(p.income, p.income, family) > 0 ? "cwb" : null,
  };
  for (const line of CREDIT_LINE_IDS) {
    const amount = facts.lines[line];
    const sourceUrl = CREDIT_LINES[line].source;
    if (amount !== undefined && amount > 0) shown.push({ line, shown: amount, reason: null, sourceUrl });
    else if (reasons[line]) may.push({ line, shown: null, reason: reasons[line], sourceUrl });
  }
  return [...shown, ...may];
}
