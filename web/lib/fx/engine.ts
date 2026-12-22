/**
 * What converting Canadian dollars to US dollars costs at a brokerage
 * (strategy plan 5.4, item 5: the true cost of your brokerage).
 * Each brokerage below states its conversion fee or spread on its own
 * pricing page, first read Dec 20, 2026 and read again Dec 22, 2026 (Questrade
 * and CIBC Investor's Edge added that day). Brokerages whose pages don't state a
 * figure (TD Direct Investing's tiers don't load outside a browser; BMO
 * InvestorLine's and Scotia iTrade's pricing pages answered "not found") are
 * left out; the person can type their own percentage.
 * A spread is part of the exchange rate, so the cost shows up as a worse
 * rate, not as a separate charge.
 */

export const FX_CHECKED_ON = "2026-12-22";

export interface FxTier {
  /** Smallest conversion (in the currency converted from) this rate applies to. */
  from: number;
  /** Percent of the amount converted. */
  pct: number;
}

export interface Brokerage {
  id: string;
  name: string;
  tiers: FxTier[];
  source: string;
}

export const BROKERAGES: Brokerage[] = [
  {
    // Trading US-listed securities from a CAD account: 1.5% on every conversion.
    id: "wealthsimpleCad",
    name: "Wealthsimple (CAD account)",
    tiers: [{ from: 0, pct: 1.5 }],
    source: "https://www.wealthsimple.com/en-ca/legal/fees/trade",
  },
  {
    // Moving cash between CAD and USD accounts, per transaction.
    id: "wealthsimpleUsd",
    name: "Wealthsimple (USD account)",
    tiers: [{ from: 0, pct: 1.5 }, { from: 10000, pct: 1.0 }, { from: 25000, pct: 0.5 }, { from: 100000, pct: 0 }],
    source: "https://www.wealthsimple.com/en-ca/legal/fees/trade",
  },
  {
    // "Currency Conversion (USD/CAD): 1.5%" in the Commissions table.
    id: "questrade",
    name: "Questrade",
    tiers: [{ from: 0, pct: 1.5 }],
    source: "https://www.questrade.com/pricing/self-directed-commissions-plans-fees/transaction",
  },
  {
    // Spread by transaction size in USD (the "Spread (%)" column).
    id: "rbc",
    name: "RBC Direct Investing",
    tiers: [{ from: 0, pct: 1.6 }, { from: 25000, pct: 1.1 }, { from: 60000, pct: 1.0 }, { from: 100000, pct: 0.6 }, { from: 500000, pct: 0.4 }, { from: 1000000, pct: 0.2 }, { from: 2000000, pct: 0.1 }],
    source: "https://www.rbcdirectinvesting.com/pricing/",
  },
  {
    // Spread by transaction size in USD.
    id: "nbdb",
    name: "National Bank Direct Brokerage",
    tiers: [{ from: 0, pct: 1.7 }, { from: 25000, pct: 1.2 }, { from: 250000, pct: 0.9 }, { from: 500000, pct: 0.7 }, { from: 1000000, pct: 0.6 }],
    // nbdb.ca/pricing.html now lands here.
    source: "https://www.nbc.ca/en/direct-brokerage/pricing.html",
  },
  {
    // "Foreign currency transactions", spread by tier in USD (the "Spread (%)" column).
    id: "cibc",
    name: "CIBC Investor's Edge",
    tiers: [{ from: 0, pct: 1.7 }, { from: 25000, pct: 1.0 }, { from: 100000, pct: 0.5 }, { from: 250000, pct: 0.3 }, { from: 1000000, pct: 0.2 }],
    source: "https://www.investorsedge.cibc.com/en/pricing.html",
  },
];

const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const round2 = (n: number) => Math.round(n * 100) / 100;

/** The rate that applies to one conversion of this size. */
export function rateFor(tiers: FxTier[], size: number): number {
  const s = nonNeg(size);
  let pct = tiers[0]?.pct ?? 0;
  for (const t of tiers) if (s >= t.from) pct = t.pct;
  return pct;
}

/** Yearly cost of converting `yearly` in conversions of `size` each. */
export function yearlyFxCost(tiers: FxTier[], yearly: number, size: number): number {
  const y = nonNeg(yearly);
  const s = nonNeg(size) || y;
  return round2((y * rateFor(tiers, s)) / 100);
}

export interface FxCompare {
  id: string;
  name: string;
  pct: number;
  cost: number;
  source: string;
}

/** Every listed brokerage, cheapest first, plus the person's own rate if they typed one. */
export function compareFx(yearly: number, size: number, ownPct?: number): FxCompare[] {
  const rows: FxCompare[] = BROKERAGES.map((b) => ({ id: b.id, name: b.name, pct: rateFor(b.tiers, size || yearly), cost: yearlyFxCost(b.tiers, yearly, size), source: b.source }));
  if (ownPct !== undefined && Number.isFinite(ownPct) && ownPct >= 0) {
    rows.push({ id: "own", name: "", pct: ownPct, cost: round2((nonNeg(yearly) * ownPct) / 100), source: "" });
  }
  return rows.sort((a, b) => a.cost - b.cost);
}
