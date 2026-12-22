import { describe, expect, it } from "vitest";
import { buildPlan } from "../lib/budget/engine";
import { EMPTY_BUDGET, type Budget } from "../lib/budget/schema";
import { splitPaycheque } from "../lib/budget/split";
import { DEFAULT_STACKS, EMPTY_STACKS, firstRunStacks, stacksFor } from "../lib/dashboard/stacks";
import { checkGoals, extraMonths, goalPlan, goalsMonthly, monthsUntil, plusMonths } from "../lib/goals/engine";
import { GOAL_NOTE_MAX, cleanGoalNote, parseGoals, type Goal } from "../lib/goals/schema";
import { EMPTY_PROFILE, hasDetails, parseProfile } from "../lib/profile/schema";

// Goals (Dimitri, Dec 21, 2026): goals 1 to 10 years out, met "aggressively" or landing
// "somewhat around" them, flowing into the budget and checked against spending.

const TODAY = "2026-12-21";
const goal = (g: Partial<Goal>): Goal => ({ id: "g1", name: "Trip", kind: "trip", target: 6000, saved: 0, date: "2027-12", pace: "aggressive", ...g });

describe("goal set-asides", () => {
  it("counts months from this month to the goal's month, 1 to 120", () => {
    expect(monthsUntil(TODAY, "2027-12")).toBe(12);
    expect(monthsUntil(TODAY, "2026-12")).toBe(1);
    expect(monthsUntil(TODAY, "2020-01")).toBe(1);
    expect(monthsUntil(TODAY, "2040-01")).toBe(120);
    expect(plusMonths("2026-12", 13)).toBe("2028-01");
  });

  it("Push hard: what's left divided by the months to the date, landing on the date", () => {
    const p = goalPlan(goal({ saved: 1500 }), TODAY);
    expect(p.remaining).toBe(4500);
    expect(p.months).toBe(12);
    expect(p.extra).toBe(0);
    expect(p.monthly).toBe(375);
    expect(p.lands).toBe("2027-12");
  });

  it("Land close: up to a quarter more months, at least one and at most twelve, so each month asks less", () => {
    expect(extraMonths("around", 12)).toBe(3);
    expect(extraMonths("around", 2)).toBe(1);
    expect(extraMonths("around", 120)).toBe(12);
    expect(extraMonths("aggressive", 120)).toBe(0);
    const p = goalPlan(goal({ pace: "around" }), TODAY);
    expect(p.monthly).toBe(400); // 6,000 over 15 months
    expect(p.lands).toBe("2028-03");
    // A ten-year home goal lands at most a year late.
    const home = goalPlan(goal({ target: 40000, date: "2036-12", pace: "around" }), TODAY);
    expect(home.months).toBe(120);
    expect(home.extra).toBe(12);
    expect(home.lands).toBe("2037-12");
  });

  it("rounds up to the cent, so the goal is never short", () => {
    const p = goalPlan(goal({ target: 1000, date: "2027-03" }), TODAY);
    expect(p.monthly).toBe(333.34);
    expect(p.monthly * p.months).toBeGreaterThanOrEqual(1000);
  });

  it("a goal already covered needs nothing", () => {
    const p = goalPlan(goal({ saved: 7000 }), TODAY);
    expect(p.done).toBe(true);
    expect(p.monthly).toBe(0);
  });

  it("adds up every goal, at its own pace or one pace for all", () => {
    const goals = [goal({}), goal({ id: "g2", target: 10000, saved: 0, date: "2028-12", pace: "around" })];
    expect(goalsMonthly(goals, TODAY, "aggressive")).toBeCloseTo(500 + 10000 / 24, 2);
    expect(goalsMonthly(goals, TODAY, "around")).toBeCloseTo(400 + 10000 / 30, 1);
    expect(goalsMonthly(goals, TODAY)).toBeCloseTo(500 + 10000 / 30, 1);
  });
});

