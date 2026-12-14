import { describe, expect, it } from "vitest";
import fixtures from "./fixtures/legacy-parity.json";
import {
  EMPTY_INPUTS,
  applyBrackets,
  calculateTax,
  federalBasicPersonalAmount,
  provincialSurtax,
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

describe("legacy parity: income side still matches the original calculator", () => {
  // Tax figures intentionally differ from the original since the basic
  // personal amount fix (Dec 14, 2026): see docs/STATUS.md. Income,
  // deductions and refundable credits are untouched, so they must still match.
  for (const f of fixtures as Fixture[]) {
    it(f.name, () => {
      const r = calculateTax(build(f.inputs));
      expect(r.taxableIncome).toBeCloseTo(f.expected.taxableIncome, 6);
      expect(r.totalIncome).toBeCloseTo(f.expected.totalIncome, 6);
      expect(r.provincial.refundableCredits).toBeCloseTo(f.expected.provRefundable, 6);
      if (f.expected.totalIncome === 0) {
        expect(r.totalTax).toBeCloseTo(f.expected.totalTax, 6);
      }
    });
  }
});

describe("basic personal amount is a credit at the lowest rate (CRA line 30000, 2025)", () => {
  it("leaves federal tax unchanged inside the first bracket", () => {
    // $40,000: (40,000 - 16,129) x 14.5% = 16,129 credit on 40,000 x 14.5%.
    const r = calculateTax(build({ province: "ON", employment: 40000 }));
    expect(r.federal.tax).toBeCloseTo(40000 * 0.145 - 16129 * 0.145, 6);
  });

  it("no longer shifts the brackets for income above the first bracket", () => {
    // $120,000 in Ontario, no other credits:
    // 57,375 x 14.5% + 57,375 x 20.5% + 5,250 x 26% = 21,446.25 gross,
    // minus 16,129 x 14.5% = 2,338.705 -> 19,107.545.
    const r = calculateTax(build({ province: "ON", employment: 120000 }));
    expect(r.federal.grossTax).toBeCloseTo(21446.25, 6);
    expect(r.federal.tax).toBeCloseTo(19107.545, 6);
  });

  it("reduces the federal amount between $177,882 and $253,414", () => {
    expect(federalBasicPersonalAmount(100000)).toBe(16129);
    expect(federalBasicPersonalAmount(177882)).toBe(16129);
    expect(federalBasicPersonalAmount((177882 + 253414) / 2)).toBeCloseTo(15333.5, 6);
    expect(federalBasicPersonalAmount(253414)).toBe(14538);
    expect(federalBasicPersonalAmount(400000)).toBe(14538);
    expect(calculateTax(build({ province: "BC", employment: 400000 })).federalBPA).toBe(14538);
  });

  it("applies the provincial amount as a credit at the province's lowest rate", () => {
    for (const province of PROVINCE_CODES) {
      const p = PROVINCES[province];
      const r = calculateTax(build({ province, employment: 30000 }));
      expect(r.provincial.credits).toBeCloseTo(p.provBPA * p.provCreditRate, 6);
      expect(p.provCreditRate).toBe(p.provBrackets[0][1]);
    }
  });

  it("owes nothing on income below the basic personal amounts", () => {
    for (const province of PROVINCE_CODES) {
      const r = calculateTax(build({ province, employment: 8000 }));
      expect(r.federal.tax).toBe(0);
      expect(r.provincial.tax).toBe(0);
    }
  });

  it("works out Ontario and PEI surtax after credits", () => {
    for (const province of ["ON", "PE"] as const) {
      const r = calculateTax(build({ province, employment: 250000, donations: 5000 }));
      const afterCredits = r.provincial.grossTax - r.provincial.credits;
      expect(r.provincial.tax).toBeCloseTo(afterCredits + provincialSurtax(afterCredits, province), 6);
      expect(provincialSurtax(afterCredits, province)).toBeGreaterThan(0);
    }
    expect(provincialSurtax(5000, "ON")).toBe(0);
    expect(provincialSurtax(6000, "ON")).toBeCloseTo(137, 6);
    expect(provincialSurtax(99999, "AB")).toBe(0);
  });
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
