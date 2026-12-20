import { describe, expect, it } from "vitest";
import { breakEven, cppFactor, cppMonthly, cppTotal, oasMonthly, oasRecovery, oasShare, oasTotal, timingTable } from "../lib/pensions/engine";

describe("CPP start age", () => {
  it("drops 36% at 60 and rises 42% at 70 (Canada.ca)", () => {
    expect(cppFactor(60)).toBeCloseTo(0.64, 10);
    expect(cppFactor(65)).toBe(1);
    expect(cppFactor(70)).toBeCloseTo(1.42, 10);
    expect(cppFactor(55)).toBeCloseTo(0.64, 10);
  });
  it("works from the statement amount at 65", () => {
    expect(cppMonthly(1000, 60)).toBe(640);
    expect(cppMonthly(1000, 70)).toBe(1420);
  });
  it("starting at 70 pays back starting at 65 by about 82", () => {
    const total = (s: number, u: number) => cppTotal(1000, s, u);
    expect(breakEven(total, 65, 70)).toBe(82);
  });
});

describe("OAS", () => {
  it("is $762.50 at 65, $1,037 at 70 and 10% more from 75 (Oct to Dec 2026)", () => {
    expect(oasMonthly(65, 40)).toBe(762.5);
    expect(oasMonthly(70, 40)).toBe(1037);
    expect(oasMonthly(65, 40, 75)).toBe(838.75);
  });
  it("is partial under 40 years in Canada and nothing under 10", () => {
    expect(oasShare(20)).toBe(0.5);
    expect(oasShare(9)).toBe(0);
    expect(oasMonthly(65, 20)).toBe(381.25);
  });
  it("recovery tax is 15% above $93,454, never more than the pension", () => {
    expect(oasRecovery(100000, 9150)).toBe(981.9);
    expect(oasRecovery(300000, 9150)).toBe(9150);
    expect(oasRecovery(50000, 9150)).toBe(0);
  });
  it("a high income gets no OAS after the recovery tax", () => {
    expect(oasTotal(65, 40, 75, 200000)).toBe(0);
    expect(oasTotal(65, 40, 66, 0)).toBe(9150);
  });
});

describe("timing table", () => {
  it("has 11 start ages and picks a later start for a long life", () => {
    const r = timingTable({ cppAt65: 1000, yearsInCanada: 40, otherIncome: 20000, untilAge: 95 });
    expect(r.rows).toHaveLength(11);
    expect(r.best).toBe(70);
  });
  it("picks an early start for a short horizon", () => {
    const r = timingTable({ cppAt65: 1000, yearsInCanada: 40, otherIncome: 20000, untilAge: 72 });
    expect(r.best).toBeLessThanOrEqual(62);
  });
});
