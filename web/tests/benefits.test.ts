import { describe, expect, it } from "vitest";
import { NOEC, northernOntarioEnergyCredit, OEPTC_SENIOR, CCB, CGEB, CWB, OEPTC, OSTC, QC_SOLIDARITY, QC_WORK_PREMIUM_2026, canadaChildBenefit, ontarioSalesTaxCreditFamily, quebecSolidarityFamilyMax, quebecWorkPremium2026, checkBenefits, novaScotiaAffordable, newBrunswickHst, peiChild, peiEssentials, albertaFamilyMax, bcFamilyBenefit, ontarioEnergyPropertyCredit, ontarioSalesTaxCredit } from "../lib/benefits/engine";
import { parseProfile } from "../lib/profile/schema";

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
    expect(CWB.max).toBe(1665);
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

describe("benefits check with a household", () => {
  // CRA "How much you can get" (July 2026 to June 2027): $8,157 under 6, $6,883 for 6 to 17.
  it("works out the Canada child benefit with both income bands", () => {
    expect(CCB.under6).toBe(8157);
    expect(canadaChildBenefit(30000, 1, 0)).toBe(8157);
    // One child, $50,000: 7% of $11,763 = $823.41 off.
    expect(canadaChildBenefit(50000, 1, 0)).toBe(7333.59);
    // Two children, $100,000: $6,022 + 5.7% of $17,153 = $6,999.72 off $15,040.
    expect(canadaChildBenefit(100000, 1, 1)).toBe(8040.28);
    expect(canadaChildBenefit(500000, 1, 0)).toBe(0);
  });

  it("uses family income and family amounts", () => {
    const household = { partner: true, partnerIncome: 30000, childrenUnder6: 1, children6to17: 0 };
    const r = checkBenefits({ province: "BC", income: 20000, workIncome: 20000, household });
    // Family income is $50,000, so the CCB is reduced and the workers benefit is just under its 2026 end ($50,378):
    // $2,869 less 15% of $18,749.
    expect(r.find((b) => b.id === "ccb")?.estimate).toBe(7333.59);
    expect(r.find((b) => b.id === "cgeb")?.upTo).toBe(1124);
    expect(r.find((b) => b.id === "cwb")?.status).toBe("reduced");
    expect(r.find((b) => b.id === "cwb")?.estimate).toBe(56.65);
    expect(checkBenefits({ province: "BC", income: 20000, workIncome: 20000 }).find((b) => b.id === "ccb")).toBeUndefined();
  });

  it("gives a couple the full energy and property credit below the family threshold", () => {
    const household = { partner: true, partnerIncome: 10000, childrenUnder6: 0, children6to17: 0 };
    const on = checkBenefits({ province: "ON", income: 20000, workIncome: 20000, household, rentPaid: 15000 });
    // Family income $30,000 is under $36,309, so nothing is taken off the $663.
    expect(on.find((b) => b.id === "onEnergyProperty")?.estimate).toBe(663);
    expect(on.find((b) => b.id === "onEnergyProperty")?.status).toBe("likely");
  });

  it("keeps the household in the profile and drops a partner income without a partner", () => {
    const p = parseProfile({ household: { partner: false, partnerIncome: 50000, childrenUnder6: 2.7, children6to17: 99 } });
    expect(p.household).toEqual({ partner: false, partnerIncome: 0, childrenUnder6: 2, children6to17: 10 });
    expect(parseProfile({}).household.partner).toBe(false);
  });
});

