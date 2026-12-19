import { describe, expect, it } from "vitest";
import { idleCashCost, paychequePerks } from "../lib/cash/engine";

describe("money in the wrong bucket", () => {
  it("costs $175 a year for $10,000 at 1.25% instead of 3.00%", () => {
    const r = idleCashCost({ balance: 10000, chequingRate: 1.25, savingsRate: 3 }, "ON", 60000)!;
    expect(r.yearly).toBe(175);
    // Ontario at $60,000: federal 20.5% + Ontario 9.15% = 29.65%.
    expect(r.marginalRate).toBeCloseTo(0.2965, 4);
    expect(r.afterTax).toBe(123.11);
  });

  it("finds nothing when savings pays no more, or there's no balance", () => {
    expect(idleCashCost({ balance: 10000, chequingRate: 2, savingsRate: 2 }, "ON", 60000)).toBeNull();
    expect(idleCashCost({ balance: 0, chequingRate: 0, savingsRate: 3 }, "ON", 60000)).toBeNull();
  });

  it("gives the before-tax figure as after tax with no income entered", () => {
    expect(idleCashCost({ balance: 5000, chequingRate: 0, savingsRate: 2.5 }, "QC", 0)).toEqual({ yearly: 125, afterTax: 125, marginalRate: 0 });
  });
});

describe("where your paycheque lands", () => {
  it("reaches both perks by splitting $6,500 a month", () => {
    const r = paychequePerks(6500);
    expect(r.perks.every((p) => p.reaches)).toBe(true);
    expect(r.together).toEqual(["wealthsimplePremium", "eqBonusRate"]);
  });

  it("reaches one at a time with $4,500, and says how far the other is", () => {
    const r = paychequePerks(4500);
    expect(r.together).toEqual(["wealthsimplePremium"]);
    expect(r.perks.find((p) => p.perk.id === "eqBonusRate")!.reaches).toBe(true);
  });

  it("shows the gap with $1,800 a month", () => {
    const r = paychequePerks(1800);
    expect(r.together).toEqual([]);
    expect(r.perks.find((p) => p.perk.id === "eqBonusRate")!.short).toBe(200);
    expect(r.perks.find((p) => p.perk.id === "wealthsimplePremium")!.short).toBe(2200);
  });
});
