import { describe, expect, it } from "vitest";
import { benefitChanges, compareNext, taxSaved } from "../lib/next1000/engine";
import { canadaWorkersBenefit, gstCredit } from "../lib/benefits/engine";
import { EMPTY_HOUSEHOLD } from "../lib/profile/schema";

/*
 * Hand calculations for the brief's four cases (docs/NEXT-1000.md has the
 * same working). Sources, read Dec 14 to 19, 2026:
 * - Federal 2026: 14% to $58,523, 20.5% to $117,045, 26% to $181,440 (CRA
 *   indexation page, modified 2026-11-26; T4127 123rd edition, Table 8.1).
 *   Québec abatement 16.5%.
 * - Québec 2026: 14% to $54,345 (Revenu Québec income tax rates).
 * - Ontario 2026: 5.05% to $53,891, 9.15% to $107,785, 11.16% to $150,000;
 *   surtax 20% above $5,818 and 36% above $7,446 (T4127 123rd edition).
 * - B.C. 2026: 5.60% to $50,363 (T4127 123rd edition, full-year value).
 * - Canada child benefit, July 2026 to June 2027: two children, 13.5% of
 *   family net income above $38,237 (CRA "How much you can get").
 * - GST/HST credit: 5% of family net income above $46,432 (Income Tax Act
 *   s. 122.5(3); CRA payment amounts page, modified 2026-06-08).
 * - Canada workers benefit: 15% of net income above $26,855, single (Income
 *   Tax Act s. 122.7(2); CRA amounts).
 * - Ontario sales tax credit: 4% of net income above $29,047, single (CRA
 *   Province of Ontario page, modified 2026-07-30).
 */
const base = { rrspPlanned: 0, rrspRoom: 0, tfsaRoom: 0, fhsaRoom: 0, debts: [], amount: 1000 };
const opt = (r: ReturnType<typeof compareNext>, id: string) => r.options.find((o) => o.id === id)!;

describe("Where your next $1,000 goes: the brief's four cases", () => {
  it("Québec single parent, two children under 6, $50,000: benefits add $185 to a $256.90 refund", () => {
    const r = compareNext({ ...base, province: "QC", income: 50000, household: { ...EMPTY_HOUSEHOLD, childrenUnder6: 2 }, rrspRoom: 9000 });
    const rrsp = opt(r, "rrsp");
    // Tax: federal 14% x (1 - 16.5%) = 11.69%, plus Québec 14% = 25.69% of $1,000.
    expect(rrsp.taxBack).toBe(256.9);
    // Child benefit 13.5% x $1,000 = $135; GST/HST credit 5% x $1,000 = $50.
    expect(rrsp.benefitChanges).toEqual([
      { id: "ccb", change: 135 },
      { id: "cgeb", change: 50 },
    ]);
    expect(rrsp.benefitsLater).toBe(185);
    expect(rrsp.total).toBe(441.9);
    expect(rrsp.solidarityMayAdd).toBe(true);
    expect(r.top?.id).toBe("rrsp");
  });

  it("Ontario, $130,000: the refund is the whole story, $434.10, with no benefit change", () => {
    const r = compareNext({ ...base, province: "ON", income: 130000, rrspRoom: 20000, tfsaRoom: 7000 });
    const rrsp = opt(r, "rrsp");
    // Federal 26% + Ontario 11.16% x 1.56 (both surtaxes) = 26% + 17.4096% = 43.4096%.
    expect(rrsp.taxBack).toBe(434.1);
    expect(rrsp.benefitChanges).toEqual([]);
    expect(opt(r, "tfsa").total).toBe(0);
    expect(opt(r, "tfsa").room).toBe("fits");
  });

  it("B.C., $45,000, with a card at 20.99%: paying the card saves $209.90, more than the $196 refund", () => {
    const r = compareNext({ ...base, province: "BC", income: 45000, rrspRoom: 8000, debts: [{ kind: "card", balance: 2500, rate: 20.99 }] });
    // Federal 14% + B.C. 5.60% = 19.6%; no benefit change (GST credit is full below $46,432; no workers benefit above $37,742).
    expect(opt(r, "rrsp").total).toBe(196);
    expect(opt(r, "debt").interestSaved).toBe(209.9);
    expect(r.top?.id).toBe("debt");
    expect(r.top?.debtIndex).toBe(0);
  });

  it("Ontario renter with an FHSA, $50,000: the FHSA gets $190.50 back plus $50 more GST credit", () => {
    const r = compareNext({ ...base, province: "ON", income: 50000, fhsaRoom: 8000, tfsaRoom: 7000 });
    const fhsa = opt(r, "fhsa");
    // Federal 14% + Ontario 5.05% = 19.05%; GST/HST credit 5% x ($50,000 - $49,000).
    expect(fhsa.taxBack).toBe(190.5);
    expect(fhsa.benefitsLater).toBe(50);
    expect(fhsa.total).toBe(240.5);
    // Same as the RRSP; the FHSA goes first on a tie.
    expect(opt(r, "rrsp").total).toBe(240.5);
    expect(r.top?.id).toBe("fhsa");
  });
});

