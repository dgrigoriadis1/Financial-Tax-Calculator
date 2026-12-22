import { describe, expect, it } from "vitest";
import { EMPTY_INPUTS, calculateTax, quebecWorkPremium } from "../lib/tax/engine";
import { PROVINCES_BY_YEAR } from "../lib/tax/years";

describe("2026 credits checked against official pages", () => {
  // Finances Québec, 2026 parameters: up to $1,207.33, reduced above $12,808.
  it("uses the 2026 Québec work premium", () => {
    expect(quebecWorkPremium(12808, 12808, 2026)).toBeCloseTo(1207.33, 2);
    expect(quebecWorkPremium(12620, 12620, 2025)).toBeCloseTo(1185.52, 2);
  });

  // Finances Québec, 2027 parameters (Table 3, read Dec 22, 2026): up to
  // $1,244.91, reduced above $13,132; it no longer carries the 2026 figures.
  it("uses the 2027 Québec work premium", () => {
    expect(quebecWorkPremium(13132, 13132, 2027)).toBeCloseTo(1244.91, 2);
    expect(quebecWorkPremium(13132, 14132, 2027)).toBeCloseTo(1244.91 - 100, 2);
    expect(quebecWorkPremium(2400, 2400, 2027)).toBe(0);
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

describe("Alberta medical expense threshold", () => {
  // CRA AB428 2025: whichever is less, $2,884 or 3% of net income; up 2% a year after.
  it("caps the threshold for higher incomes", () => {
    expect(PROVINCES_BY_YEAR[2025].AB.provMedicalThreshold).toBe(2884);
    expect(PROVINCES_BY_YEAR[2026].AB.provMedicalThreshold).toBe(2942);
    expect(PROVINCES_BY_YEAR[2027].AB.provMedicalThreshold).toBe(3001);
  });

  it("gives a high earner the credit above $2,884, not above 3% of income", () => {
    const base = { ...EMPTY_INPUTS, province: "AB" as const, employment: 200000 };
    const without = calculateTax(base);
    const withMedical = calculateTax({ ...base, medical: 5000 });
    // Alberta part: (5,000 - 2,884) x 8%.
    const albertaDrop = withMedical.provincial.credits - without.provincial.credits;
    expect(albertaDrop).toBeCloseTo((5000 - 2884) * 0.08, 0);
  });
});

describe("New Brunswick medical expense threshold", () => {
  // CRA NB428 2025, line 43: whichever is less, $2,798 or 3% of net income.
  // 2026 and 2027 are indexed like New Brunswick's brackets (2.0%, then 2.6%).
  it("caps the threshold for higher incomes", () => {
    expect(PROVINCES_BY_YEAR[2025].NB.provMedicalThreshold).toBe(2798);
    expect(PROVINCES_BY_YEAR[2026].NB.provMedicalThreshold).toBe(2854);
    expect(PROVINCES_BY_YEAR[2027].NB.provMedicalThreshold).toBe(2928);
  });

  it("gives a high earner the credit above $2,798, not above 3% of income", () => {
    const base = { ...EMPTY_INPUTS, province: "NB" as const, employment: 150000 };
    const without = calculateTax(base);
    const withMedical = calculateTax({ ...base, medical: 5000 });
    // New Brunswick part: (5,000 - 2,798) x 9.4%.
    expect(withMedical.provincial.credits - without.provincial.credits).toBeCloseTo((5000 - 2798) * 0.094, 0);
  });
});
