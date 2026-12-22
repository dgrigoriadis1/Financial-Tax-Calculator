import { describe, expect, it } from "vitest";
import { EMPTY_PROFILE, parseProfile } from "../lib/profile/schema";
import { relevantStacks } from "../lib/dashboard/stacks";
import { MAX_GOALS, type Goal } from "../lib/goals/schema";
import {
  EMPTY_RAINY,
  FCAC_MONTHS,
  FCAC_WEEKLY,
  findFund,
  FUND_ACCOUNT_KINDS,
  fundAccounts,
  hasRainy,
  heldAccount,
  monthlyCosts,
  parseRainy,
  RAINY_SOURCES,
  rainyDay,
  rainyFromProfile,
  withFund,
  type RainyDay,
} from "../lib/rainy/engine";
import { en, fr } from "../lib/i18n/dictionaries";

// Idea 42 (Dimitri, Dec 22, 2026): the rainy day fund. Default from FCAC, "Setting up an emergency
// fund" (modified 2026-11-24, read Dec 22, 2026): 3 to 6 months of regular expenses or of income,
// and "at $5 a week, you'll have $260 after a year".

const TODAY = "2026-12-22";
const spend = { grocery: 500, dining: 300, utilities: 150, streaming: 50 };
const base = (settings: Partial<RainyDay> = {}, extra: Partial<Parameters<typeof rainyDay>[0]> = {}) =>
  rainyDay({ settings: { ...EMPTY_RAINY, ...settings }, regular: 1500, spend, payMonthly: 4000, saved: 4300, today: TODAY, ...extra });

describe("rainy day fund: the default comes from FCAC", () => {
  it("records the page, its date and the figures it states", () => {
    expect(RAINY_SOURCES.fcac).toBe("https://www.canada.ca/en/financial-consumer-agency/services/savings-investments/setting-up-emergency-funds.html");
    expect(RAINY_SOURCES.checkedOn).toBe("2026-12-22");
    expect(FCAC_MONTHS).toEqual({ low: 3, high: 6 });
    expect(FCAC_WEEKLY * 52).toBe(260);
  });

  it("starts at 3 months of all monthly costs, 25% of a year for the shares and $5 a week", () => {
    expect(EMPTY_RAINY).toEqual({ method: "months", months: 3, base: "all", pct: 25, weekly: 5, costs: [], amount: 0, heldIn: "" });
    expect(hasRainy(EMPTY_RAINY)).toBe(false);
  });
});

describe("rainy day fund: the calculation", () => {
  it("splits a month into all costs and essential costs", () => {
    // Essential: regular costs plus groceries and utilities; dining and streaming count only in all.
    expect(monthlyCosts(1500, spend)).toEqual({ all: 2500, essential: 2150 });
  });

  it("months of costs: 3 months of all costs, and the FCAC range for this person", () => {
    const r = base();
    expect(r.target).toBe(7500);
    expect(r.fcac).toEqual({ costsLow: 7500, costsHigh: 15000, incomeLow: 12000, incomeHigh: 24000 });
    expect(r.progress).toBe(57);
    expect(r.remaining).toBe(3200);
  });

  it("months of essential costs only", () => {
    expect(base({ months: 6, base: "essential" }).target).toBe(12900);
  });

  it("a share of a year of costs or of take-home pay", () => {
    expect(base({ method: "expenses", pct: 50 }).target).toBe(15000);
    expect(base({ method: "income", pct: 25 }).target).toBe(12000);
  });

  it("specific costs ahead: only future months count, on top of any way", () => {
    const costs = [
      { id: "a", name: "Brakes", amount: 900, date: "2027-04" },
      { id: "b", name: "Old bill", amount: 400, date: "2026-11" },
      { id: "c", name: "Dentist", amount: 300, date: "2026-12" },
    ];
    const only = base({ method: "costs", costs });
    expect(only.fromMethod).toBe(0);
    expect(only.fromCosts).toBe(1200);
    expect(only.target).toBe(1200);
    expect(only.upcoming.map((c) => c.id)).toEqual(["c", "a"]);
    expect(base({ costs }).target).toBe(8700);
  });

  it("how many months of essential costs the savings cover, and what a weekly amount adds", () => {
    const r = base();
    expect(r.coverMonths).toBe(2);
    expect(r.weeklyYear).toBe(260);
    expect(r.weeklyMonths).toBe(0.1);
    expect(r.weeksToTarget).toBe(640);
    expect(base({ weekly: 0 }).weeksToTarget).toBeNull();
    expect(base({}, { saved: 9000 }).weeksToTarget).toBe(0);
    expect(base({}, { saved: 9000 }).progress).toBe(100);
  });

  it("says what's missing instead of guessing", () => {
    const none = base({}, { regular: 0, spend: {} });
    expect(none.needs).toBe("costs");
    expect(none.coverMonths).toBeNull();
    expect(none.target).toBe(0);
    expect(base({ method: "income" }, { payMonthly: 0 }).needs).toBe("pay");
    expect(base({}, { regular: 0, spend: {}, payMonthly: 0 }).fcac).toBeNull();
  });
});