describe("Québec family benefits (2026)", () => {
  // Each maximum is (reduction threshold - exclusion) x rate, as published.
  it("matches Revenu Québec's 2026 maximums", () => {
    const w = QC_WORK_PREMIUM_2026;
    for (const p of [w.single, w.couple, w.singleParent, w.coupleWithChildren]) {
      expect(Math.round((p.threshold - p.exclusion) * p.rate * 100) / 100).toBe(p.max);
    }
  });

  it("works out the premium for each household", () => {
    // Single parent, $20,000 of work: full $3,122.40 less 10% of $7,192 above $12,808.
    expect(quebecWorkPremium2026(20000, 20000, false, 1)).toBe(2403.2);
    // Couple with children, $30,000 together: $4,057 less 10% of $10,172.
    expect(quebecWorkPremium2026(30000, 30000, true, 2)).toBe(3039.8);
    // Couple without children past the end ($19,828 + $18,824.50).
    expect(quebecWorkPremium2026(40000, 40000, true, 0)).toBe(0);
    // Single, work income under the $2,400 exclusion.
    expect(quebecWorkPremium2026(2000, 2000, false, 0)).toBe(0);
  });

  it("uses both partners' work income and gives family solidarity amounts", () => {
    const household = { partner: true, partnerIncome: 12000, childrenUnder6: 1, children6to17: 1 };
    const r = checkBenefits({ province: "QC", income: 18000, workIncome: 18000, household });
    expect(find(r, "qcWorkPremium")?.estimate).toBe(quebecWorkPremium2026(30000, 30000, true, 2));
    expect(find(r, "qcWorkPremium")?.upTo).toBe(4057);
    expect(find(r, "qcSolidarity")?.upTo).toBe(quebecSolidarityFamilyMax(true, 2));
    expect(quebecSolidarityFamilyMax(true, 2)).toBe(363 * 2 + 906 + 158 * 2);
    expect(quebecSolidarityFamilyMax(false, 1)).toBe(363 + 746 + 158);
    expect(find(r, "qcSolidarity")?.status).toBe("likely");
  });
});

describe("Ontario sales tax credit for families", () => {
  // CRA: $378 per adult and child, 4% over $36,309 of family income.
  it("adds $378 per person and reduces above $36,309", () => {
    expect(ontarioSalesTaxCreditFamily(30000, 2, 2)).toBe(1512);
    expect(ontarioSalesTaxCreditFamily(46309, 2, 0)).toBe(756 - 400);
    expect(ontarioSalesTaxCreditFamily(90000, 1, 1)).toBe(0);
  });

  it("shows the family amount in the benefits check", () => {
    const household = { partner: true, partnerIncome: 10000, childrenUnder6: 1, children6to17: 0 };
    const r = checkBenefits({ province: "ON", income: 30000, workIncome: 30000, household });
    expect(find(r, "onSales")?.upTo).toBe(378 * 3);
    expect(find(r, "onSales")?.estimate).toBe(ontarioSalesTaxCreditFamily(40000, 2, 1));
    expect(find(r, "onSales")?.status).toBe("reduced");
    expect(find(r, "onEnergyProperty")?.status).toBe("reduced");
    expect(find(r, "onEnergyProperty")?.sourceUrl).toBe(OEPTC.familySource);
  });

  it("works out the energy and property credit for couples and single parents (CRA 2026 sheets)", () => {
    // $15,000 rent: occupancy $3,000, energy $290, property $73 + $300 = $373, so $663 before income.
    expect(ontarioEnergyPropertyCredit(15000, 0, 36309, true)).toBe(663);
    // $40,000 family income: $663 - 2% x ($40,000 - $36,309) = $589.18, more than a single person's $443.94.
    expect(ontarioEnergyPropertyCredit(15000, 0, 40000, true)).toBe(589.18);
    const household = { partner: true, partnerIncome: 10000, childrenUnder6: 0, children6to17: 0 };
    const r = checkBenefits({ province: "ON", income: 30000, workIncome: 30000, rentPaid: 15000, household });
    expect(find(r, "onEnergyProperty")?.estimate).toBe(589.18);
    expect(find(r, "onEnergyProperty")?.status).toBe("reduced");
    // Past $36,309 + $1,307 / 2% = $101,659 nobody under 64 gets it.
    const rich = checkBenefits({ province: "ON", income: 95000, workIncome: 95000, household });
    expect(find(rich, "onEnergyProperty")?.status).toBe("no");
  });
});

