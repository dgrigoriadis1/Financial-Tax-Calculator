import { describe, expect, it } from "vitest";
import { buildDashboard } from "../lib/dashboard/engine";
import { runMoneyCheck } from "../lib/check/engine";
import { EMPTY_PROFILE, type Profile } from "../lib/profile/schema";
import { EMPTY_BUDGET } from "../lib/budget/schema";

const TODAY = "2026-12-14";
const profile = (p: Partial<Profile>): Profile => ({ ...EMPTY_PROFILE, ...p });

describe("dashboard", () => {
  it("shows what's missing for a new visitor and nothing else", () => {
    const d = buildDashboard(EMPTY_PROFILE, [], TODAY);
    expect(d.missing).toEqual({ income: true, spend: true, budget: true, room: true });
    expect(d.check.total).toBe(0);
    expect(d.plan).toBeNull();
    // The TFSA increase on January 1 is general news, so it shows even before anything is entered.
    expect(d.agenda.map((a) => a.kind)).toEqual(["tfsaIncrease", "rrspDeadline"]);
  });

  it("puts card statement dates in Coming up for the next 60 days only", () => {
    const d = buildDashboard(profile({ debts: [{ kind: "card", balance: 500, rate: 20.99, statementDay: 20 }, { kind: "card", balance: 0, rate: 0, statementDay: 0 }] }), [], TODAY);
    const statements = d.agenda.filter((a) => a.kind === "statement");
    expect(statements.map((a) => a.date)).toEqual(["2026-12-20", "2027-01-20"]);
    expect(statements.every((a) => a.card === 1 && a.amount === 0 && a.href === "/net-worth")).toBe(true);
  });

  it("uses the money check's own total, so the numbers match", () => {
    const p = profile({ province: "ON", income: 80000, rrsp: 5000 });
    const d = buildDashboard(p, [], TODAY);
    expect(d.check.total).toBe(runMoneyCheck({ province: "ON", income: 80000, rrsp: 5000, spend: {}, currentCard: "none", travel: "sometimes" }, []).total);
    expect(d.check.total).toBeGreaterThan(0);
  });

  it("puts bills, plans and deadlines in date order", () => {
    const p = profile({
      province: "QC",
      income: 70000,
      fhsaRoom: 8000,
      budget: {
        ...EMPTY_BUDGET,
        nextPayday: "2026-12-18",
        bills: [{ id: "rent", name: "Rent", amount: 1500, every: "month", day: 1, month: 1 }],
        planned: [{ id: "x", name: "Christmas gifts", amount: 600, date: "2026-12-24", yearly: true, kind: "gift" }],
      },
    });
    const d = buildDashboard(p, [], TODAY);
    expect(d.missing.budget).toBe(false);
    expect(d.monthlyLeftover).toBeGreaterThan(0);
    expect(d.agenda.map((a) => [a.date, a.kind])).toEqual([
      ["2026-12-24", "planned"],
      ["2026-12-31", "fhsaDeadline"],
      ["2027-01-01", "bill"],
      ["2027-01-01", "tfsaIncrease"],
      ["2027-02-01", "bill"],
      ["2027-02-28", "slips"], // RL-1 (Québec)
      ["2027-03-01", "rrspDeadline"],
      ["2027-03-01", "slips"], // T4: Feb 28, 2027 is a Sunday
    ]);
  });
});
