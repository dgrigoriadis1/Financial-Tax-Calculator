import { describe, expect, it } from "vitest";
import { EMPTY_HOME, EMPTY_GUARD, EMPTY_HOUSEHOLD, EMPTY_PROFILE, EMPTY_REMINDERS, hasDetails, parseProfile } from "../lib/profile/schema";
import { DEFAULT_STACKS } from "../lib/dashboard/stacks";
import { EMPTY_BUDGET } from "../lib/budget/schema";

describe("shared profile", () => {
  it("falls back to the empty profile for missing or broken data", () => {
    expect(parseProfile(null)).toEqual(EMPTY_PROFILE);
    expect(parseProfile("not json")).toEqual(EMPTY_PROFILE);
    expect(parseProfile(42)).toEqual(EMPTY_PROFILE);
  });

  it("keeps valid details and reads them back from JSON", () => {
    const p = parseProfile(JSON.stringify({ province: "ON", income: 80000, rrsp: 5000, spend: { grocery: 600, other: 900 }, currentCard: "cibc-dividend-vi", travel: "no" }));
    expect(p).toEqual({ province: "ON", income: 80000, rrsp: 5000, spend: { grocery: 600, other: 900 }, currentCard: "cibc-dividend-vi", travel: "no", rrspRoom: 0, tfsaRoom: 0, fhsaRoom: 0, budget: EMPTY_BUDGET, household: EMPTY_HOUSEHOLD, reminders: EMPTY_REMINDERS, variableDebt: 0, assets: [], worthHistory: [], targetMix: { stocks: 0, bonds: 0, cash: 0 }, idleCash: { balance: 0, chequingRate: 0, savingsRate: 0 }, home: EMPTY_HOME, debts: [], guard: EMPTY_GUARD, studentLoanPayment: 0, stacks: { order: [...DEFAULT_STACKS], hidden: [], custom: false, snoozed: {} }, countChecks: false, merchantCategories: {} });
  });

  it("cleans each field on its own instead of dropping the whole profile", () => {
    const p = parseProfile({ province: "XX", income: -5, rrsp: "3000", spend: { grocery: "400", bogus: 99, dining: -10 }, currentCard: "<script>", travel: "always" });
    expect(p.province).toBe(EMPTY_PROFILE.province);
    expect(p.income).toBe(0);
    expect(p.rrsp).toBe(3000);
    expect(p.spend).toEqual({ grocery: 400 });
    expect(p.currentCard).toBe("none");
    expect(p.travel).toBe("sometimes");
  });

  it("knows when there's something to show", () => {
    expect(hasDetails(EMPTY_PROFILE)).toBe(false);
    expect(hasDetails({ ...EMPTY_PROFILE, income: 1 })).toBe(true);
  });
});
