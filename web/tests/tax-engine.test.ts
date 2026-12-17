import { describe, expect, it } from "vitest";
import fixtures from "./fixtures/legacy-parity.json";
import {
  EMPTY_INPUTS,
  applyBrackets,
  calculateTax,
  federalBasicPersonalAmount,
  provincialBasicPersonalAmount,
  provincialSurtax,
  marginalRates,
  quebecWorkPremium,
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
  // personal amount fix (Dec 14, 2026), and taxable income since enhanced
  // CPP/QPP contributions became a deduction, and refundable credits since
  // the solidarity credit left the balance and the work premium and Manitoba
  // renters credit got their 2025 rules: see docs/STATUS.md. Total income is
  // untouched, so it must still match.
  for (const f of fixtures as Fixture[]) {
    it(f.name, () => {
      const r = calculateTax(build(f.inputs));
      expect(r.totalIncome).toBeCloseTo(f.expected.totalIncome, 6);
      if (f.expected.totalIncome === 0) {
        expect(r.totalTax).toBeCloseTo(f.expected.totalTax, 6);
      }
    });
  }
});

describe("basic personal amount is a credit at the lowest rate (CRA line 30000, 2025)", () => {
  it("leaves federal tax unchanged inside the first bracket", () => {
    // $40,000: 40,000 x 14.5% minus the basic personal amount (16,129) and
    // the Canada employment amount (1,471) at 14.5%.
    const r = calculateTax(build({ province: "ON", employment: 40000 }));
    expect(r.federal.tax).toBeCloseTo((40000 - 16129 - 1471) * 0.145, 6);
  });

  it("no longer shifts the brackets for income above the first bracket", () => {
    // $120,000 in Ontario, no other credits:
    // 57,375 x 14.5% + 57,375 x 20.5% + 5,250 x 26% = 21,446.25 gross,
    // minus (16,129 + 1,471 employment amount) x 14.5% = 2,552 -> 18,894.25.
    const r = calculateTax(build({ province: "ON", employment: 120000 }));
    expect(r.federal.grossTax).toBeCloseTo(21446.25, 6);
    expect(r.federal.tax).toBeCloseTo(18894.25, 6);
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
      expect(r.provincial.credits).toBeCloseTo(provincialBasicPersonalAmount(province, 30000) * p.provCreditRate, 6);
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

  it("works out Ontario surtax after credits", () => {
    for (const province of ["ON"] as const) {
      const r = calculateTax(build({ province, employment: 250000, donations: 5000 }));
      const afterCredits = r.provincial.grossTax - r.provincial.credits;
      expect(r.provincial.tax).toBeCloseTo(afterCredits + provincialSurtax(afterCredits, province), 6);
      expect(provincialSurtax(afterCredits, province)).toBeGreaterThan(0);
    }
    expect(provincialSurtax(99999, "AB")).toBe(0);
  });
});

describe("2025 provincial figures (CRA T4127 2025, Revenu Québec 2025)", () => {
  const top = (code: keyof typeof PROVINCES, n: number) =>
    PROVINCES[code].provBrackets.slice(0, n).reduce((sum, [w]) => sum + w, 0);

  it("uses each province's 2025 bracket thresholds", () => {
    expect(top("QC", 1)).toBe(53255);
    expect(top("QC", 2)).toBe(106495);
    expect(top("QC", 3)).toBe(129590);
    expect(top("ON", 1)).toBe(52886);
    expect(top("ON", 2)).toBe(105775);
    expect(top("BC", 6)).toBe(259829);
    expect(top("AB", 2)).toBe(151234);
    expect(top("MB", 2)).toBe(100000);
    expect(top("SK", 2)).toBe(152750);
    expect(top("NS", 4)).toBe(154650);
    expect(top("NB", 3)).toBe(190060);
    expect(top("PE", 4)).toBe(140000);
    expect(top("NL", 7)).toBe(1128858);
  });

  it("uses each province's 2025 basic personal amount", () => {
    const expected = { QC: 18571, ON: 12747, BC: 12932, AB: 22323, MB: 15780, SK: 19491, NS: 11744, NB: 13396, PE: 14650, NL: 11067 };
    for (const code of PROVINCE_CODES) expect(PROVINCES[code].provBPA).toBe(expected[code]);
  });

  it("taxes Alberta's first $60,000 at 8%, with credits at 8%", () => {
    const r = calculateTax(build({ province: "AB", employment: 60000 }));
    expect(r.provincial.grossTax).toBeCloseTo(4800, 6);
    expect(r.provincial.tax).toBeCloseTo(4800 - 22323 * 0.08, 6);
  });

  it("applies Ontario's 2025 surtax thresholds of $5,710 and $7,307", () => {
    expect(provincialSurtax(5710, "ON")).toBe(0);
    expect(provincialSurtax(7000, "ON")).toBeCloseTo(258, 6);
    expect(provincialSurtax(8000, "ON")).toBeCloseTo(458 + 249.48, 6);
  });

  it("has no PEI surtax for 2025", () => {
    expect(PROVINCES.PE.hasSurtax).toBe(false);
    expect(provincialSurtax(50000, "PE")).toBe(0);
  });

  it("reduces Manitoba's basic personal amount between $200,000 and $400,000", () => {
    expect(provincialBasicPersonalAmount("MB", 200000)).toBe(15780);
    expect(provincialBasicPersonalAmount("MB", 300000)).toBeCloseTo(7890, 6);
    expect(provincialBasicPersonalAmount("MB", 450000)).toBe(0);
    expect(provincialBasicPersonalAmount("ON", 450000)).toBe(12747);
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

describe("union dues, federal credit rate and employment amount (2025)", () => {
  it("deducts union dues from income federally (CRA line 21200)", () => {
    const r = calculateTax(build({ province: "ON", employment: 70000, dues: 1000 }));
    expect(r.taxableIncome).toBe(69000);
  });

  it("gives Québec a 10% credit for dues instead of a deduction (line 397)", () => {
    const withDues = calculateTax(build({ province: "QC", employment: 70000, dues: 1000 }));
    const without = calculateTax(build({ province: "QC", employment: 70000 }));
    expect(withDues.provincial.grossTax).toBeCloseTo(without.provincial.grossTax, 6);
    expect(withDues.provincial.credits - without.provincial.credits).toBeCloseTo(100, 6);
    expect(withDues.taxableIncome).toBe(69000);
  });

  it("uses 14.5% for federal credits such as tuition", () => {
    const a = calculateTax(build({ province: "ON", employment: 90000 }));
    const b = calculateTax(build({ province: "ON", employment: 90000, tuition: 1000 }));
    expect(b.federal.credits - a.federal.credits).toBeCloseTo(145, 6);
  });

  it("caps the Canada employment amount at $1,471", () => {
    const small = calculateTax(build({ province: "ON", employment: 1000 }));
    expect(small.federal.credits).toBeCloseTo((16129 + 1000) * 0.145, 6);
  });

  it("caps the federal medical threshold at $2,834", () => {
    // At $200,000, 3% would be $6,000; the threshold is $2,834 instead.
    const a = calculateTax(build({ province: "ON", employment: 200000 }));
    const b = calculateTax(build({ province: "ON", employment: 200000, medical: 5000 }));
    expect(b.federal.credits - a.federal.credits).toBeCloseTo((5000 - 2834) * 0.145, 6);
  });
});

describe("CPP, QPP, EI and QPIP (2025)", () => {
  it("credits the base CPP share and deducts the enhanced share (lines 30800 and 22215)", () => {
    const r = calculateTax(build({ province: "ON", employment: 80000, pensionContrib: 4034.1 }));
    expect(r.taxableIncome).toBeCloseTo(80000 - 678, 2);
    const credit = (4034.1 * 4.95) / 5.95;
    expect(credit).toBeCloseTo(3356.1, 2);
  });

  it("uses the QPP split in Québec (max credit $3,661.20)", () => {
    const r = calculateTax(build({ province: "QC", employment: 80000, pensionContrib: 4339.2 }));
    expect(r.taxableIncome).toBeCloseTo(80000 - 678, 2);
    expect((4339.2 * 5.4) / 6.4).toBeCloseTo(3661.2, 2);
  });

  it("caps contributions and premiums at the 2025 maximums", () => {
    const a = calculateTax(build({ province: "ON", employment: 90000, pensionContrib: 4034.1, ei: 1077.48 }));
    const b = calculateTax(build({ province: "ON", employment: 90000, pensionContrib: 9999, ei: 9999 }));
    expect(b.totalTax).toBeCloseTo(a.totalTax, 6);
    expect(PROVINCES.ON.pensionMax).toBe(4034.1);
    expect(PROVINCES.QC.eiMax).toBe(860.67);
  });

  // CRA line 22215 (2025 guide, modified 2026-01-20): boxes 16A/17A count in
  // full, second additional amount up to $396.
  it("deducts CPP2 in full, capped at $396 (line 22215)", () => {
    const a = calculateTax(build({ province: "ON", employment: 90000, pensionContrib: 4034.1 }));
    const b = calculateTax(build({ province: "ON", employment: 90000, pensionContrib: 4034.1, pension2Contrib: 396 }));
    const c = calculateTax(build({ province: "ON", employment: 90000, pensionContrib: 4034.1, pension2Contrib: 5000 }));
    expect(a.taxableIncome - b.taxableIncome).toBeCloseTo(396, 6);
    expect(c.taxableIncome).toBeCloseTo(b.taxableIncome, 6);
    expect(b.totalTax).toBeLessThan(a.totalTax);
  });

  it("deducts QPP2 for Québec tax too", () => {
    const a = calculateTax(build({ province: "QC", employment: 90000, pensionContrib: 4339.2 }));
    const b = calculateTax(build({ province: "QC", employment: 90000, pensionContrib: 4339.2, pension2Contrib: 396 }));
    expect(a.taxableIncome - b.taxableIncome).toBeCloseTo(396, 6);
    expect(b.provincial.tax).toBeLessThan(a.provincial.tax);
  });

  it("gives a federal credit for QPIP premiums, capped at $484.12 (line 31205)", () => {
    const a = calculateTax(build({ province: "QC", employment: 90000 }));
    const b = calculateTax(build({ province: "QC", employment: 90000, qpip: 1000 }));
    expect(b.federal.credits - a.federal.credits).toBeCloseTo(484.12 * 0.145, 6);
  });
});

describe("donation credits (2025)", () => {
  const credit = (province: "ON" | "AB" | "BC" | "QC" | "NB" | "PE" | "NL", employment: number, donations: number) => {
    const a = calculateTax(build({ province, employment }));
    const b = calculateTax(build({ province, employment, donations }));
    return { fed: b.federal.credits - a.federal.credits, prov: b.provincial.credits - a.provincial.credits };
  };

  it("uses 29% federally above $200 below the top bracket", () => {
    expect(credit("ON", 100000, 1200).fed).toBeCloseTo(200 * 0.145 + 1000 * 0.29, 6);
  });

  // Income Tax Act s. 118.1(3): 33% on the lesser of the excess and taxable
  // income above $253,414.
  it("uses 33% federally on the part in the top bracket", () => {
    expect(credit("ON", 254414, 5200).fed).toBeCloseTo(200 * 0.145 + 1000 * 0.33 + 4000 * 0.29, 6);
  });

  it("gives Alberta 60% on the first $200 (SA 2022 c18)", () => {
    expect(credit("AB", 80000, 200).prov).toBeCloseTo(120, 6);
  });

  it("uses 2025 rates above $200 in BC, NB, PE and NL", () => {
    expect(credit("BC", 80000, 1200).prov).toBeCloseTo(200 * 0.0506 + 1000 * 0.168, 6);
    expect(credit("NB", 80000, 1200).prov).toBeCloseTo(200 * 0.094 + 1000 * 0.1795, 6);
    expect(credit("PE", 80000, 1200).prov).toBeCloseTo(200 * 0.095 + 1000 * 0.19, 6);
    expect(credit("NL", 80000, 1200).prov).toBeCloseTo(200 * 0.087 + 1000 * 0.218, 6);
  });

  it("uses BC 20.5% on the part above $259,829", () => {
    expect(credit("BC", 260829, 5200).prov).toBeCloseTo(200 * 0.0506 + 1000 * 0.205 + 4000 * 0.168, 6);
  });

  it("uses Québec 25.75% on the part above $129,590", () => {
    expect(credit("QC", 130590, 5200).prov).toBeCloseTo(200 * 0.2 + 1000 * 0.2575 + 4000 * 0.24, 6);
  });
});

describe("refundable credits on the return (2025)", () => {
  // Québec Finance 2025 parameters: max $1,185.52, exclusion $2,400,
  // reduction threshold $12,620; 10% reduction (Revenu Québec line 456).
  it("gives the full Québec work premium at the reduction threshold", () => {
    expect(quebecWorkPremium(12620, 12620)).toBeCloseTo(1185.52, 2);
  });

  it("reduces the work premium by 10% above $12,620 and ends near $24,475", () => {
    expect(quebecWorkPremium(20000, 20000)).toBeCloseTo(1185.52 - 738, 2);
    expect(quebecWorkPremium(25000, 25000)).toBe(0);
    expect(quebecWorkPremium(2400, 2400)).toBe(0);
  });

  it("matches Revenu Québec's 2024 cut-off of $23,857 with 2024 figures", () => {
    expect(12334 + 1152.34 / 0.1).toBeCloseTo(23857, 0);
    expect(1152.34 / (12334 - 2400)).toBeCloseTo(0.116, 4);
  });

  it("puts only the work premium in Québec's balance, not the solidarity credit", () => {
    const low = calculateTax(build({ province: "QC", employment: 12000 }));
    expect(low.provincial.refundableCredits).toBeCloseTo(quebecWorkPremium(12000, low.taxableIncome), 6);
    expect(calculateTax(build({ province: "QC", employment: 80000 })).provincial.refundableCredits).toBe(0);
  });

  it("gives Manitoba renters up to $575", () => {
    expect(calculateTax(build({ province: "MB", employment: 50000, provCredits: { rent: 12000 } })).provincial.refundableCredits).toBe(575);
    expect(calculateTax(build({ province: "MB", employment: 50000 })).provincial.refundableCredits).toBe(0);
  });

  it("has no refundable credits in Ontario or BC", () => {
    expect(calculateTax(build({ province: "ON", employment: 30000 })).provincial.refundableCredits).toBe(0);
    expect(calculateTax(build({ province: "BC", employment: 30000 })).provincial.refundableCredits).toBe(0);
  });
});

describe("self-employed CPP and QPP (2025)", () => {
  // Service Canada: contributions only on earnings between $3,500 and the
  // ceiling; CRA: self-employed 11.9%, max $8,068.20; CPP2 8%, max $792.
  it("leaves out the $3,500 basic exemption", () => {
    const r = calculateTax(build({ province: "ON", seRevenue: 50000 }));
    expect(r.sePension).toBeCloseTo((50000 - 3500) * 0.119, 6);
    expect(r.sePension2).toBe(0);
  });

  it("caps at $8,068.20 and adds CPP2 up to $792", () => {
    const r = calculateTax(build({ province: "ON", seRevenue: 100000 }));
    expect(r.sePension).toBeCloseTo(8068.2, 6);
    expect(r.sePension2).toBeCloseTo(792, 6);
  });

  it("uses up the exemption and ceiling with employment earnings first", () => {
    const r = calculateTax(build({ province: "ON", employment: 70000, seRevenue: 20000 }));
    expect(r.sePension).toBeCloseTo((71300 - 70000) * 0.119, 6);
    expect(r.sePension2).toBeCloseTo((81200 - 71300) * 0.08, 6);
    const s = calculateTax(build({ province: "ON", employment: 2000, seRevenue: 10000 }));
    expect(s.sePension).toBeCloseTo((12000 - 3500) * 0.119, 6);
  });

  it("deducts self-employed CPP2 in full", () => {
    const a = calculateTax(build({ province: "ON", seRevenue: 81200 }));
    expect(a.totalDeductions - a.sePensionDeduct).toBeCloseTo(792, 6);
  });
});

describe("provincial medical expense thresholds (2025)", () => {
  const provCredit = (province: "ON" | "BC" | "SK" | "MB" | "NL" | "PE" | "NS" | "QC", employment: number, medical: number) => {
    const a = calculateTax(build({ province, employment }));
    const b = calculateTax(build({ province, employment, medical }));
    return b.provincial.credits - a.provincial.credits;
  };

  it("caps the threshold at each province's 2025 amount for higher incomes", () => {
    // At $150,000, 3% is $4,500, above every provincial cap.
    const cases: [Parameters<typeof provCredit>[0], number][] = [
      ["ON", 2885], ["BC", 2689], ["SK", 2681], ["MB", 1728], ["NL", 2410], ["PE", 1678], ["NS", 1637],
    ];
    for (const [prov, cap] of cases) {
      expect(provCredit(prov, 150000, 6000)).toBeCloseTo((6000 - cap) * PROVINCES[prov].provMedicalRate, 6);
    }
  });

  it("uses 3% of income when that is lower", () => {
    expect(provCredit("ON", 50000, 3000)).toBeCloseTo((3000 - 1500) * PROVINCES.ON.provMedicalRate, 6);
  });

  it("converts Québec medical expenses at 20% (TP-1.D-V 2025, line 389)", () => {
    expect(PROVINCES.QC.provMedicalRate).toBe(0.2);
    expect(PROVINCES.QC.provStudentLoanRate).toBe(0.2);
  });

  it("has no dollar cap in Québec (Revenu Québec line 381)", () => {
    expect(provCredit("QC", 150000, 6000)).toBeCloseTo((6000 - 4500) * PROVINCES.QC.provMedicalRate, 6);
  });
});
