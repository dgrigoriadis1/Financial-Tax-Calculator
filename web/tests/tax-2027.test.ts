import { describe, expect, it } from "vitest";
import { federalBasicPersonalAmount, federalTax, provincialSurtax, provincialTax } from "../lib/tax/engine";
import { takeHome } from "../lib/budget/takehome";
import { buildPlan } from "../lib/budget/engine";
import { EMPTY_BUDGET } from "../lib/budget/schema";
import { taxYearFor } from "../lib/tax/years";

describe("2027 figures for take-home pay", () => {
  // CRA indexation page and T4127 124th edition (Jan 1, 2027).
  it("uses 2027 federal and provincial figures", () => {
    expect(federalTax(60044, 2027)).toBeCloseTo(60044 * 0.14, 2);
    expect(federalBasicPersonalAmount(100000, 2027)).toBe(16879);
    expect(provincialTax(60000, "ON", 2027)).toBeCloseTo(55023 * 0.0505 + (60000 - 55023) * 0.0915, 2);
    expect(provincialSurtax(6000, "ON", 2027)).toBeCloseTo((6000 - 5940) * 0.2, 2);
    expect(provincialTax(60000, "QC", 2027)).toBeCloseTo(56055 * 0.14 + (60000 - 56055) * 0.19, 2);
  });

  it("uses the lower 2027 CPP rate, the new ceilings and Québec's 2027 payroll figures", () => {
    const on = takeHome("ON", 100000, 2027);
    expect(on.pension).toBeCloseTo(4209, 2);
    expect(on.pension2).toBeCloseTo(428, 2);
    expect(on.ei).toBeCloseTo(1161.12, 2);
    const qc = takeHome("QC", 60000, 2027);
    expect(qc.pension).toBeCloseTo((60000 - 3500) * 0.063, 2);
    expect(qc.ei).toBeCloseTo(60000 * 0.0129, 2);
    expect(qc.qpip).toBeCloseTo(60000 * 0.0043, 2);
  });

  it("picks each month's tax year in the budget", () => {
    expect(taxYearFor("2026-12")).toBe(2026);
    expect(taxYearFor("2027-03")).toBe(2027);
    expect(taxYearFor("2029-01")).toBe(2027);
    expect(taxYearFor("2020-01")).toBe(2025);
    const plan = buildPlan({ province: "ON", income: 80000, spend: {}, budget: EMPTY_BUDGET }, "2026-12-14");
    expect(plan.months[0].pay).toBeCloseTo(takeHome("ON", 80000, 2026).net / 12, 6);
    expect(plan.months[1].pay).toBeCloseTo(takeHome("ON", 80000, 2027).net / 12, 6);
  });
});
