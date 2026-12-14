import { describe, expect, it } from "vitest";
import { refundFor, runRoom, tfsaRoomNeverContributed } from "../lib/room/engine";
import { TFSA_LIMIT } from "../lib/room/limits";
import { calculateTax, EMPTY_INPUTS } from "../lib/tax/engine";

const input = { province: "ON" as const, income: 80000, rrspRoom: 14400, rrspPlanned: 0, tfsaRoom: 20000, fhsaRoom: 8000, monthlyLeftover: 500 };

describe("savings room", () => {
  it("uses the 2026 RRSP deadline, March 1, 2027, and caps the contribution at the room", () => {
    const r = runRoom({ ...input, rrspPlanned: 20000 }, "2026-12-14");
    expect(r.rrsp.taxYear).toBe(2026);
    expect(r.rrsp.deadline).toBe("2027-03-01");
    expect(r.rrsp.daysLeft).toBe(77);
    expect(r.rrsp.contribution).toBe(14400);
    const base = { ...EMPTY_INPUTS, province: "ON" as const, employment: 80000 };
    expect(r.rrsp.refund).toBeCloseTo(calculateTax(base).totalTax - calculateTax({ ...base, rrsp: 14400 }).totalTax, 6);
  });

  it("counts what the budget can set aside before the deadline, never more than the contribution", () => {
    const r = runRoom(input, "2026-12-14");
    // 77 days is about 2.53 months at $500.
    expect(r.rrsp.budgetCanCover).toBeCloseTo((500 * 77) / (365.25 / 12), 6);
    const rich = runRoom({ ...input, monthlyLeftover: 100000 }, "2026-12-14");
    expect(rich.rrsp.budgetCanCover).toBe(14400);
    expect(runRoom({ ...input, monthlyLeftover: -300 }, "2026-12-14").rrsp.budgetCanCover).toBe(0);
  });

  it("says no RRSP deadline is published once March 1, 2027 has passed", () => {
    const r = runRoom(input, "2027-03-02");
    expect(r.rrsp.deadline).toBeNull();
    expect(r.rrsp.budgetCanCover).toBe(0);
  });

  it("adds the next TFSA limit on January 1", () => {
    const r = runRoom(input, "2026-12-14");
    expect(r.tfsa).toEqual({ room: 20000, nextDate: "2027-01-01", nextIncrease: 7500, roomAfter: 27500 });
  });

  it("uses December 31 for the FHSA and caps it at $16,000", () => {
    const r = runRoom({ ...input, fhsaRoom: 40000 }, "2026-12-14");
    expect(r.fhsa.deadline).toBe("2026-12-31");
    expect(r.fhsa.contribution).toBe(16000);
  });

  it("adds up TFSA limits for someone who never contributed", () => {
    const all = Object.values(TFSA_LIMIT).reduce((a, b) => a + b, 0);
    expect(tfsaRoomNeverContributed(1990, 2027)).toBe(all);
    expect(tfsaRoomNeverContributed(2025, 2026)).toBe(14000);
    expect(tfsaRoomNeverContributed(2025, 2027)).toBe(21500);
  });

  it("gives no refund without income", () => {
    expect(refundFor("QC", 0, 5000)).toBe(0);
  });
});