describe("Ontario energy and property credit for seniors (CRA 2026 sheets)", () => {
  it("uses the senior property amounts and thresholds", () => {
    // $15,000 rent: occupancy $3,000, energy $290, property $617 + $300 = $917, so $1,207.
    expect(ontarioEnergyPropertyCredit(15000, 0, 30000, false, true)).toBe(1207);
    // Single senior at $40,000: $1,207 - 2% x ($40,000 - $36,309) = $1,133.18.
    expect(ontarioEnergyPropertyCredit(15000, 0, 40000, false, true)).toBe(1133.18);
    // Senior couple at $50,000: $1,207 - 2% x ($50,000 - $43,571) = $1,078.42.
    expect(ontarioEnergyPropertyCredit(15000, 0, 50000, true, true)).toBe(1078.42);
    // Big property tax: $290 + $617 + $581 = $1,488 at most.
    expect(ontarioEnergyPropertyCredit(0, 20000, 20000, false, true)).toBe(OEPTC_SENIOR.max);
  });

  it("shows the senior maximum and source in the benefits check", () => {
    const r = checkBenefits({ province: "ON", income: 30000, workIncome: 30000, senior: true });
    const on = r.find((b) => b.id === "onEnergyProperty");
    expect(on?.upTo).toBe(1488);
    expect(on?.status).toBe("likely");
    expect(on?.sourceUrl).toBe(OEPTC_SENIOR.source);
  });
});

describe("Northern Ontario energy credit (CRA 2026 NOEC sheets)", () => {
  it("works out single and family amounts", () => {
    expect(northernOntarioEnergyCredit(40000, false)).toBe(189);
    // $189 - 1% x ($60,000 - $50,833) = $97.33
    expect(northernOntarioEnergyCredit(60000, false)).toBe(97.33);
    expect(northernOntarioEnergyCredit(60000, true)).toBe(290);
    // $290 - 1% x ($80,000 - $65,356) = $143.56
    expect(northernOntarioEnergyCredit(80000, true)).toBe(143.56);
    expect(northernOntarioEnergyCredit(100000, false)).toBe(0);
  });

  it("shows only for people who lived in Northern Ontario", () => {
    expect(checkBenefits({ province: "ON", income: 40000, workIncome: 40000 }).find((b) => b.id === "onNorthern")).toBeUndefined();
    const r = checkBenefits({ province: "ON", income: 40000, workIncome: 40000, northernOntario: true });
    const n = r.find((b) => b.id === "onNorthern");
    expect(n?.upTo).toBe(NOEC.single.max);
    expect(n?.status).toBe("likely");
  });
});

describe("Alberta and B.C. family benefits (2026-27)", () => {
  const kids = (under6: number, older: number, partner = false, partnerIncome = 0) => ({
    partner, partnerIncome, childrenUnder6: under6, children6to17: older,
  });
  it("B.C. pays the most below $30,176 and a single parent gets $500 more", () => {
    expect(bcFamilyBenefit(20000, 2, false)).toBe(2850);
    expect(bcFamilyBenefit(20000, 2, true)).toBe(3350);
  });
  it("B.C. falls by 4% above $30,176 but not below the per-child floor", () => {
    // 1 child: 1750 - 0.04 * (40000 - 30176) = 1357.04
    expect(bcFamilyBenefit(40000, 1, false)).toBe(1357.04);
    expect(bcFamilyBenefit(90000, 1, false)).toBe(775);
    // Above $96,562 the floor shrinks by 4%: 775 - 0.04 * 3438 = 637.48
    expect(bcFamilyBenefit(100000, 1, false)).toBe(637.48);
    expect(bcFamilyBenefit(200000, 1, false)).toBe(0);
  });
  it("Alberta's working part phases in at 15% above $2,760", () => {
    expect(albertaFamilyMax(1, 0)).toBe(1529);
    expect(albertaFamilyMax(1, 3760)).toBe(1679);
    expect(albertaFamilyMax(2, 60000)).toBe(1529 + 764 + 782 + 712);
  });
  it("shows only in the province, only with children", () => {
    const ab = checkBenefits({ province: "AB", income: 25000, workIncome: 25000, household: kids(1, 0) as never });
    expect(ab.find((b) => b.id === "abFamily")?.status).toBe("likely");
    expect(checkBenefits({ province: "AB", income: 25000, workIncome: 25000 }).find((b) => b.id === "abFamily")).toBeUndefined();
    const bc = checkBenefits({ province: "BC", income: 50000, workIncome: 50000, household: kids(0, 1) as never });
    expect(bc.find((b) => b.id === "bcFamily")?.estimate).toBeCloseTo(1457.04, 2);
    expect(checkBenefits({ province: "ON", income: 50000, workIncome: 50000, household: kids(0, 1) as never }).find((b) => b.id === "bcFamily")).toBeUndefined();
  });
});

