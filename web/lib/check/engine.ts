/**
 * The money check: one result, "Anna found $X a year", that adds up what
 * Anna finds across its tools. Each part keeps its own math so the page can
 * open it. Parts so far:
 *   - cards: yearly gap between the card you use and the best card for your
 *     spending, after fees (from the card optimizer's verified data).
 *   - rrsp: tax you get back by putting money in your RRSP (from the tax
 *     engine's 2025 federal and provincial figures).
 * Every figure comes from the engines, which carry their own official sources.
 */
import { calcCardValue, rankCards, preTaxEquivalent, type Card, type MonthlySpend, type TravelHabit } from "../cards/engine";
import { EMPTY_INPUTS, calculateTax, marginalRates } from "../tax/engine";
import { CURRENT_TAX_YEAR } from "../tax/years";
import type { ProvinceCode } from "../tax/provinces";

/** "none": a card or account with no rewards. "other": a card Anna doesn't have yet. */
export type CurrentCard = string | "none" | "other";

export interface CheckInputs {
  province: ProvinceCode;
  /** Yearly employment income before tax. */
  income: number;
  /** What you could put in your RRSP this year, within your room. */
  rrsp: number;
  spend: MonthlySpend;
  currentCard: CurrentCard;
  travel?: TravelHabit;
}

export interface CardPart {
  id: "cards";
  /** False when there's nothing to compare (no spending, or a card Anna doesn't have yet). */
  counted: boolean;
  amount: number;
  current: { name: string | null; netAnnual: number };
  best: { id: string; issuer: string; name: string; netAnnual: number; sourceUrl: string; checkedOn: string } | null;
  /** Salary you'd need to earn to take home the same gap, at your combined marginal rate. */
  preTax: number;
  marginalRate: number;
}

export interface RrspPart {
  id: "rrsp";
  counted: boolean;
  amount: number;
  contribution: number;
  taxWithout: number;
  taxWith: number;
}

export interface CheckResult {
  total: number;
  parts: [CardPart, RrspPart];
}

const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const round = (n: number) => Math.round(n);

/**
 * Tax on employment income alone. CPP, QPP, EI and QPIP credits are left out:
 * they are the same with or without an RRSP contribution, so the difference
 * between the two runs barely moves.
 */
function taxOn(province: ProvinceCode, income: number, rrsp: number): number {
  return calculateTax({ ...EMPTY_INPUTS, province, year: CURRENT_TAX_YEAR, employment: income, rrsp }).totalTax;
}

export function cardPart(inputs: CheckInputs, cards: Card[]): CardPart {
  const income = nonNeg(inputs.income);
  const marginalRate = income > 0 ? marginalRates(income, inputs.province, CURRENT_TAX_YEAR).combined : 0;
  const hasSpend = Object.values(inputs.spend).some((v) => nonNeg(v ?? 0) > 0);
  const empty: CardPart = {
    id: "cards",
    counted: false,
    amount: 0,
    current: { name: null, netAnnual: 0 },
    best: null,
    preTax: 0,
    marginalRate,
  };
  if (!hasSpend || cards.length === 0 || inputs.currentCard === "other") return empty;

  // A stale card (not checked for 60 days) is never put forward as the best card.
  const top = rankCards(cards.filter((c) => !c.stale), inputs.spend, { method: "net", income, travel: inputs.travel }).find((r) => r.eligible);
  if (!top) return empty;

  const currentCard = cards.find((c) => c.id === inputs.currentCard) ?? null;
  if (inputs.currentCard !== "none" && !currentCard) return empty;
  const currentNet = currentCard ? calcCardValue(currentCard, inputs.spend, inputs.travel).netAnnual : 0;
  const gap = Math.max(0, top.value.netAnnual - currentNet);

  return {
    id: "cards",
    counted: true,
    amount: round(gap),
    current: { name: currentCard ? `${currentCard.issuer} ${currentCard.name}` : null, netAnnual: round(currentNet) },
    best: {
      id: top.card.id,
      issuer: top.card.issuer,
      name: top.card.name,
      netAnnual: round(top.value.netAnnual),
      sourceUrl: top.card.sourceUrl,
      checkedOn: top.card.checkedOn,
    },
    preTax: round(preTaxEquivalent(gap, marginalRate)),
    marginalRate,
  };
}

export function rrspPart(inputs: CheckInputs): RrspPart {
  const income = nonNeg(inputs.income);
  const contribution = Math.min(nonNeg(inputs.rrsp), income);
  if (income === 0 || contribution === 0) {
    return { id: "rrsp", counted: false, amount: 0, contribution: 0, taxWithout: 0, taxWith: 0 };
  }
  const taxWithout = taxOn(inputs.province, income, 0);
  const taxWith = taxOn(inputs.province, income, contribution);
  return {
    id: "rrsp",
    counted: true,
    amount: round(Math.max(0, taxWithout - taxWith)),
    contribution: round(contribution),
    taxWithout: round(taxWithout),
    taxWith: round(taxWith),
  };
}

export function runMoneyCheck(inputs: CheckInputs, cards: Card[]): CheckResult {
  const cardsResult = cardPart(inputs, cards);
  const rrspResult = rrspPart(inputs);
  return {
    total: (cardsResult.counted ? cardsResult.amount : 0) + (rrspResult.counted ? rrspResult.amount : 0),
    parts: [cardsResult, rrspResult],
  };
}
