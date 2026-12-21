/**
 * Regular (non-promotional) savings rates as each bank posts them on its own
 * page, read Dec 21, 2026 (strategy plan 5.4, item 4: rate watcher). Promo
 * rates last a few months, so Anna lists the rate that applies after them and
 * notes the promo in a word. Banks whose page didn't show a clear regular rate
 * for one named account are left out. Rates change without notice: the date
 * shows how old the list is.
 */
export const RATES_CHECKED_ON = "2026-12-21";

export interface PostedRate {
  bank: string;
  account: string;
  /** Regular rate in percent; a range when the bank pays more on larger balances. */
  regular: [number, number];
  /** A higher rate for a while, if the page offers one to new clients. */
  promo: boolean;
  source: string;
}

export const POSTED_RATES: PostedRate[] = [
  { bank: "EQ Bank", account: "Personal Account", regular: [1.5, 1.5], promo: false, source: "https://www.eqbank.ca/rates" },
  { bank: "RBC", account: "High Interest eSavings", regular: [0.65, 0.65], promo: true, source: "https://www.rbcroyalbank.com/bank-accounts/savings-accounts/high-interest-savings-account.html" },
  { bank: "CIBC", account: "eAdvantage Savings", regular: [0.4, 0.65], promo: true, source: "https://www.cibc.com/en/personal-banking/bank-accounts/savings-accounts/eadvantage-high-interest-savings-account.html" },
  { bank: "Tangerine", account: "Savings Account", regular: [0.4, 0.4], promo: false, source: "https://www.tangerine.ca/en/rates/savings-account-rates" },
  { bank: "Scotiabank", account: "MomentumPLUS Savings", regular: [0.4, 0.4], promo: false, source: "https://www.scotiabank.com/ca/en/personal/bank-accounts/savings-accounts/momentum-plus-savings-account.html" },
  { bank: "BMO", account: "Savings Amplifier", regular: [0.4, 0.4], promo: true, source: "https://www.bmo.com/en-ca/main/personal/bank-accounts/savings-accounts/savings-amplifier/" },
];

/** Highest regular rate first. */
export function ratesByRegular(rates: PostedRate[] = POSTED_RATES): PostedRate[] {
  return [...rates].sort((a, b) => b.regular[1] - a.regular[1] || b.regular[0] - a.regular[0]);
}

/** How many listed accounts pay more than the person's own savings rate. */
export function betterThan(own: number, rates: PostedRate[] = POSTED_RATES): number {
  return rates.filter((r) => r.regular[1] > own).length;
}
