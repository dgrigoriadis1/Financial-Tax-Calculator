import { describe, expect, it } from "vitest";
import {
  calcCardValue,
  daysSince,
  isStale,
  offerCounts,
  perkWeight,
  preTaxEquivalent,
  projectValue,
  rankCards,
  type Card,
} from "../lib/cards/engine";

// Test cards only: made-up figures, not real products.
const pointsCard: Card = {
  id: "test-points",
  issuer: "Test Bank",
  name: "Points Card",
  kind: "points",
  annualFee: 120,
  incomePersonal: 60000,
  fxFeePct: 2.5,
  centsPerPoint: 1,
  earn: { grocery: { rate: 5, monthlyCap: 500 }, dining: { rate: 3 }, other: { rate: 1 } },
  welcomePoints: 20000,
  welcomeMinSpend: 3000,
  welcomeMonths: 3,
  perks: [
    { label: "Travel insurance", estValue: 50, condition: "travel" },
    { label: "Phone insurance", estValue: 20, condition: "always" },
  ],
  sourceUrl: "https://example.test/points",
  checkedOn: "2026-12-14",
};
const cashCard: Card = {
  id: "test-cash",
  issuer: "Test Bank",
  name: "Cash Card",
  kind: "cashback",
  annualFee: 0,
  fxFeePct: 0,
  earn: { grocery: { rate: 2 }, other: { rate: 0.5 } },
  welcomeCashback: 100,
  welcomeMinSpend: 10000,
  welcomeMonths: 3,
  perks: [],
  sourceUrl: "https://example.test/cash",
  checkedOn: "2026-12-14",
};

describe("card value", () => {
  it("applies category rates, caps and the base rate above the cap", () => {
    const v = calcCardValue(pointsCard, { grocery: 800, dining: 100 }, "no");
    // Grocery: 500 x 5% + 300 x 1% = 28 a month; dining 3 a month -> 31 x 12.
    expect(v.earn).toBeCloseTo(372, 6);
    expect(v.annualPoints).toBe(12 * (500 * 5 + 300 + 300));
  });

  it("charges the foreign transaction fee on foreign spending", () => {
    const v = calcCardValue(pointsCard, { foreign: 100 }, "no");
    expect(v.fxCost).toBeCloseTo(30, 6);
    expect(calcCardValue(cashCard, { foreign: 100 }, "no").fxCost).toBe(0);
  });

  it("counts a welcome bonus only if the minimum spend is reachable in time", () => {
    expect(calcCardValue(pointsCard, { grocery: 1000 }).welcomeValue).toBe(200);
    expect(calcCardValue(pointsCard, { grocery: 500 }).welcomeValue).toBe(0);
    expect(calcCardValue(cashCard, { grocery: 1000 }).welcomeReachable).toBe(false);
  });

  it("weighs perks by how likely you are to use them", () => {
    expect(perkWeight("travel", {}, "no")).toBe(0);
    expect(perkWeight("travel", {}, "sometimes")).toBe(0.5);
    expect(perkWeight("travel", { flights: 50 }, "no")).toBe(1);
    expect(calcCardValue(pointsCard, {}, "sometimes").perkValue).toBe(45);
  });

  it("nets the fee and adds the welcome bonus to the first year only", () => {
    const v = calcCardValue(pointsCard, { grocery: 1000 }, "no");
    expect(v.netAnnual).toBeCloseTo(v.earn + 20 - 120, 6);
    expect(v.firstYear).toBeCloseTo(v.netAnnual + 200, 6);
  });
});

describe("cards where you choose your categories", () => {
  it("gives the bonus rate to your highest-spend eligible categories", () => {
    const choose: Card = {
      ...cashCard,
      id: "test-choose",
      earn: { other: { rate: 0.5 } },
      chosenCategories: { count: 2, rate: 2, eligible: ["grocery", "gas", "dining"] },
    };
    // Grocery 500 and dining 300 get 2%; gas 100 and other 100 get 0.5%.
    const v = calcCardValue(choose, { grocery: 500, dining: 300, gas: 100, other: 100 }, "no");
    expect(v.earn).toBeCloseTo(12 * (800 * 0.02 + 200 * 0.005), 6);
  });
});

describe("ranking and projections", () => {
  it("ranks by net value, with cards above your income listed last", () => {
    const spend = { grocery: 1000, dining: 400 };
    expect(rankCards([cashCard, pointsCard], spend)[0].card.id).toBe("test-points");
    const low = rankCards([cashCard, pointsCard], spend, { income: 40000 });
    expect(low[0].card.id).toBe("test-cash");
    expect(low[1].eligible).toBe(false);
  });

  it("projects per quarter with the welcome bonus in the first one", () => {
    const v = calcCardValue(pointsCard, { grocery: 1000 }, "no");
    const p = projectValue(v, 12);
    expect(p.periods[0].net - p.periods[1].net).toBeCloseTo(200, 6);
    expect(p.total).toBeCloseTo(v.firstYear, 6);
  });

  it("converts rewards to the pre-tax income they're worth", () => {
    expect(preTaxEquivalent(100, 0.5)).toBe(200);
    expect(preTaxEquivalent(100, 1.2)).toBe(100);
  });
});

