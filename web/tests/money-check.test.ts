import { describe, expect, it } from "vitest";
import { calcCardValue, type Card } from "../lib/cards/engine";
import { cardPart, rrspPart, runMoneyCheck, type CheckInputs } from "../lib/check/engine";
import { EMPTY_INPUTS, calculateTax, marginalRates } from "../lib/tax/engine";

// Test cards only: made-up figures, not real products.
const good: Card = {
  id: "test-good",
  issuer: "Test Bank",
  name: "Good Card",
  kind: "cashback",
  annualFee: 0,
  fxFeePct: 0,
  earn: { grocery: { rate: 4 }, other: { rate: 1 } },
  perks: [],
  sourceUrl: "https://example.test/good",
  checkedOn: "2026-12-14",
};
const weak: Card = { ...good, id: "test-weak", name: "Weak Card", earn: { other: { rate: 0.5 } } };
const premium: Card = { ...good, id: "test-premium", name: "Premium Card", incomePersonal: 200000, earn: { grocery: { rate: 10 }, other: { rate: 5 } } };
const cards = [weak, good, premium];

const base: CheckInputs = { province: "ON", income: 80000, rrsp: 0, spend: { grocery: 600, other: 1000 }, currentCard: "test-weak", travel: "no" };

describe("money check: card gap", () => {
  it("is the best eligible card's yearly value minus your card's", () => {
    const p = cardPart(base, cards);
    const best = calcCardValue(good, base.spend, "no").netAnnual;
    const mine = calcCardValue(weak, base.spend, "no").netAnnual;
    expect(p.counted).toBe(true);
    expect(p.best?.id).toBe("test-good"); // premium needs $200k income
    expect(p.amount).toBe(Math.round(best - mine));
  });

  it("counts a card without rewards as zero", () => {
    const p = cardPart({ ...base, currentCard: "none" }, cards);
    expect(p.amount).toBe(Math.round(calcCardValue(good, base.spend, "no").netAnnual));
  });

  it("is zero when you already hold the best card", () => {
    expect(cardPart({ ...base, currentCard: "test-good" }, cards).amount).toBe(0);
  });

  it("is left out when your card isn't in Anna yet, or you gave no spending", () => {
    expect(cardPart({ ...base, currentCard: "other" }, cards).counted).toBe(false);
    expect(cardPart({ ...base, spend: {} }, cards).counted).toBe(false);
  });

  it("shows the gap as pre-tax salary at your combined marginal rate", () => {
    const p = cardPart(base, cards);
    const rate = marginalRates(80000, "ON").combined;
    expect(Math.abs(p.preTax - p.amount / (1 - rate))).toBeLessThanOrEqual(1);
    expect(p.preTax).toBeGreaterThan(p.amount);
  });
});

describe("money check: RRSP", () => {
  it("is the tax difference with and without the contribution", () => {
    const p = rrspPart({ ...base, rrsp: 5000 });
    const without = calculateTax({ ...EMPTY_INPUTS, province: "ON", employment: 80000 }).totalTax;
    const withIt = calculateTax({ ...EMPTY_INPUTS, province: "ON", employment: 80000, rrsp: 5000 }).totalTax;
    expect(p.counted).toBe(true);
    expect(p.amount).toBe(Math.round(without - withIt));
    expect(p.amount).toBeGreaterThan(0);
  });

  it("can't contribute more than you earn, and needs an amount", () => {
    expect(rrspPart({ ...base, income: 3000, rrsp: 10000 }).contribution).toBe(3000);
    expect(rrspPart(base).counted).toBe(false);
  });
});

describe("money check: total", () => {
  it("adds the parts that count", () => {
    const r = runMoneyCheck({ ...base, rrsp: 5000 }, cards);
    expect(r.total).toBe(r.parts[0].amount + r.parts[1].amount);
    const noCard = runMoneyCheck({ ...base, rrsp: 5000, currentCard: "other" }, cards);
    expect(noCard.total).toBe(noCard.parts[1].amount);
  });
});

describe("stale cards", () => {
  it("never become the best card in the money check", () => {
    const fresh = cardPart(base, cards);
    expect(fresh.best).not.toBeNull();
    const topId = fresh.best!.id;
    const marked = cards.map((c) => (c.id === topId ? { ...c, stale: true } : c));
    const p = cardPart(base, marked);
    expect(p.best?.id).not.toBe(topId);
  });
});
