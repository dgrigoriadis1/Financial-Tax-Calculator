/**
 * Try buying a place (idea 50, design step 18): the monthly payment on a fixed-rate mortgage with
 * Canadian compounding, default insurance when the down payment is under 20%, the first year's
 * interest and principal, the balance after the five-year term, and the schedule year by year.
 * Pure functions, no React.
 *
 * Sources (read Dec 23, 2026):
 * - Interest Act, section 6: a blended mortgage payment states its rate "calculated yearly or
 *   half-yearly, not in advance", so Canadian fixed-rate mortgages compound twice a year. The
 *   monthly rate is (1 + r/2)^(1/6) - 1.
 * - FCAC, "How much you need for a down payment" (modified 2025-10-15):
 *   https://www.canada.ca/en/financial-consumer-agency/services/mortgages/down-payment.html
 *   Minimum down payment: 5% up to $500,000; 5% of the first $500,000 and 10% of the rest up to
 *   $1.5 million; 20% from $1.5 million. Under 20% down needs mortgage loan insurance, added to the
 *   mortgage. Ontario, Manitoba and Quebec charge sales tax on the premium, paid at closing.
 * - CMHC, "CMHC mortgage loan insurance costs":
 *   https://www.cmhc-schl.gc.ca/consumers/home-buying/mortgage-loan-insurance-for-consumers/cmhc-mortgage-loan-insurance-cost
 *   Premium on the total loan by loan-to-value: up to 65% 0.60%, to 75% 1.70%, to 80% 2.40%,
 *   to 85% 2.80%, to 90% 3.10%, to 95% 4.00%. Quebec, Ontario and Saskatchewan premiums carry sales tax.
 * - Statistics Canada table 34-10-0145-01, CMHC conventional mortgage lending rate, 5-year term:
 *   5.39% for November 2026 (released Dec 16, 2026). The starting rate; a lender's offer is often lower.
 *   https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3410014501
 */
import type { ProvinceCode } from "../tax/provinces";

export const MORTGAGE_SOURCES = {
  checkedOn: "2026-12-23",
  downPayment: "https://www.canada.ca/en/financial-consumer-agency/services/mortgages/down-payment.html",
  insurance: "https://www.cmhc-schl.gc.ca/consumers/home-buying/mortgage-loan-insurance-for-consumers/cmhc-mortgage-loan-insurance-cost",
  rate: "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3410014501",
} as const;

/** CMHC's posted 5-year conventional rate, November 2026 (StatCan 34-10-0145-01). */
export const POSTED_FIVE_YEAR = { rate: 5.39, month: "2026-11" } as const;

/** Down payments at or above this share need no default insurance. */
export const NO_INSURANCE_SHARE = 0.2;
/** From this price, 20% down is the minimum and default insurance isn't offered. */
export const INSURED_PRICE_CAP = 1_500_000;
export const FIRST_STEP = 500_000;
/** The term a fixed rate is usually set for; the balance after it is what gets renewed. */
export const TERM_YEARS = 5;
export const MIN_YEARS = 5;
export const MAX_YEARS = 30;
/** Insured mortgages run at most 25 years, except 30 for first-time buyers and new builds. */
export const INSURED_MAX_YEARS = 25;

/** CMHC premium on the total loan, by loan-to-value up to and including each share. */
const PREMIUMS: ReadonlyArray<readonly [number, number]> = [
  [0.65, 0.006],
  [0.75, 0.017],
  [0.8, 0.024],
  [0.85, 0.028],
  [0.9, 0.031],
  [0.95, 0.04],
];

/**
 * Sales tax on the mortgage insurance premium, paid at closing, read on each province's own page Dec 23, 2026:
 * Québec 9% (Revenu Québec, tax on insurance premiums), Ontario 8% (ontario.ca, RST on insurance; underwriting
 * fees on mortgage insurance are exempt, the premium isn't), Saskatchewan 6% (PST-73, revised April 2020: lender's
 * mortgage default insurance is taxable). Manitoba's RST bulletin 061 lists mortgage insurance as non-taxable, so
 * Manitoba is left out though CMHC and FCAC name it.
 */
export const PREMIUM_TAX_RATES: Partial<Record<ProvinceCode, number>> = { QC: 0.09, ON: 0.08, SK: 0.06 };
export const PREMIUM_TAX_SOURCES: Partial<Record<ProvinceCode, string>> = {
  QC: "https://www.revenuquebec.ca/en/citizens/consumption-taxes/taxable-zero-rated-or-tax-exempt-goods-and-services/tax-on-insurance-premiums/",
  ON: "https://www.ontario.ca/document/retail-sales-tax/insurance-and-benefits-plans",
  SK: "https://publications.saskatchewan.ca/api/v1/products/085582/formats/99083/download",
};
export const PREMIUM_TAX_PROVINCES: readonly ProvinceCode[] = Object.keys(PREMIUM_TAX_RATES) as ProvinceCode[];
/** The sales tax on a premium in a province (0 where none applies). */
export const premiumTax = (premium: number, province: ProvinceCode): number => Math.round(premium * (PREMIUM_TAX_RATES[province] ?? 0) * 100) / 100;