describe("rainy day fund: stored settings", () => {
  it("falls back field by field and keeps valid costs", () => {
    expect(parseRainy(undefined)).toEqual(EMPTY_RAINY);
    expect(parseRainy("nope")).toEqual(EMPTY_RAINY);
    const r = parseRainy({ method: "weird", months: 99, pct: -4, weekly: "10", base: "essential", costs: [{ id: "x1", name: "Car", amount: "800", date: "2027-02" }, { id: "BAD!", name: "x", amount: 1, date: "2027-02" }, { id: "y", amount: 5, date: "2027-13" }] });
    expect(r).toEqual({ method: "months", months: 24, base: "essential", pct: 1, weekly: 10, costs: [{ id: "x1", name: "Car", amount: 800, date: "2027-02" }], amount: 0, heldIn: "" });
  });

  it("profiles saved before the fund load with the default", () => {
    expect(parseProfile({ income: 50000 }).rainyDay).toEqual(EMPTY_RAINY);
  });
});

describe("rainy day fund: one living profile", () => {
  const goal = (kind: Goal["kind"], extra: Partial<Goal> = {}): Goal => ({ id: kind, name: kind, kind, target: 5000, saved: 1000, date: "2027-12", pace: "around", ...extra });

  it("what's saved is the emergency goal, never a second copy", () => {
    expect(findFund([goal("trip"), goal("emergency")])?.id).toBe("emergency");
    const goals = withFund([goal("trip"), goal("emergency")], { saved: 2500 }, { today: TODAY, name: "Rainy day fund", id: "new1" });
    expect(goals).toHaveLength(2);
    expect(goals?.find((g) => g.kind === "emergency")?.saved).toBe(2500);
  });

  it("adds the fund goal a year out at the gentler pace when there's none, and refuses past the goal limit", () => {
    const goals = withFund([goal("trip")], { saved: 300, target: 7500 }, { today: TODAY, name: "Rainy day fund", id: "new1" });
    expect(goals?.[1]).toEqual({ id: "new1", name: "Rainy day fund", kind: "emergency", target: 7500, saved: 300, date: "2027-12", pace: "around" });
    const full = Array.from({ length: MAX_GOALS }, (_, i) => goal("trip", { id: `t${i}` }));
    expect(withFund(full, { saved: 1 }, { today: TODAY, name: "x", id: "n" })).toBeNull();
  });

  it("reads regular costs, pay and the fund goal from the profile", () => {
    const p = parseProfile({
      ...EMPTY_PROFILE,
      province: "ON",
      income: 60000,
      spend: { grocery: 400 },
      budget: { ...EMPTY_PROFILE.budget, bills: [{ id: "rent", name: "Rent", amount: 1600, every: "month", day: 1, month: 1 }] },
      goals: [goal("emergency", { saved: 4000 })],
    });
    const r = rainyFromProfile(p, TODAY);
    expect(r.costs).toEqual({ all: 2000, essential: 2000 });
    expect(r.coverMonths).toBe(2);
    expect(r.target).toBe(6000);
    expect(r.fcac?.incomeLow).toBeGreaterThan(0);
    expect(relevantStacks(p)).toContain("rainy");
    expect(relevantStacks(EMPTY_PROFILE)).not.toContain("rainy");
  });
});

