import { describe, expect, it } from "vitest";
import { answerCheckIn, buildPlan, checkInQuestions } from "../lib/budget/engine";
import { EMPTY_BUDGET, parseBudget, type Budget } from "../lib/budget/schema";

const budget: Budget = {
  ...EMPTY_BUDGET,
  bills: [
    { id: "hydro", name: "Hydro", amount: 90, every: "month", day: 5, month: 1 },
    { id: "gym", name: "Gym", amount: 20, every: "week", day: 1, month: 1 },
    { id: "rent", name: "Rent", amount: 1500, every: "month", day: 1, month: 1 },
  ],
};

describe("one-tap check-ins", () => {
  it("asks about monthly costs due in the last two weeks, not weekly ones", () => {
    const q = checkInQuestions(budget, "2026-12-14");
    expect(q.map((x) => `${x.bill}:${x.date}`)).toEqual(["rent:2026-12-01", "hydro:2026-12-05"]);
    // Nothing from November: Nov 5 is more than two weeks back on Dec 14.
    expect(checkInQuestions(budget, "2026-12-03").map((x) => x.bill)).toEqual(["rent"]);
  });

  it("closes a question on yes without changing the budget", () => {
    const [rent] = checkInQuestions(budget, "2026-12-14");
    const next = answerCheckIn(budget, rent, null, "c1", "2026-12-14");
    expect(next.changes).toEqual([]);
    expect(checkInQuestions(next, "2026-12-14").map((x) => x.bill)).toEqual(["hydro"]);
  });

  it("turns a different amount into a change from that month, so later months update", () => {
    const hydro = checkInQuestions(budget, "2026-12-14").find((x) => x.bill === "hydro")!;
    const next = answerCheckIn(budget, hydro, 110, "c1", "2026-12-14");
    expect(next.changes).toEqual([{ id: "c1", target: "hydro", from: "2026-12", amount: 110 }]);
    const plan = buildPlan({ province: "ON", income: 60000, spend: {}, budget: next }, "2026-12-14");
    const before = buildPlan({ province: "ON", income: 60000, spend: {}, budget }, "2026-12-14");
    expect(plan.months[1].regular - before.months[1].regular).toBeCloseTo(20, 2);
    // The same answer typed as the planned amount changes nothing.
    expect(answerCheckIn(budget, hydro, 90, "c2", "2026-12-14").changes).toEqual([]);
  });

  it("keeps answers through a save and drops ones for deleted costs", () => {
    const saved = parseBudget({ ...budget, checkIns: [{ bill: "hydro", date: "2026-12-05" }, { bill: "gone", date: "2026-12-01" }, { bill: "x", date: "bad" }] });
    expect(saved.checkIns).toEqual([{ bill: "hydro", date: "2026-12-05" }]);
  });
});