describe("goals in the living budget", () => {
  const budget: Budget = { ...EMPTY_BUDGET, payFrequency: "biweekly", nextPayday: "2026-12-26" };
  const base = { province: "ON" as const, income: 80000, spend: { grocery: 600 }, budget };

  it("takes each goal from left over until it lands, and per payday", () => {
    const without = buildPlan(base, TODAY);
    const plan = buildPlan({ ...base, goals: [goal({ date: "2027-06" })] }, TODAY); // 6 months at $1,000
    expect(plan.months[0].goals).toBe(1000);
    expect(plan.months[0].leftOver).toBeCloseTo(without.months[0].leftOver - 1000, 2);
    expect(plan.months[5].goals).toBe(1000);
    expect(plan.months[6].goals).toBe(0); // landed
    expect(plan.months[6].leftOver).toBeCloseTo(without.months[6].leftOver, 2);
    expect(plan.goalsPerPayday).toBeCloseTo((1000 * 12) / 26, 2);
    expect(without.goalsPerPayday).toBe(0);
  });

  it("puts goals in the paycheque split, still adding up to the pay", () => {
    const plan = buildPlan({ ...base, goals: [goal({})] }, TODAY);
    const s = splitPaycheque(plan, budget, base.spend, { tfsa: 0, rrsp: 0, fhsa: 0 });
    expect(s.lines.find((l) => l.id === "goals")?.amount).toBeCloseTo((500 * 12) / 26, 2);
    expect(s.lines.reduce((t, l) => t + l.amount, 0)).toBeCloseTo(s.pay, 1);
    // No goals, no goals line: the split is as before.
    const none = splitPaycheque(buildPlan(base, TODAY), budget, base.spend, { tfsa: 0, rrsp: 0, fhsa: 0 });
    expect(none.lines.map((l) => l.id)).toEqual(["bills", "comingUp", "everyday", "rest"]);
  });
});

describe("goals against spending", () => {
  const money = { pay: 4500, regular: 1800, everyday: 1500, setAside: 200 }; // 1,000 left for goals

  it("under: spending leaves more than the goals need, and by how much", () => {
    const c = checkGoals(money, [goal({})], TODAY); // needs 500
    expect(c.status).toBe("under");
    expect(c.room).toBe(1000);
    expect(c.need).toBe(500);
    expect(c.gap).toBe(500);
    expect(c.everydayLimit).toBe(2000);
    expect(c.projections).toEqual([{ id: "g1", planned: "2027-12", atToday: "2027-12", late: 0 }]);
  });

  it("over: says by how much, the everyday limit that keeps every goal on pace, and when each goal lands instead", () => {
    const c = checkGoals({ ...money, everyday: 2000 }, [goal({ target: 12000 })], TODAY); // needs 1,000, room 500
    expect(c.status).toBe("over");
    expect(c.gap).toBe(-500);
    expect(c.everydayLimit).toBe(1500);
    // At half the amount, 12,000 takes 24 months: lands December 2028, 12 months late.
    expect(c.projections[0]).toEqual({ id: "g1", planned: "2027-12", atToday: "2028-12", late: 12 });
    expect(c.needAround).toBeCloseTo(12000 / 15, 2);
  });

  it("over with nothing left: goals don't move", () => {
    const c = checkGoals({ ...money, everyday: 3000 }, [goal({})], TODAY);
    expect(c.room).toBe(-500);
    expect(c.projections[0].atToday).toBeNull();
    expect(c.everydayLimit).toBe(2000); // 3,000 less the 1,000 gap
  });

  it("none: no goals, or every goal covered", () => {
    expect(checkGoals(money, [], TODAY).status).toBe("none");
    expect(checkGoals(money, [goal({ saved: 6000 })], TODAY).status).toBe("none");
  });
});

