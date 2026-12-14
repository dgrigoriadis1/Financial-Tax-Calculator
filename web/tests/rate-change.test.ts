import { describe, expect, it } from "vitest";
import { RATE_CHANGE, rateChangeCost } from "../lib/rates/prime";
import { parseProfile } from "../lib/profile/schema";

describe("rate change cost", () => {
  // Bank of Canada Dec 9, 2026: +0.25 to 2.75%. National Bank prime 4.95% from Dec 10.
  it("holds the latest official figures", () => {
    expect(RATE_CHANGE.policyRate).toBe(2.75);
    expect(RATE_CHANGE.change).toBe(0.25);
    expect(RATE_CHANGE.prime).toBe(4.95);
  });

  it("works out the extra interest a year and a month", () => {
    expect(rateChangeCost(400000)).toEqual({ yearly: 1000, monthly: 83.33 });
    expect(rateChangeCost(10000)).toEqual({ yearly: 25, monthly: 2.08 });
    expect(rateChangeCost(-5)).toEqual({ yearly: 0, monthly: 0 });
    expect(rateChangeCost(10000, -0.5).yearly).toBe(-50);
  });

  it("keeps the balance in the profile", () => {
    expect(parseProfile({ variableDebt: "250000" }).variableDebt).toBe(250000);
    expect(parseProfile({ variableDebt: -1 }).variableDebt).toBe(0);
  });
});
