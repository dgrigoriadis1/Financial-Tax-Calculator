import { describe, expect, it } from "vitest";
import { EMPTY_INPUTS, calculateTax, quebecWorkPremium } from "../lib/tax/engine";
import { PROVINCES_BY_YEAR } from "../lib/tax/years";

describe("2026 credits checked against official pages", () => {
  // Finances Québec, 2026 parameters: up to $1,207.33, reduced above $12,808.
  it("uses the 2026 Québec work premium", () => {
    expect(quebecWorkPremium(12808, 12808, 2026)).toBeCloseTo(1207.33, 2);
    expect(quebecWorkPremium(12620, 12620, 2025)).toBeCloseTo(1185.52, 2);
  });

  // Manitoba: up to $625 for 2026, $575 for 2025.
  it("uses Manitoba's 2026 renters credit", () => {
    const base = { ...EMPTY_INPUTS, province: "MB" as const, employment: 30000, provCredits: { rent: 9000 } };
    const t25 = calculateTax(base);
    const t26 = calculateTax({ ...base, year: 2026 });
    expect(t25.provincial.refundableCredits).toBe(575);
    expect(t26.provincial.refundableCredits).toBe(625);
  });

  it("uses the 2026 medical thresholds published by Ontario, B.C., Saskatchewan and N.L.", () => {
    expect(PROVINCES_BY_YEAR[2026].ON.provMedicalThreshold).toBe(2940);
    expect(PROVINCES_BY_YEAR[2026].BC.provMedicalThreshold).toBe(2748);
    expect(PROVINCES_BY_YEAR[2026].SK.provMedicalThreshold).toBe(2735);
    expect(PROVINCES_BY_YEAR[2026].NL.provMedicalThreshold).toBe(2437);
    expect(PROVINCES_BY_YEAR[2027].ON.provMedicalThreshold).toBe(2940);
  });
});
