import { describe, expect, it } from "vitest";
import { BROKERAGES, compareFx, rateFor, yearlyFxCost } from "../lib/fx/engine";

const tiers = (id: string) => BROKERAGES.find((b) => b.id === id)!.tiers;

describe("currency conversion cost", () => {
  it("picks the tier for the conversion size", () => {
    expect(rateFor(tiers("rbc"), 5000)).toBe(1.6);
    expect(rateFor(tiers("rbc"), 25000)).toBe(1.1);
    expect(rateFor(tiers("wealthsimpleUsd"), 150000)).toBe(0);
    expect(rateFor(tiers("nbdb"), 300000)).toBe(0.9);
  });
  it("costs the yearly amount at the per-conversion rate", () => {
    expect(yearlyFxCost(tiers("wealthsimpleCad"), 12000, 1000)).toBe(180);
    expect(yearlyFxCost(tiers("wealthsimpleUsd"), 12000, 12000)).toBe(120);
  });
  it("lists cheapest first and includes the person's own rate", () => {
    const r = compareFx(12000, 1000, 0.2);
    expect(r[0].id).toBe("own");
    expect(r[0].cost).toBe(24);
    expect(r.map((x) => x.cost)).toEqual([...r.map((x) => x.cost)].sort((a, b) => a - b));
  });
});
