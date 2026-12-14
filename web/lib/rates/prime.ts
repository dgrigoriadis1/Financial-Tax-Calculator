/**
 * Rate change cost (backlog 16, strategy review): what the latest change in
 * the prime rate costs someone with debt that follows prime, such as a
 * variable-rate mortgage or a line of credit. The person types the balance;
 * Anna signs in to nothing.
 *
 * Figures, read Dec 14, 2026:
 * - Bank of Canada, Dec 9, 2026: target for the overnight rate raised by 25
 *   basis points to 2.75%; next scheduled announcement Jan 27, 2027 (press
 *   release of Dec 9, 2026).
 * - National Bank of Canada, Dec 9, 2026: prime rate raised by 25 basis
 *   points to 4.95%, effective Dec 10, 2026 (press release). The other big
 *   banks announced the same 4.95% the same day.
 *
 * Update these after each Bank of Canada announcement (data steward), from
 * the Bank of Canada's release and a bank's own prime rate announcement.
 */
export const RATE_CHANGE = {
  /** YYYY-MM-DD of the Bank of Canada decision. */
  decidedOn: "2026-12-09",
  policyRate: 2.75,
  /** Change in percentage points; positive is a rise. */
  change: 0.25,
  prime: 4.95,
  primeEffective: "2026-12-10",
  nextAnnouncement: "2027-01-27",
  checkedOn: "2026-12-14",
  bankOfCanadaSource: "https://www.bankofcanada.ca/2026/12/fad-press-release-2026-12-09/",
  primeSource: "https://www.nbc.ca/about-us/news-media/press-release/2026/20261209-nbc-increases-prime-rate.html",
} as const;

export interface RateChangeCost {
  /** Extra (or saved, if negative) interest a year at today's balance. */
  yearly: number;
  monthly: number;
}

/**
 * The extra interest a year on a balance after a prime change. It's interest
 * only: on a variable mortgage with fixed payments the payment may not move,
 * but more of it goes to interest, so the cost is the same.
 */
export function rateChangeCost(balance: number, change: number = RATE_CHANGE.change): RateChangeCost {
  const b = Number.isFinite(balance) && balance > 0 ? balance : 0;
  const yearly = Math.round(b * change) / 100;
  return { yearly, monthly: Math.round((yearly / 12) * 100) / 100 };
}
