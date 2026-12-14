import { describe, expect, it } from "vitest";
import fixtures from "./fixtures/legacy-parity.json";
import {
  EMPTY_INPUTS,
  applyBrackets,
  calculateTax,
  marginalRates,
  type TaxInputs,
} from "../lib/tax/engine";
import { PROVINCE_CODES, PROVINCES } from "../lib/tax/provinces";

type Fixture = { name: string; inputs: Partial<TaxInputs>; expected: Record<string, number> };

const build = (partial: Partial<TaxInputs>): TaxInputs => ({
  ...EMPTY_INPUTS,
  ...partial,
  provCredits: { ...(partial.provCredits ?? {}) },
});

describe("legacy parity: the port matches the original calculator exactly", () => {
  for (const f of fixtures as Fixture[]) {
    it(f.name, () => {
      const r = calculateTax(build(f.inputs));
      expect(r.totalTax).toBeCloseTo(f.expected.totalTax, 6);
      expect(r.federal.tax).toBeCloseTo(f.expected.fedTax, 6);
      expect(r.provincial.tax).toBeCloseTo(f.expected.pTax, 6);
      expect(r.federal.balance).toBeCloseTo(f.expected.fedBalance, 6);
      expect(r.provincial.balance).toBeCloseTo(f.expected.provBalance, 6);
      expect(r.combinedBalance).toBeCloseTo(f.expected.combinedBalance, 6);
      expect(r.taxableIncome).toBeCloseTo(f.expected.taxableIncome, 6);
      expect(r.totalIncome).toBeCloseTo(f.expected.totalIncome, 6);
      expect(r.effectiveRate).toBeCloseTo(f.expected.effectiveRate, 6);
      expect(r.provincial.refundableCredits).toBeCloseTo(f.expected.provRefundable, 6);
    });
  }
});

describe("engine invariants", () => {
  it("applies brackets slice by slice", () => {
    expect(applyBrackets(100, [[50, 0.1], [Infinity, 0.2]])).toBeCloseTo(15);
    expect(applyBrackets(-5, [[Infinity, 0.5]])).toBe(0);
  });

  it("ignores negative and non-numeric inputs", () => {
    const r = calculateTax(build({ employment: -50000, rrsp: Number.NaN }));
    expect(r.totalIncome).toBe(0);
    expect(r.totalTax).toBe(0);
  });

  it("never returns negative tax, for every province", () => {
    for (const province of PROVINCE_CODES) {
      const r = calculateTax(build({ province, employment: 5000, donations: 50000, tuition: 20000 }));
      expect(r.federal.tax).toBeGreaterThanOrEqual(0);
      expect(r.provincial.tax).toBeGreaterThanOrEqual(0);
    }
  });

  it("tax rises with income, for every province", () => {
    for (const province of PROVINCE_CODES) {
      let last = -1;
      for (const employment of [0, 20000, 50000, 90000, 150000, 250000, 500000]) {
        const t = calculateTax(build({ province, employment })).totalTax;
        expect(t).toBeGreaterThanOrEqual(last);
        last = t;
      }
    }
  });

  it("only Québec gets the federal abatement", () => {
    for (const province of PROVINCE_CODES) {
      expect(PROVINCES[province].abatement > 0).toBe(province === "QC");
    }
  });

  it("reports combined marginal rates within a sane range", () => {
    for (const province of PROVINCE_CODES) {
      const { combined } = marginalRates(120000, province);
      expect(combined).toBeGreaterThan(0.2);
      expect(combined).toBeLessThan(0.6);
    }
  });
});
