import { describe, expect, it } from "vitest";
import { CGEB, CWB, OEPTC, OSTC, QC_SOLIDARITY, checkBenefits, ontarioEnergyPropertyCredit, ontarioSalesTaxCredit } from "../lib/benefits/engine";

const find = (r: ReturnType<typeof checkBenefits>, id: string) => r.find((b) => b.id === id);

describe("benefits check (single, no children)", () => {
  // CRA payments chart (2025 base year): $679, full to $45,000, $0 at $65,000.
  it("grades the Canada Groceries and Essentials Benefit by income", () => {
    expect(CGEB.max).toBe(679);
    expect(find(checkBenefits({ province: "ON", income: 30000, workIncome: 30000 }), "cgeb")?.status).toBe("likely");
    expect(find(checkBenefits({ province: "ON", income: 55000, workIncome: 55000 }), "cgeb")?.status).toBe("reduced");
    expect(find(checkBenefits({ province: "ON", income: 80000, workIncome: 80000 }), "cgeb")?.status).toBe("no");
  });

  // CRA line 45300 (2025): $1,633, reduced above $26,855, none above $37,742.
  it("grades the Canada workers benefit and leaves it out in Québec and Alberta", () => {
    expect(CWB.max).toBe(1633);
    expect(find(checkBenefits({ province: "ON", income: 20000, workIncome: 20000 }), "cwb")?.status).toBe("likely");
    expect(find(checkBenefits({ province: "ON", income: 30000, workIncome: 30000 }), "cwb")?.status).toBe("reduced");
    expect(find(checkBenefits({ province: "ON", income: 40000, workIncome: 40000 }), "cwb")?.status).toBe("no");
    expect(find(checkBenefits({ province: "QC", income: 20000, workIncome: 20000 }), "cwb")).toBeUndefined();
    expect(find(checkBenefits({ province: "AB", income: 20000, workIncome: 20000 }), "cwb")).toBeUndefined();
  });

  // Québec Finance 2026 parameters: $363 + $172 + $746, reduced above $43,195.
  it("adds Québec's solidarity credit and work premium", () => {
    expect(QC_SOLIDARITY.max).toBe(1281);
    const r = checkBenefits({ province: "QC", income: 15000, workIncome: 15000 });
    expect(find(r, "qcSolidarity")?.status).toBe("likely");
    expect(find(r, "qcWorkPremium")?.estimate).toBeGreaterThan(0);
    expect(find(checkBenefits({ province: "QC", income: 60000, workIncome: 60000 }), "qcWorkPremium")?.status).toBe("no");
  });

  it("adds Manitoba's renters credit only in Manitoba", () => {
    expect(find(checkBenefits({ province: "MB", income: 50000, workIncome: 50000 }), "mbRenters")?.upTo).toBe(575);
    expect(find(checkBenefits({ province: "ON", income: 50000, workIncome: 50000 }), "mbRenters")).toBeUndefined();
  });

  // CRA 2026 OEPTC sheet (single, under 64, no children) and Province of Ontario page.
  it("works out Ontario's energy and property tax credit from rent", () => {
    expect(OEPTC.max).toBe(1307);
    // $15,000 rent: occupancy $3,000; energy $290; property $73 + $300 = $373.
    expect(ontarioEnergyPropertyCredit(15000, 0, 25000)).toBe(663);
    // Above $29,047 it drops by 2%: $40,000 income takes off $219.06.
    expect(ontarioEnergyPropertyCredit(15000, 0, 40000)).toBe(443.94);
    // Small rent: occupancy $200, so energy $200 and property $73 + $20 = $93.
    expect(ontarioEnergyPropertyCredit(1000, 0, 20000)).toBe(293);
    // Property tax counts in full; the property part tops out at $73 + $944.
    expect(ontarioEnergyPropertyCredit(0, 20000, 20000)).toBe(1307);
    const r = checkBenefits({ province: "ON", income: 40000, workIncome: 40000, rentPaid: 15000 });
    expect(r.find((b) => b.id === "onEnergyProperty")?.status).toBe("reduced");
    expect(checkBenefits({ province: "ON", income: 100000, workIncome: 100000 }).find((b) => b.id === "onEnergyProperty")?.status).toBe("no");
  });

  it("works out Ontario's sales tax credit and only shows Ontario credits in Ontario", () => {
    expect(OSTC.max).toBe(378);
    expect(ontarioSalesTaxCredit(25000)).toBe(378);
    expect(ontarioSalesTaxCredit(35000)).toBe(139.88);
    expect(ontarioSalesTaxCredit(40000)).toBe(0);
    expect(checkBenefits({ province: "QC", income: 25000, workIncome: 25000 }).find((b) => b.id === "onSales")).toBeUndefined();
  });
});