describe("benefit effect and room checks", () => {
  it("Ontario, $35,000: the workers benefit and Ontario sales tax credit add $190 to a $190.50 refund", () => {
    const r = compareNext({ ...base, province: "ON", income: 35000 });
    const rrsp = opt(r, "rrsp");
    expect(rrsp.taxBack).toBe(190.5);
    expect(rrsp.withReturn).toBe(150); // 15% x $1,000
    expect(rrsp.benefitsLater).toBe(40); // 4% x $1,000
    expect(rrsp.room).toBe("unknown");
  });

  it("counts the Ontario energy and property tax credit when rent is in the profile", () => {
    const home = { rentPaid: 18000, propertyTax: 0, senior: false, northernOntario: false, dentalCoverage: false };
    const r = compareNext({ ...base, province: "ON", income: 40000, home });
    const rrsp = opt(r, "rrsp");
    // OEPTC: 20% of rent is $3,600; $290 energy + $73 + $360 property = $723, less 2% above $29,047
    // (CRA 2026 sheet), so $1,000 less income is $20 more. The sales tax credit already ends at $38,497.
    expect(rrsp.benefitChanges).toEqual([{ id: "onEnergyProperty", change: 20 }]);
    expect(rrsp.total).toBe(210.5);
  });

  it("uses only the room that's left after the planned RRSP", () => {
    const r = compareNext({ ...base, province: "ON", income: 80000, rrspPlanned: 4600, rrspRoom: 5000 });
    expect(opt(r, "rrsp").room).toBe("partly");
    expect(opt(r, "rrsp").amount).toBe(400);
    const none = compareNext({ ...base, province: "ON", income: 80000, rrspPlanned: 5000, rrspRoom: 5000 });
    expect(opt(none, "rrsp").room).toBe("none");
    expect(opt(none, "rrsp").total).toBe(0);
  });

  it("leaves the FHSA out without FHSA room, and caps a debt at its balance", () => {
    const r = compareNext({ ...base, province: "ON", income: 60000, debts: [{ kind: "line", balance: 300, rate: 8 }] });
    expect(r.options.some((o) => o.id === "fhsa")).toBe(false);
    const debt = opt(r, "debt");
    expect(debt.amount).toBe(300);
    expect(debt.room).toBe("partly");
    expect(debt.interestSaved).toBe(24);
  });

  it("skips debts with no balance or no rate, and finds nothing with no income and no debt", () => {
    const r = compareNext({ ...base, province: "ON", income: 0, debts: [{ kind: "card", balance: 0, rate: 20 }, { kind: "loan", balance: 500, rate: 0 }] });
    expect(r.options.some((o) => o.id === "debt")).toBe(false);
    expect(r.top).toBeNull();
  });

  it("taxSaved stacks on the planned RRSP and never goes past income", () => {
    expect(taxSaved("ON", 1000, 0, 5000, "rrsp")).toBe(taxSaved("ON", 1000, 0, 1000, "rrsp"));
    expect(taxSaved("ON", 0, 0, 1000, "rrsp")).toBe(0);
    expect(benefitChanges("ON", 50000, 0, 0)).toEqual([]);
  });
});

describe("GST/HST credit and workers benefit formulas", () => {
  it("gstCredit follows s. 122.5(3)", () => {
    expect(gstCredit(11564, false, 0)).toBe(445);
    expect(gstCredit(20000, false, 0)).toBe(613.72); // 445 + 2% x 8,436
    expect(gstCredit(30000, false, 0)).toBe(679);
    expect(gstCredit(55000, false, 0)).toBe(250.6); // 679 - 5% x 8,568
    expect(gstCredit(70000, false, 0)).toBe(0);
    expect(gstCredit(40000, true, 0)).toBe(890);
    expect(gstCredit(40000, false, 1)).toBe(1124);
    expect(gstCredit(40000, true, 2)).toBe(1358);
  });

  it("canadaWorkersBenefit follows s. 122.7(2)", () => {
    expect(canadaWorkersBenefit(5000, 5000, false)).toBe(540); // 27% x 2,000
    expect(canadaWorkersBenefit(20000, 20000, false)).toBe(1665);
    expect(canadaWorkersBenefit(30000, 30000, false)).toBe(1273.8); // 1,665 - 15% x 2,608 (2026 amounts)
    expect(canadaWorkersBenefit(40000, 40000, false)).toBe(0);
    expect(canadaWorkersBenefit(30000, 30000, true)).toBe(2869);
  });
});
