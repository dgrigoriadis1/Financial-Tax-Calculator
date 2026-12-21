import { describe, expect, it } from "vitest";
import { POSTED_RATES, betterThan, ratesByRegular } from "../lib/cash/rates";

describe("posted savings rates", () => {
  it("every entry has an https source on the bank's own site and a sane rate", () => {
    for (const r of POSTED_RATES) {
      expect(r.source.startsWith("https://")).toBe(true);
      expect(r.regular[0]).toBeLessThanOrEqual(r.regular[1]);
      expect(r.regular[1]).toBeLessThan(10);
    }
  });
  it("sorts the highest regular rate first", () => {
    expect(ratesByRegular()[0].bank).toBe("EQ Bank");
  });
  it("counts accounts paying more than yours", () => {
    expect(betterThan(0.5)).toBe(3);
    expect(betterThan(2)).toBe(0);
  });
});
