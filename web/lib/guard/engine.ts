/**
 * Registered account guard (idea 16, approved by Dimitri Dec 19): before a
 * deposit, checks it against the room left in a TFSA, RRSP, FHSA or RESP and
 * shows the over-contribution tax in dollars. Room figures come from the
 * person (CRA My Account or their notice of assessment); Anna only does the
 * arithmetic and explains the timing rules.
 *
 * CRA rules, read 2026-12-19:
 * - TFSA: an excess is taxed at 1% a month for as long as it stays in the
 *   account, on the highest excess in each month. A withdrawal's room comes
 *   back on January 1 of the next year, not the year it's taken out.
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/tax-free-savings-account/contributing/overcontribute.html
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/tax-free-savings-account/withdraw.html
 * - RRSP: 1% a month on unused contributions more than $2,000 over the
 *   deduction limit; T1-OVP return.
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/contributing-a-rrsp-prpp/what-happens-you-over-your-rrsp-prpp-deduction-limit.html
 * - FHSA: 1% a month on the highest excess FHSA amount in the month.
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/what-happens-contribute-transfer-too-much.html
 * - RESP: no yearly limit, $50,000 lifetime per beneficiary across all plans
 *   and subscribers; withdrawn contributions still count toward it. Each
 *   subscriber pays 1% a month on their share of an excess (T1E-OVP).
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/registered-education-savings-plans-resps/resp-contributions.html
 * - Basic Canada Education Savings Grant: 20% of yearly contributions, at most
 *   $500 a year per beneficiary ($1,000 with unused grant room), $7,200 over a
 *   lifetime, until the end of the year the child turns 17.
 *   https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/registered-education-savings-plans-resps/canada-education-savings-programs-cesp/canada-education-savings-grant-cesg.html
 */

export const GUARD_CHECKED_ON = "2026-12-19";
export const MONTHLY_TAX = 0.01;
export const RRSP_BUFFER = 2000;
export const RESP_LIFETIME = 50000;
export const CESG_RATE = 0.2;
export const CESG_YEARLY = 500;
export const CESG_YEARLY_WITH_CARRYFORWARD = 1000;
export const CESG_LIFETIME = 7200;
export const CESG_LAST_AGE = 17;

export const GUARD_SOURCES = {
  tfsa: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/tax-free-savings-account/contributing/overcontribute.html",
  tfsaWithdraw: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/tax-free-savings-account/withdraw.html",
  rrsp: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/contributing-a-rrsp-prpp/what-happens-you-over-your-rrsp-prpp-deduction-limit.html",
  fhsa: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account/what-happens-contribute-transfer-too-much.html",
  resp: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/registered-education-savings-plans-resps/resp-contributions.html",
  cesg: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/registered-education-savings-plans-resps/canada-education-savings-programs-cesp/canada-education-savings-grant-cesg.html",
} as const;

export type GuardAccount = "tfsa" | "rrsp" | "fhsa" | "resp";

export interface GuardResult {
  account: GuardAccount;
  /** Room before anything this year: the figure from CRA or the lifetime limit. 0 = not known. */
  room: number;
  /** Room left after what's already gone in. Can be negative. */
  left: number;
  /** The most that can still go in without being taxed. */
  safeMax: number;
  /** Over the room, counting the planned deposit. */
  over: number;
  /** Taxed excess: the amount over, less the $2,000 RRSP allowance. */
  taxedExcess: number;
  /** 1% a month of the taxed excess. */
  monthlyTax: number;
  /** For an RRSP: over the limit but inside the $2,000 allowance, so not taxed but not deductible either. */
  inBuffer: number;
}

const r2 = (v: number) => Math.round(v * 100) / 100;
const pos = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);

/** Checks what's gone in plus a planned deposit against the room for one account. */
export function guard(account: GuardAccount, room: number, putIn: number, planned = 0): GuardResult {
  const roomV = pos(room);
  const total = pos(putIn) + pos(planned);
  const buffer = account === "rrsp" ? RRSP_BUFFER : 0;
  const over = Math.max(0, total - roomV);
  const taxedExcess = Math.max(0, over - buffer);
  return {
    account,
    room: roomV,
    left: r2(roomV - pos(putIn)),
    safeMax: r2(Math.max(0, roomV + buffer - pos(putIn))),
    over: r2(over),
    taxedExcess: r2(taxedExcess),
    monthlyTax: r2(taxedExcess * MONTHLY_TAX),
    inBuffer: r2(Math.min(over, buffer)),
  };
}

/** TFSA: withdrawals this year come back as room on January 1 of next year. */
export function tfsaGuard(roomAtJan1: number, putInThisYear: number, takenOutThisYear: number, planned: number, year: number) {
  return { ...guard("tfsa", roomAtJan1, putInThisYear, planned), backOn: `${year + 1}-01-01`, comingBack: r2(pos(takenOutThisYear)) };
}

/** RESP for one child: lifetime $50,000, with withdrawn contributions still counted. */
export function respGuard(lifetimeIn: number, planned: number) {
  return guard("resp", RESP_LIFETIME, lifetimeIn, planned);
}

/** The basic grant a year's contributions earn, for a child who is 17 or younger at the end of the year. */
export function basicCesg(yearContributions: number, childAgeAtYearEnd: number, grantSoFar: number, carryForward = false): number {
  if (childAgeAtYearEnd > CESG_LAST_AGE) return 0;
  const yearly = carryForward ? CESG_YEARLY_WITH_CARRYFORWARD : CESG_YEARLY;
  const grant = Math.min(pos(yearContributions) * CESG_RATE, yearly, Math.max(0, CESG_LIFETIME - pos(grantSoFar)));
  return r2(grant);
}

/** What a year's contributions need to be to earn the full basic grant: $2,500, or $5,000 with unused room. */
export const fullGrantDeposit = (carryForward = false) => (carryForward ? CESG_YEARLY_WITH_CARRYFORWARD : CESG_YEARLY) / CESG_RATE;
