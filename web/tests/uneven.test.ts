import { describe, expect, it } from "vitest";
import { unevenIncome } from "../lib/budget/uneven";
import { buildPlan, hasPay } from "../lib/budget/engine";
import { EMPTY_BUDGET, parseBudget } from "../lib/budget/schema";
import { EMPTY_INPUTS, calculateTax } from "../lib/tax/engine";

describe("uneven income for the self-employed", () => {
  it("sets aside the tax and both halves of CPP on business income", () => {
    const r = unevenIncome("ON", 0, 60000);
    const t = calculateTax({ ...EMPTY_INPUTS, province: "ON", year: 2026, seRevenue: 60000 });
    expect(r.owing).toBeCloseTo(t.totalTax + t.sePension + t.sePension2, 2);
    expect(r.setAsideShare).toBeGreaterThan(0.15);
    expect(r.setAsideShare).toBeLessThan(0.4);
    expect(r.steadyMonthly).toBeCloseTo((60000 - r.owing) / 12, 2);
    expect(r.instalmentsLikely).toBe(true);
  });

  it("taxes business income on top of a salary, so the share is higher", () => {
    const alone = unevenIncome("ON", 0, 20000);
    const onTop = unevenIncome("ON", 90000, 20000);
    expect(onTop.setAsideShare).toBeGreaterThan(alone.setAsideShare);
  });

  it("uses the Québec instalment limit on federal tax only", () => {
    expect(unevenIncome("QC", 0, 15000).instalmentsLikely).toBe(false);
    expect(unevenIncome("QC", 0, 80000).instalmentsLikely).toBe(true);
    expect(unevenIncome("QC", 0, 0)).toEqual({ yearlyNet: 0, owing: 0, setAsideShare: 0, steadyMonthly: 0, instalmentsLikely: false });
  });

  it("gives the budget steady pay without a salary", () => {
    const budget = { ...EMPTY_BUDGET, selfEmployedNet: 60000 };
    expect(hasPay(0, budget)).toBe(true);
    const plan = buildPlan({ province: "ON", income: 0, spend: {}, budget }, "2026-12-14");
    expect(plan.months[1].pay).toBeCloseTo(unevenIncome("ON", 0, 60000).steadyMonthly, 0);
    expect(parseBudget({ selfEmployedNet: "-4" }).selfEmployedNet).toBe(0);
  });
});