describe("shared yearly caps", () => {
  // Test card only: 4% on groceries and gas up to $20,000 a year combined, 1% after.
  const capped: Card = {
    id: "test-capped",
    issuer: "Test Bank",
    name: "Capped Card",
    kind: "cashback",
    annualFee: 0,
    fxFeePct: 0,
    earn: { grocery: { rate: 4 }, gas: { rate: 4 }, dining: { rate: 2 }, other: { rate: 1 } },
    perks: [],
    capGroups: [
      { categories: ["grocery", "gas"], annualCap: 20000 },
      { categories: ["grocery", "gas", "dining"], annualCap: 30000 },
    ],
    sourceUrl: "https://example.test/capped",
    checkedOn: "2026-12-14",
  };

  it("leaves earnings alone under the cap", () => {
    expect(calcCardValue(capped, { grocery: 1000, gas: 500 }, "no").earn).toBeCloseTo(18000 * 0.04, 6);
  });

  it("drops spending above a shared cap to the base rate", () => {
    // $30,000 a year on groceries and gas: $20,000 at 4%, $10,000 at 1%.
    expect(calcCardValue(capped, { grocery: 2000, gas: 500 }, "no").earn).toBeCloseTo(20000 * 0.04 + 10000 * 0.01, 6);
  });

  it("applies a wider cap after the narrow one", () => {
    // Groceries and gas $24,000 (capped to $20,000), dining $15,000: the
    // $30,000 total cap keeps 30/35 of the $35,000 boosted spending.
    const v = calcCardValue(capped, { grocery: 1500, gas: 500, dining: 1250 }, "no");
    const keep = 30000 / 35000;
    const expected = 20000 * keep * 0.04 + 15000 * keep * 0.02 + (4000 + 35000 * (1 - keep)) * 0.01;
    expect(v.earn).toBeCloseTo(expected, 6);
  });
});

describe("point value range (Dimitri, Dec 18, 2026: show the range for travel points)", () => {
  const travelCard: Card = { ...pointsCard, id: "test-travel", centsPerPoint: 1, centsPerPointHigh: 1.5 };
  const spend = { grocery: 0, dining: 0, other: 1000 };

  it("uses the low value by default", () => {
    const v = calcCardValue(travelCard, spend, "no");
    expect(v.earn).toBeCloseTo(12000 * 0.01, 6);
  });

  it("uses the high value when points go to flights, earn and welcome bonus alike", () => {
    const v = calcCardValue(travelCard, spend, "no", "high");
    expect(v.earn).toBeCloseTo(12000 * 0.015, 6);
    expect(v.welcomeValue).toBeCloseTo(20000 * 0.015, 6);
  });

  it("keeps a card without a range at its one value", () => {
    const v = calcCardValue(pointsCard, spend, "no", "high");
    expect(v.earn).toBeCloseTo(12000 * 0.01, 6);
  });

  it("passes the choice through ranking", () => {
    const [top] = rankCards([travelCard], spend, { travel: "no", pointValue: "high" });
    expect(top.value.earn).toBeCloseTo(12000 * 0.015, 6);
  });
});

describe("first-year fee rebate", () => {
  it("adds the waived fee back to the first-year value only", () => {
    const waived: Card = { ...pointsCard, id: "test-waived", firstYearFeeWaived: true };
    const spend = { grocery: 0, dining: 0, other: 1000 };
    const plain = calcCardValue(pointsCard, spend, "no");
    const v = calcCardValue(waived, spend, "no");
    expect(v.netAnnual).toBeCloseTo(plain.netAnnual, 6);
    expect(v.firstYear).toBeCloseTo(plain.firstYear + 120, 6);
  });
});

describe("days since a card was checked", () => {
  it("counts whole days between the check date and today", () => {
    expect(daysSince("2026-12-18", new Date("2026-12-18T15:00:00Z"))).toBe(0);
    expect(daysSince("2026-12-15", new Date("2026-12-18T15:00:00Z"))).toBe(3);
    expect(daysSince("2026-10-19", new Date("2026-12-18T15:00:00Z"))).toBe(60);
    // 04:00 UTC on Dec 18 is still Dec 17 in Toronto.
    expect(daysSince("2026-10-19", new Date("2026-12-18T04:00:00Z"))).toBe(59);
  });
  it("never goes below zero and ignores a bad date", () => {
    expect(daysSince("2026-12-20", new Date("2026-12-18T15:00:00Z"))).toBe(0);
    expect(daysSince("not a date", new Date("2026-12-18T15:00:00Z"))).toBeNull();
  });
});

describe("old data stops counting (data refresh plan, Dimitri said Start all three on Dec 18)", () => {
  const now = new Date("2026-12-18T17:00:00Z");
  it("drops an offer once its end date has passed", () => {
    expect(offerCounts("2026-12-17", "2026-12-18", now)).toBe(false);
    expect(offerCounts("2026-12-18", "2026-12-18", now)).toBe(true);
  });
  it("drops an offer with no end date once the card hasn't been checked for 30 days", () => {
    expect(offerCounts(null, "2026-11-18", now)).toBe(true); // 30 days
    expect(offerCounts(null, "2026-11-17", now)).toBe(false); // 31 days
  });
  it("keeps an offer with an end date to that date, however old the check", () => {
    expect(offerCounts("2027-03-31", "2026-09-01", now)).toBe(true);
  });
  it("marks a card stale after 60 days without a check", () => {
    expect(isStale("2026-10-19", now)).toBe(false); // 60 days
    expect(isStale("2026-10-18", now)).toBe(true); // 61 days
    expect(isStale("not a date", now)).toBe(true);
  });
});
