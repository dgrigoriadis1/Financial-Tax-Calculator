import { describe, expect, it } from "vitest";
import { basicCesg, fullGrantDeposit, guard, respGuard, tfsaGuard } from "../lib/guard/engine";
import { loanCheck, RAP_THRESHOLDS } from "../lib/studentloan/engine";
import { parseProfile } from "../lib/profile/schema";

describe("registered account guard", () => {
  it("TFSA: a deposit that fits leaves the rest of the room", () => {
    const g = tfsaGuard(7000, 5000, 0, 1500, 2026);
    expect(g).toMatchObject({ left: 2000, safeMax: 2000, over: 0, monthlyTax: 0 });
  });

  it("TFSA: an excess is taxed 1% a month", () => {
    const g = tfsaGuard(7000, 5000, 0, 4000, 2026);
    expect(g).toMatchObject({ over: 2000, taxedExcess: 2000, monthlyTax: 20 });
  });

  it("TFSA: money taken out this year comes back as room on January 1 next year, not now", () => {
    const g = tfsaGuard(7000, 7000, 3000, 3000, 2026);
    expect(g).toMatchObject({ left: 0, over: 3000, monthlyTax: 30, comingBack: 3000, backOn: "2027-01-01" });
  });

  it("RRSP: the first $2,000 over the limit isn't taxed, but it isn't deductible", () => {
    expect(guard("rrsp", 10000, 9000, 2500)).toMatchObject({ over: 1500, inBuffer: 1500, taxedExcess: 0, monthlyTax: 0, safeMax: 3000 });
    expect(guard("rrsp", 10000, 9000, 6000)).toMatchObject({ over: 5000, inBuffer: 2000, taxedExcess: 3000, monthlyTax: 30 });
  });

  it("FHSA: CRA's example of $2,000 over is $20 a month", () => {
    expect(guard("fhsa", 8000, 8000, 2000).monthlyTax).toBe(20);
  });

  it("RESP: CRA's example has $48,000 in, then $2,500 more, so $500 over the $50,000 limit", () => {
    const g = respGuard(48000, 2500);
    expect(g).toMatchObject({ left: 2000, over: 500, monthlyTax: 5 });
  });

  it("CESG: 20% up to $500 a year, $1,000 with unused room, none after the year a child turns 17", () => {
    expect(basicCesg(2500, 5, 0)).toBe(500);
    expect(basicCesg(1000, 5, 0)).toBe(200);
    expect(basicCesg(6000, 5, 0, true)).toBe(1000);
    expect(basicCesg(2500, 18, 0)).toBe(0);
    expect(basicCesg(2500, 16, 7000)).toBe(200);
    expect(fullGrantDeposit()).toBe(2500);
    expect(fullGrantDeposit(true)).toBe(5000);
  });

  it("a room of 0 (not entered) means any deposit shows as over", () => {
    expect(guard("tfsa", 0, 0, 100).over).toBe(100);
  });
});

describe("student loan payment check", () => {
  it("uses Canada.ca's thresholds by family size", () => {
    expect(RAP_THRESHOLDS[1]).toBe(3866);
    expect(RAP_THRESHOLDS[7]).toBe(8483);
  });

  it("a single person under $3,866 a month could pay $0", () => {
    const r = loanCheck({ province: "ON", familyIncome: 45000, familySize: 1, payment: 300 });
    expect(r).toMatchObject({ zeroPayment: true, threshold: 3866, monthlyIncome: 3750, cap: 0, overCap: 300, quebec: false });
  });

  it("above the threshold, the payment is capped at 10% of monthly family income", () => {
    const r = loanCheck({ province: "ON", familyIncome: 60000, familySize: 1, payment: 650 });
    expect(r).toMatchObject({ zeroPayment: false, cap: 500, overCap: 150 });
  });

  it("families of 7 or more use the last line; size is at least 1", () => {
    expect(loanCheck({ province: "ON", familyIncome: 0, familySize: 9, payment: 0 }).threshold).toBe(8483);
    expect(loanCheck({ province: "ON", familyIncome: 0, familySize: 0, payment: 0 }).familySize).toBe(1);
  });

  it("knows Québec runs its own loans", () => {
    expect(loanCheck({ province: "QC", familyIncome: 40000, familySize: 1, payment: 0 }).quebec).toBe(true);
  });
});

describe("profile", () => {
  it("reads the guard log safely and keeps at most 6 children", () => {
    const p = parseProfile({
      guard: { tfsaIn: "5000", tfsaOut: -2, rrspIn: 100, fhsaIn: "x", resp: [...Array(8)].map((_, i) => ({ name: `<b>Kid ${i}`, lifetimeIn: 1000, yearIn: 500, age: 4.7 })).concat([{ bad: true } as never]) },
      studentLoanPayment: 250,
    });
    expect(p.guard).toMatchObject({ tfsaIn: 5000, tfsaOut: 0, rrspIn: 100, fhsaIn: 0 });
    expect(p.guard.resp).toHaveLength(6);
    expect(p.guard.resp[0]).toEqual({ name: "bKid 0", lifetimeIn: 1000, yearIn: 500, age: 4 });
    expect(p.studentLoanPayment).toBe(250);
    expect(parseProfile({ guard: "nope" }).guard.resp).toEqual([]);
  });
});
