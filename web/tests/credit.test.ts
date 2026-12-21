import { describe, expect, it } from "vitest";
import { nextStatementDate, overallUtilization, statementDates, utilization } from "../lib/credit/engine";

describe("card payment timing", () => {
  it("works out the share of the limit in use", () => {
    expect(utilization(300, 1000)).toBe(30);
    expect(utilization(300, 0)).toBeNull();
    expect(overallUtilization([{ balance: 300, limit: 1000 }, { balance: 700, limit: 4000 }, { balance: 500 }])).toBe(20);
  });
  it("finds the next statement date", () => {
    expect(nextStatementDate("2026-12-21", 25)).toBe("2026-12-25");
    expect(nextStatementDate("2026-12-21", 3)).toBe("2027-01-03");
    expect(nextStatementDate("2026-12-21", 21)).toBe("2026-12-21");
    expect(nextStatementDate("2027-01-31", 31)).toBe("2027-01-31");
    expect(nextStatementDate("2027-02-01", 31)).toBe("2027-02-28");
    expect(nextStatementDate("2026-12-21", 0)).toBeNull();
  });
  it("lists each card's monthly statement dates, numbered in profile order", () => {
    const debts = [
      { kind: "card", statementDay: 31 },
      { kind: "loan", statementDay: 5 },
      { kind: "card", statementDay: 0 },
      { kind: "card", statementDay: 5 },
      { kind: "card" },
    ];
    expect(statementDates(debts, "2027-01-20", "2027-03-31")).toEqual([
      { card: 1, date: "2027-01-31" },
      { card: 4, date: "2027-02-05" },
      { card: 1, date: "2027-02-28" },
      { card: 4, date: "2027-03-05" },
      { card: 1, date: "2027-03-31" },
    ]);
    expect(statementDates(debts, "2027-01-20", "2027-01-30")).toEqual([]);
    expect(statementDates([], "2027-01-20", "2027-12-31")).toEqual([]);
  });
});
