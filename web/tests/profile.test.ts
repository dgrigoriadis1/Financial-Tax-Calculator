import { EMPTY_NEW_PLACE } from "@/lib/housing/placeSchema";
import { EMPTY_AIMS } from "../lib/profile/aims";
import { describe, expect, it } from "vitest";
import { EMPTY_FX, EMPTY_HOME, EMPTY_GUARD, EMPTY_HOUSEHOLD, EMPTY_LEAVE, EMPTY_PENSIONS, EMPTY_PROFILE, EMPTY_REMINDERS, EMPTY_TAX_RETURN, hasDetails, parseProfile } from "../lib/profile/schema";
import { taxFigureChange, taxInputsFrom } from "../lib/profile/tax";
import { DEFAULT_STACKS } from "../lib/dashboard/stacks";
import { EMPTY_BUDGET } from "../lib/budget/schema";
import { EMPTY_SETUP } from "../lib/profile/setup";
import { EMPTY_CREDIT } from "../lib/credit/estimate";
import { EMPTY_BROKERAGE } from "../lib/brokerage/engine";
import { EMPTY_NOTICE } from "../lib/notice/saved";
import { EMPTY_RAINY } from "../lib/rainy/schema";

describe("shared profile", () => {
  it("falls back to the empty profile for missing or broken data", () => {
    expect(parseProfile(null)).toEqual(EMPTY_PROFILE);
    expect(parseProfile("not json")).toEqual(EMPTY_PROFILE);
    expect(parseProfile(42)).toEqual(EMPTY_PROFILE);
  });

  it("keeps valid details and reads them back from JSON", () => {
    const p = parseProfile(JSON.stringify({ province: "ON", income: 80000, rrsp: 5000, spend: { grocery: 600, other: 900 }, currentCard: "cibc-dividend-vi", travel: "no" }));
    expect(p).toEqual({ province: "ON", income: 80000, rrsp: 5000, spend: { grocery: 600, other: 900 }, currentCard: "cibc-dividend-vi", travel: "no", rrspRoom: 0, tfsaRoom: 0, fhsaRoom: 0, budget: EMPTY_BUDGET, household: EMPTY_HOUSEHOLD, reminders: EMPTY_REMINDERS, variableDebt: 0, assets: [], worthHistory: [], targetMix: { stocks: 0, bonds: 0, cash: 0 }, idleCash: { balance: 0, chequingRate: 0, savingsRate: 0 }, home: EMPTY_HOME, debts: [], guard: EMPTY_GUARD, studentLoanPayment: 0, stacks: { order: [...DEFAULT_STACKS], hidden: [], custom: false, snoozed: {} }, countChecks: false, merchantCategories: {}, taxReturn: EMPTY_TAX_RETURN, pensions: EMPTY_PENSIONS, turned18: 0, fx: EMPTY_FX, leave: EMPTY_LEAVE, goals: [], bankPlans: [], setup: EMPTY_SETUP, aims: EMPTY_AIMS, credit: EMPTY_CREDIT, brokerage: EMPTY_BROKERAGE, tour: "", rainyDay: EMPTY_RAINY, notice: EMPTY_NOTICE, newPlace: EMPTY_NEW_PLACE });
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

  it("loads a profile saved before the tax, pension, currency and leave fields existed", () => {
    const old = parseProfile({ province: "ON", income: 60000 });
    expect(old.taxReturn).toEqual(EMPTY_TAX_RETURN);
    expect(old.pensions).toEqual(EMPTY_PENSIONS);
    expect(old.turned18).toBe(0);
    expect(old.fx).toEqual(EMPTY_FX);
    expect(old.leave).toEqual(EMPTY_LEAVE);
  });

  it("cleans the new fields one by one", () => {
    const p = parseProfile({
      taxReturn: { federalWithheld: "1200", medical: -5, year: 1999, provCredits: { rentPaid: 900, "<x>": 4, zero: 0 } },
      pensions: { cppAt65: 1000, yearsInCanada: 70.6, untilAge: "abc" },
      turned18: 2009.7,
      fx: { yearly: 5000, own: "2.5" },
      leave: { start: "2027-05-01", plan: "qpipBasic", weeks: 0, topUpPct: 150 },
    });
    expect(p.taxReturn.federalWithheld).toBe(1200);
    expect(p.taxReturn.medical).toBe(0);
    expect(p.taxReturn.year).toBe(EMPTY_TAX_RETURN.year);
    expect(p.taxReturn.provCredits).toEqual({ rentPaid: 900 });
    expect(p.pensions).toEqual({ cppAt65: 1000, yearsInCanada: 60, otherIncome: 0, untilAge: 0 });
    expect(p.turned18).toBe(2009);
    expect(p.fx).toEqual({ yearly: 5000, size: 0, own: "2.5" });
    expect(p.leave).toEqual({ start: "2027-05-01", plan: "qpipBasic", birthParent: true, weeks: 0, topUpPct: 100, topUpWeeks: 0 });
    expect(parseProfile({ fx: { own: "<b>" }, leave: { plan: "nope", start: "May" } }).fx.own).toBe("");
    expect(parseProfile({ leave: { plan: "nope", start: "May" } }).leave).toEqual(EMPTY_LEAVE);
  });

  it("counts a typed tax slip, pension or currency figure as something to keep", () => {
    expect(hasDetails({ ...EMPTY_PROFILE, taxReturn: { ...EMPTY_TAX_RETURN, federalWithheld: 1 } })).toBe(true);
    expect(hasDetails({ ...EMPTY_PROFILE, pensions: { ...EMPTY_PENSIONS, otherIncome: 1000 } })).toBe(true);
    expect(hasDetails({ ...EMPTY_PROFILE, fx: { ...EMPTY_FX, yearly: 100 } })).toBe(true);
    expect(hasDetails({ ...EMPTY_PROFILE, turned18: 2010 })).toBe(true);
  });

  it("gives the tax calculator the profile's figures, typed once", () => {
    const p = parseProfile({
      province: "BC",
      income: 90000,
      rrsp: 4000,
      taxReturn: { federalWithheld: 15000, eligDiv: 300 },
      assets: [{ kind: "nonRegistered", name: "Broker", value: 50000, feePct: 0, accountFee: 0, interest: 120, eligDiv: 800, nonEligDiv: 0, stocksPct: 0 }],
    });
    const inputs = taxInputsFrom(p);
    expect(inputs.province).toBe("BC");
    expect(inputs.employment).toBe(90000);
    expect(inputs.rrsp).toBe(4000);
    expect(inputs.federalWithheld).toBe(15000);
    // Slip figure typed in the calculator wins; otherwise the net worth accounts fill it.
    expect(inputs.eligDiv).toBe(300);
    expect(inputs.interest).toBe(120);
    expect(taxFigureChange(p, "employment", 95000)).toEqual({ income: 95000 });
    expect(taxFigureChange(p, "rrsp", 5000)).toEqual({ rrsp: 5000 });
    expect(taxFigureChange(p, "medical", 700).taxReturn?.medical).toBe(700);
    expect(taxFigureChange(p, "medical", 700).taxReturn?.federalWithheld).toBe(15000);
  });
});