describe("Saskatchewan and Atlantic benefits (2026-27, CRA provincial pages)", () => {
  it("Nova Scotia affordable living credit: $255 + $60 a child, less 5% above $30,000", () => {
    expect(novaScotiaAffordable(20000, 2)).toBe(375);
    expect(novaScotiaAffordable(34000, 0)).toBe(55);
    expect(novaScotiaAffordable(40000, 0)).toBe(0);
  });
  it("New Brunswick HST credit: a single parent's first child counts $300", () => {
    expect(newBrunswickHst(20000, false, 0)).toBe(300);
    expect(newBrunswickHst(20000, false, 2)).toBe(700);
    expect(newBrunswickHst(20000, true, 2)).toBe(800);
    expect(newBrunswickHst(45000, false, 0)).toBe(100);
  });
  it("PEI child benefit steps down at $45,000 and stops above $80,000", () => {
    expect(peiChild(40000, 1)).toBe(409.92);
    expect(peiChild(60000, 1)).toBe(289.92);
    expect(peiChild(90000, 1)).toBe(0);
  });
  it("PEI essentials benefit never goes below $175", () => {
    expect(peiEssentials(50000, false)).toBe(310);
    expect(peiEssentials(101750, false)).toBe(242.5);
    expect(peiEssentials(200000, true)).toBe(175);
  });
  it("each province shows only its own", () => {
    const ids = (province: "SK" | "NS" | "NB" | "NL" | "PE") => checkBenefits({ province, income: 30000, workIncome: 30000 }).map((b) => b.id);
    expect(ids("SK")).toContain("skLowIncome");
    expect(ids("NS")).toContain("nsAffordable");
    expect(ids("NS")).not.toContain("nsChild");
    expect(ids("NB")).toContain("nbHst");
    expect(ids("NL")).toContain("nlIncome");
    expect(ids("PE")).toContain("peEssentials");
    expect(ids("PE")).not.toContain("skLowIncome");
  });
});

describe("Canadian Dental Care Plan (Canada.ca, modified 2026-12-17)", () => {
  const cdcp = (income: number, dentalCoverage?: boolean) =>
    checkBenefits({ province: "QC", income, workIncome: income, dentalCoverage }).find((b) => b.id === "cdcp");
  it("may qualify under $90,000 without private coverage", () => {
    expect(cdcp(60000)?.status).toBe("check");
    expect(cdcp(60000)?.estimate).toBeNull();
  });
  it("private coverage or $90,000 and up rules it out", () => {
    expect(cdcp(60000, true)?.status).toBe("no");
    expect(cdcp(90000)?.status).toBe("no");
  });
  it("uses family income", () => {
    const r = checkBenefits({ province: "ON", income: 50000, workIncome: 50000, household: { partner: true, partnerIncome: 45000, childrenUnder6: 0, children6to17: 0 } });
    expect(r.find((b) => b.id === "cdcp")?.status).toBe("no");
  });
});