const money = (n: number) => Math.round(n * 100) / 100;

/** The smallest down payment for a price (FCAC's table). */
export function minDownPayment(price: number): number {
  const p = Math.max(0, price);
  if (p >= INSURED_PRICE_CAP) return money(p * 0.2);
  if (p <= FIRST_STEP) return money(p * 0.05);
  return money(FIRST_STEP * 0.05 + (p - FIRST_STEP) * 0.1);
}

/** The premium rate for a loan-to-value share, or 0 when none applies (20% down or more). */
export function premiumRate(loanToValue: number): number {
  if (loanToValue <= 1 - NO_INSURANCE_SHARE + 1e-9) return 0;
  const row = PREMIUMS.find(([upTo]) => loanToValue <= upTo + 1e-9);
  return row ? row[1] : 0;
}

/** The monthly rate for a yearly rate in percent, compounded twice a year. */
export const monthlyRate = (ratePct: number): number => Math.pow(1 + Math.max(0, ratePct) / 200, 1 / 6) - 1;

/** The level monthly payment on a balance over a number of months. */
export function monthlyPayment(balance: number, ratePct: number, months: number): number {
  if (balance <= 0 || months <= 0) return 0;
  const i = monthlyRate(ratePct);
  if (i === 0) return balance / months;
  return (balance * i) / (1 - Math.pow(1 + i, -months));
}

export interface ScheduleYear {
  year: number;
  interest: number;
  principal: number;
  /** Balance at the end of the year. */
  balance: number;
}

export interface MortgageInput {
  price: number;
  down: number;
  /** Yearly rate, in percent. */
  rate: number;
  /** Amortization, in years. */
  years: number;
}

export interface MortgageResult {
  price: number;
  down: number;
  downShare: number;
  minDown: number;
  /** The down payment is below the minimum for this price. */
  belowMinimum: boolean;
  /** Default insurance applies (under 20% down and the price under the cap). */
  insured: boolean;
  premiumRate: number;
  premium: number;
  /** The loan before insurance. */
  loan: number;
  /** The mortgage: the loan plus the premium. */
  mortgage: number;
  payment: number;
  firstYear: { interest: number; principal: number };
  /** Balance at the end of the five-year term. */
  balanceAfterTerm: number;
  schedule: ScheduleYear[];
  totalInterest: number;
  /** Insured, and longer than 25 years: only first-time buyers and new builds can get 30. */
  longInsured: boolean;
}

/** The whole picture for a price, down payment, rate and amortization. */
export function mortgage(input: MortgageInput): MortgageResult {
  const price = Math.max(0, input.price);
  const down = Math.min(price, Math.max(0, input.down));
  const years = Math.min(MAX_YEARS, Math.max(MIN_YEARS, Math.round(input.years)));
  const loan = price - down;
  const ltv = price > 0 ? loan / price : 0;
  const minDown = minDownPayment(price);
  const belowMinimum = price > 0 && down + 0.005 < minDown;
  const insured = price > 0 && price < INSURED_PRICE_CAP && ltv > 1 - NO_INSURANCE_SHARE + 1e-9 && !belowMinimum;
  const rateOfPremium = insured ? premiumRate(ltv) : 0;
  const premium = money(loan * rateOfPremium);
  const total = money(loan + premium);
  const months = years * 12;
  const exact = monthlyPayment(total, input.rate, months);
  const i = monthlyRate(input.rate);
  const schedule: ScheduleYear[] = [];
  let balance = total;
  let totalInterest = 0;
  for (let y = 1; y <= years && balance > 0.005; y++) {
    let interest = 0;
    let principal = 0;
    for (let m = 0; m < 12 && balance > 0.005; m++) {
      const int = balance * i;
      const prin = Math.min(balance, exact - int);
      interest += int;
      principal += prin;
      balance -= prin;
    }
    totalInterest += interest;
    schedule.push({ year: y, interest: money(interest), principal: money(principal), balance: money(Math.max(0, balance)) });
  }
  const first = schedule[0] ?? { interest: 0, principal: 0 };
  return {
    price,
    down,
    downShare: price > 0 ? down / price : 0,
    minDown,
    belowMinimum,
    insured,
    premiumRate: rateOfPremium,
    premium,
    loan: money(loan),
    mortgage: total,
    payment: money(exact),
    firstYear: { interest: first.interest, principal: first.principal },
    balanceAfterTerm: schedule[TERM_YEARS - 1]?.balance ?? 0,
    schedule,
    totalInterest: money(totalInterest),
    longInsured: insured && years > INSURED_MAX_YEARS,
  };
}
