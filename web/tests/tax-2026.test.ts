import { describe, expect, it } from "vitest";
import { EMPTY_INPUTS, calculateTax, federalBasicPersonalAmount, federalTax, provincialSurtax, provincialTax } from "../lib/tax/engine";
import { takeHome } from "../lib/budget/takehome";
import { FEDERAL_BY_YEAR, PROVINCES_BY_YEAR } from "../lib/tax/years";
import { taxInputsSchema } from "../lib/tax/schema";

describe("2026 tax year", () => {
  // CRA indexation page (modified 2026-11-26): brackets from $58,523, BPA $16,452 down to $14,829.
  it("uses the 2026 federal brackets and basic personal amount", () => {
    expect(federalTax(58523, 2026)).toBeCloseTo(58523 * 0.14, 2);
    expect(federalTax(60000, 2026)).toBeCloseTo(58523 * 0.14 + (60000 - 58523) * 0.205, 2);
    expect(federalBasicPersonalAmount(100000, 2026)).toBe(16452);
    expect(federalBasicPersonalAmount(300000, 2026)).toBe(14829);
    expect(FEDERAL_BY_YEAR[2026].canadaEmploymentAmount).toBe(1501);
  });

  // T4127, 123rd edition: Ontario from $53,891 at 9.15%; surtax above $5,818 and $7,446.
  it("uses 2026 provincial brackets and Ontario's 2026 surtax", () => {
    expect(provincialTax(60000, "ON", 2026)).toBeCloseTo(53891 * 0.0505 + (60000 - 53891) * 0.0915, 2);
    expect(provincialSurtax(6000, "ON", 2026)).toBeCloseTo((6000 - 5818) * 0.2, 2);
    expect(provincialTax(60000, "QC", 2026)).toBeCloseTo(54345 * 0.14 + (60000 - 54345) * 0.19, 2);
    expect(PROVINCES_BY_YEAR[2026].BC.provCreditRate).toBe(0.056);
    expect(PROVINCES_BY_YEAR[2026].PE.topProvRate).toBe(0.2);
  });

  it("uses 2026 CPP, EI and Québec payroll figures for take-home pay", () => {
    const on = takeHome("ON", 90000, 2026);
    expect(on.pension).toBeCloseTo(4230.45, 2);
    expect(on.pension2).toBeCloseTo((85000 - 74600) * 0.04, 2);
    expect(on.ei).toBeCloseTo(1123.07, 2);
    const qc = takeHome("QC", 50000, 2026);
    expect(qc.pension).toBeCloseTo((50000 - 3500) * 0.063, 2);
    expect(qc.ei).toBeCloseTo(50000 * 0.013, 2);
    expect(qc.qpip).toBeCloseTo(50000 * 0.0043, 2);
    expect(takeHome("ON", 90000).year).toBe(2026);
  });

  it("gives a lower tax at the same income in 2026 than 2025 (lower first rate, indexed amounts)", () => {
    const a = calculateTax({ ...EMPTY_INPUTS, province: "ON", employment: 70000 });
    const b = calculateTax({ ...EMPTY_INPUTS, province: "ON", year: 2026, employment: 70000 });
    expect(a.year).toBe(2025);
    expect(b.year).toBe(2026);
    expect(b.totalTax).toBeLessThan(a.totalTax);
  });

  it("accepts a known year when saving and refuses others", () => {
    expect(taxInputsSchema.safeParse({ province: "ON", year: 2026 }).success).toBe(true);
    expect(taxInputsSchema.safeParse({ province: "ON", year: 2031 }).success).toBe(false);
  });
});
