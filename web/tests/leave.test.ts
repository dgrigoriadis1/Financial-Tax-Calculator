import { describe, expect, it } from "vitest";
import { EI_LEAVE, QPIP_LEAVE, maxParentalWeeks, planLeave, plansFor, type LeaveInputs } from "../lib/family/leave";
import { takeHome } from "../lib/budget/takehome";

const base: LeaveInputs = {
  province: "ON",
  salary: 52000,
  plan: "eiStandard",
  birthParent: true,
  parentalWeeks: 35,
  start: "2026-03-01",
  today: "2026-01-01",
  payFrequency: "biweekly",
  nextPayday: "2026-01-02",
};

describe("parental leave planner", () => {
  it("offers QPIP in Québec and EI elsewhere, and falls back when the plan doesn't fit the province", () => {
    expect(plansFor("QC")).toEqual(["qpipBasic", "qpipSpecial"]);
    expect(plansFor("BC")).toEqual(["eiStandard", "eiExtended"]);
    expect(planLeave({ ...base, province: "QC" }).plan).toBe("qpipBasic");
  });

  it("uses Service Canada's 2026 figures: 55% up to $729, 33% up to $437, a one-week wait, 15 + 35 weeks", () => {
    const r = planLeave(base); // $1,000 a week of earnings
    expect(r.segments).toEqual([
      { kind: "waiting", weeks: 1, rate: 0, weekly: 0 },
      { kind: "maternity", weeks: 15, rate: 0.55, weekly: 550 },
      { kind: "parental", weeks: 35, rate: 0.55, weekly: 550 },
    ]);
    expect(r.totalWeeks).toBe(51);
    expect(r.benefitsTotal).toBe(50 * 550);
    const high = planLeave({ ...base, salary: 150000 });
    expect(high.segments[1].weekly).toBe(EI_LEAVE.standardMaxWeekly);
    const ext = planLeave({ ...base, salary: 150000, plan: "eiExtended", parentalWeeks: 61 });
    expect(ext.segments[2]).toEqual({ kind: "parental", weeks: 61, rate: 0.33, weekly: 437 });
    expect(maxParentalWeeks("eiStandard")).toBe(35);
    expect(maxParentalWeeks("eiExtended")).toBe(61);
  });

  it("gives the other parent parental weeks only under EI, and caps the weeks one parent can take", () => {
    const r = planLeave({ ...base, birthParent: false, parentalWeeks: 40 });
    expect(r.segments.map((s) => s.kind)).toEqual(["waiting", "parental"]);
    expect(r.parentalWeeks).toBe(35);
  });

  it("uses Québec's plans: basic 18 weeks at 70% then 7 at 70% and 25 at 55%, capped at $103,000 in 2026", () => {
    const r = planLeave({ ...base, province: "QC", plan: "qpipBasic", parentalWeeks: 32, salary: 52000 });
    expect(r.segments).toEqual([
      { kind: "maternity", weeks: 18, rate: 0.7, weekly: 700 },
      { kind: "parental", weeks: 7, rate: 0.7, weekly: 700 },
      { kind: "parental", weeks: 25, rate: 0.55, weekly: 550 },
    ]);
    const cap = planLeave({ ...base, province: "QC", plan: "qpipSpecial", birthParent: false, parentalWeeks: 25, salary: 200000 });
    expect(cap.segments).toEqual([
      { kind: "paternity", weeks: 3, rate: 0.75, weekly: Math.round(0.75 * (103000 / 52) * 100) / 100 },
      { kind: "parental", weeks: 25, rate: 0.75, weekly: Math.round(0.75 * (103000 / 52) * 100) / 100 },
    ]);
    const in2027 = planLeave({ ...base, province: "QC", plan: "qpipSpecial", salary: 200000, start: "2027-02-01" });
    expect(in2027.cap).toBe(QPIP_LEAVE.maxInsurable[2027]);
    expect(in2027.maxFromEarlierYear).toBe(false);
  });

  it("says when a later EI start has to use the 2026 maximum", () => {
    const r = planLeave({ ...base, start: "2027-04-01" });
    expect(r.benefitYear).toBe(2026);
    expect(r.maxFromEarlierYear).toBe(true);
  });

  it("works out each month: full pay before, less during, and a drop that sums to the gap", () => {
    const r = planLeave(base);
    const usual = Math.round((takeHome("ON", 52000, 2026).net / 12) * 100) / 100;
    expect(r.usualMonthly).toBe(usual);
    expect(r.months[0].month).toBe("2026-03");
    expect(r.end).toBe("2027-02-20"); // 51 weeks from March 1, 2026
    expect(r.months.at(-1)?.month).toBe("2027-02");
    // A full month on $550 a week of benefits takes home less than a month of $52,000 salary.
    const april = r.months.find((m) => m.month === "2026-04")!;
    expect(april.takeHome).toBeLessThan(usual);
    expect(april.takeHome).toBeGreaterThan(0);
    // March holds the unpaid waiting week, so it drops more than April.
    expect(r.months[0].drop).toBeGreaterThan(april.drop);
    expect(r.gap).toBeCloseTo(r.months.reduce((s, m) => s + m.drop, 0), 1);
  });

  it("spreads the gap over the paydays left before the leave", () => {
    const r = planLeave(base);
    // Biweekly from Jan 2: Jan 2, 16, 30, Feb 13, 27 are before March 1.
    expect(r.paydaysBefore).toBe(5);
    expect(r.perPayday).toBeCloseTo(r.gap / 5, 1);
    const late = planLeave({ ...base, today: "2026-03-05" });
    expect(late.perPayday).toBeNull();
  });

  it("an employer top-up to 93% for 17 weeks shrinks the gap", () => {
    const none = planLeave(base);
    const topped = planLeave({ ...base, topUpPct: 93, topUpWeeks: 17 });
    expect(topped.topUpTotal).toBeCloseTo(1000 * 0.93 * 17 - 550 * 16, 2); // the waiting week is topped up from $0
    expect(topped.gap).toBeLessThan(none.gap);
  });

  it("rejects bad input", () => {
    expect(() => planLeave({ ...base, start: "2026-13-01" })).toThrow();
    expect(() => planLeave({ ...base, salary: -1 })).toThrow();
  });
});