describe("goals in the shared profile", () => {
  it("loads profiles saved before goals existed with none", () => {
    expect(parseProfile({ income: 50000 }).goals).toEqual([]);
    expect(hasDetails({ ...EMPTY_PROFILE, goals: [goal({})] })).toBe(true);
  });

  it("keeps good goals and drops broken ones, one by one", () => {
    const goals = parseGoals([
      goal({}),
      { id: "bad id!", name: "x", target: 5, date: "2027-01" },
      { id: "g3", name: "<b>Car</b>", kind: "boat", target: "-5", saved: "abc", date: "2030-06", pace: "slow" },
      { id: "g4", date: "June" },
    ]);
    expect(goals.map((g) => g.id)).toEqual(["g1", "g3"]);
    expect(goals[1]).toEqual({ id: "g3", name: "bCar/b", kind: "other", target: 0, saved: 0, date: "2030-06", pace: "around" });
    expect(parseGoals("nope")).toEqual([]);
    expect(parseGoals(Array.from({ length: 20 }, (_, i) => goal({ id: `g${i}` })))).toHaveLength(8);
  });
});

describe("first run: answers to stacks", () => {
  it("always starts the four (money check, take-home, budget, profile), then what the answers point to, once each", () => {
    expect(stacksFor([])).toEqual(DEFAULT_STACKS);
    expect(stacksFor(["debt", "tax"])).toEqual([...DEFAULT_STACKS, "next", "worth", "room"]);
    expect(stacksFor(["save", "budget"])).toEqual([...DEFAULT_STACKS, "room"]);
    // "Know where my money goes" points to Budget, already on; benefits and cards start their own stacks.
    expect(stacksFor(["budget", "benefits", "cards"])).toEqual([...DEFAULT_STACKS, "benefits", "cards"]);
    expect(stacksFor(["budget"])).toEqual(DEFAULT_STACKS);
    // A goal turns on Goals.
    expect(stacksFor(["budget"], true)).toEqual([...DEFAULT_STACKS, "goals"]);
  });

  it("saves the stacks left on as the person's own choice", () => {
    const prefs = firstRunStacks({ ...EMPTY_STACKS, hidden: ["next"] }, ["next", "pay"]);
    expect(prefs).toEqual({ order: ["next", "pay"], hidden: [], custom: true, snoozed: {} });
  });
});

// Idea 29 (Dimitri, Dec 21, 2026): "Explain your goal in a few words", kept short so Anna can process it.
describe("a goal's write-in", () => {
  it("is optional: goals saved before it existed load exactly as before, with no note", () => {
    const [old] = parseGoals([goal({})]);
    expect(old).toEqual(goal({}));
    expect("note" in JSON.parse(JSON.stringify(old))).toBe(false);
    expect(parseProfile({ goals: [goal({})] }).goals[0].note).toBeUndefined();
  });

  it("keeps a few words, cleaned like every other short text, and cuts at the limit without splitting an emoji", () => {
    expect(GOAL_NOTE_MAX).toBe(80);
    expect(parseGoals([goal({ note: "Two weeks in Japan next spring" })])[0].note).toBe("Two weeks in Japan next spring");
    expect(cleanGoalNote("  <b>Japan</b>\n\tin   spring")).toBe("bJapan/b in spring");
    expect(cleanGoalNote("x".repeat(500))).toHaveLength(80);
    const cut = cleanGoalNote(`${"a".repeat(79)}👨‍👩‍👧`);
    expect(cut.endsWith("👨‍👩‍👧")).toBe(true);
    expect(cleanGoalNote(`${"a".repeat(80)}👍`)).toBe("a".repeat(80));
  });

  it("drops a note that is empty, only spaces or not text, and never drops the goal for it", () => {
    for (const note of ["", "   ", 42, null, { a: 1 }, ["x"]]) {
      const [g] = parseGoals([{ ...goal({}), note }]);
      expect(g.id).toBe("g1");
      expect(g.note).toBeUndefined();
    }
  });

  it("stays in the one profile when it's saved and read back", () => {
    const saved = JSON.parse(JSON.stringify(parseProfile({ goals: [goal({ note: "Down payment in Verdun" })] })));
    expect(parseProfile(saved).goals[0].note).toBe("Down payment in Verdun");
  });
});