describe("rainy day fund: design step 13 (a set amount, where it sits)", () => {
  const goal = (kind: Goal["kind"], extra: Partial<Goal> = {}): Goal => ({ id: kind, name: kind, kind, target: 5000, saved: 1000, date: "2027-12", pace: "around", ...extra });
  const asset = (kind: string, name: string, value: number, extra: object = {}) => ({ kind, name, value, feePct: 0, accountFee: 0, interest: 0, eligDiv: 0, nonEligDiv: 0, stocksPct: 0, ...extra });
  it("a set amount is the target, plus any costs ahead", () => {
    expect(base({ method: "amount", amount: 7500 }).target).toBe(7500);
    expect(base({ method: "amount", amount: 7500, costs: [{ id: "car", name: "Car", amount: 900, date: "2027-03" }] }).target).toBe(8400);
    expect(base({ method: "amount", amount: 0 }).target).toBe(0);
    expect(base({ method: "amount", amount: 0 }).needs).toBeNull();
  });
  it("stores the amount and the account name, cleaned, and old profiles load with none", () => {
    expect(parseRainy({ method: "amount", amount: "2500.25", heldIn: "EQ savings" })).toMatchObject({ method: "amount", amount: 2500.25, heldIn: "EQ savings" });
    expect(parseRainy({ heldIn: 42 }).heldIn).toBe("");
    expect(parseRainy({ method: "months" })).toMatchObject({ amount: 0, heldIn: "" });
    expect(parseRainy({ amount: -5 }).amount).toBe(0);
  });
  it("only cash and accounts drawn without tax or a home purchase can hold the fund", () => {
    expect(FUND_ACCOUNT_KINDS).not.toContain("rrsp");
    expect(FUND_ACCOUNT_KINDS).not.toContain("fhsa");
    const assets = [asset("savings", "EQ savings", 6000), asset("rrsp", "RRSP", 20000), asset("home", "Condo", 400000), asset("tfsa", "", 100)];
    expect(fundAccounts(assets as never).map((a) => a.name)).toEqual(["EQ savings"]);
    expect(heldAccount(assets as never, "EQ savings")?.value).toBe(6000);
    expect(heldAccount(assets as never, "RRSP")).toBeUndefined();
    expect(heldAccount(assets as never, "")).toBeUndefined();
  });
  it("the saved figure follows the account it sits in, with that account's source; else the goal", () => {
    const p = parseProfile({
      ...EMPTY_PROFILE,
      spend: { grocery: 400 },
      budget: { ...EMPTY_PROFILE.budget, bills: [{ id: "rent", name: "Rent", amount: 1600, every: "month", day: 1, month: 1 }] },
      goals: [goal("emergency", { saved: 1000 })],
      assets: [asset("savings", "EQ savings", 5000)],
      rainyDay: { ...EMPTY_RAINY, heldIn: "EQ savings" },
    });
    const r = rainyFromProfile(p, TODAY);
    expect(r.saved).toBe(5000);
    expect(r.coverMonths).toBe(2.5);
    expect(r.held).toEqual({ name: "EQ savings", source: { kind: "typed" } });
    const gone = rainyFromProfile({ ...p, assets: [] }, TODAY);
    expect(gone.saved).toBe(1000);
    expect(gone.held).toBeNull();
  });
});

describe("rainy day fund: words", () => {
  it("is called the rainy day fund in both languages, with no push", () => {
    expect(en.goals.kinds.emergency).toBe("Rainy day fund");
    expect(fr.goals.kinds.emergency).toBe("Fonds d'imprévus");
    for (const d of [en, fr]) {
      for (const v of Object.values(d.rainy).filter((x): x is string => typeof x === "string")) {
        expect(v).not.toMatch(/\byou should\b|\bwe recommend\b|\bvous devriez\b|\bnous recommandons\b/i);
      }
    }
  });
});
