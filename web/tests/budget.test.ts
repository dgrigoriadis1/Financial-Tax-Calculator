import { describe, expect, it } from "vitest";
import { EMPTY_BUDGET, MAX_ITEMS, parseBudget, type Budget } from "../lib/budget/schema";
import { addMonths, buildPlan, dayOf, isoOf, paydays } from "../lib/budget/engine";
import { takeHome } from "../lib/budget/takehome";
import { calculateTax, EMPTY_INPUTS } from "../lib/tax/engine";

const TODAY = "2027-01-04"; // a Monday
const budget = (b: Partial<Budget>): Budget => ({ ...EMPTY_BUDGET, ...b });
const base = { province: "ON" as const, income: 80000, spend: { grocery: 600, dining: 200 } };

describe("take-home pay", () => {
  it("takes off CPP, CPP2, EI and income tax (Ontario, $80,000)", () => {
    const t = takeHome("ON", 80000, 2025);
    expect(t.pension).toBeCloseTo(4034.1, 2); // capped at the 2025 maximum
    expect(t.pension2).toBeCloseTo(348, 2); // 4% of $80,000 - $71,300
    expect(t.ei).toBeCloseTo(1077.48, 2);
    expect(t.qpip).toBe(0);
    const tax = calculateTax({ ...EMPTY_INPUTS, province: "ON", employment: 80000, pensionContrib: t.pension, pension2Contrib: t.pension2, ei: t.ei }).totalTax;
    expect(t.incomeTax).toBeCloseTo(tax, 6);
    expect(t.net).toBeCloseTo(80000 - tax - 4034.1 - 348 - 1077.48, 6);
  });

  it("uses QPP, Québec EI and QPIP in Québec", () => {
    const t = takeHome("QC", 50000, 2025);
    expect(t.pension).toBeCloseTo((50000 - 3500) * 0.064, 2);
    expect(t.pension2).toBe(0);
    expect(t.ei).toBeCloseTo(50000 * 0.0131, 2);
    expect(t.qpip).toBeCloseTo(50000 * 0.00494, 2);
  });

  it("is zero with no salary", () => {
    expect(takeHome("ON", 0).net).toBe(0);
  });
});

describe("paydays", () => {
  it("runs every two weeks from the next payday, both ways", () => {
    const d = paydays("biweekly", "2027-01-08", dayOf(TODAY), dayOf("2026-12-20"), dayOf("2027-02-10")).map(isoOf);
    expect(d).toEqual(["2026-12-25", "2027-01-08", "2027-01-22", "2027-02-05"]);
  });

  it("falls on the 15th and the last day twice a month", () => {
    const d = paydays("semimonthly", "", dayOf(TODAY), dayOf("2027-01-01"), dayOf("2027-02-28")).map(isoOf);
    expect(d).toEqual(["2027-01-15", "2027-01-31", "2027-02-15", "2027-02-28"]);
  });

  it("keeps a monthly payday on the 31st as the month's last day", () => {
    const d = paydays("monthly", "2027-01-31", dayOf(TODAY), dayOf("2027-01-01"), dayOf("2027-03-31")).map(isoOf);
    expect(d).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
  });
});

describe("living budget", () => {
  it("builds 12 months from take-home pay, regular costs and everyday spending", () => {
    const plan = buildPlan({ ...base, budget: budget({ bills: [{ id: "rent", name: "Rent", amount: 1800, every: "month", day: 1, month: 1 }] }) }, TODAY);
    expect(plan.months).toHaveLength(12);
    const jan = plan.months[0];
    expect(jan.month).toBe("2027-01");
    expect(jan.pay).toBeCloseTo(takeHome("ON", 80000, 2027).net / 12, 6);
    expect(jan.regular).toBe(1800);
    expect(jan.everyday).toBe(800);
    expect(jan.leftOver).toBeCloseTo(jan.pay - 1800 - 800, 6);
    expect(plan.months[11].month).toBe("2027-12");
  });

  it("carries a change into every month after it, and lists what changed", () => {
    const b = budget({
      bills: [{ id: "rent", name: "Rent", amount: 1800, every: "month", day: 1, month: 1 }],
      changes: [
        { id: "c1", target: "rent", from: "2027-04", amount: 1950 },
        { id: "c2", target: "salary", from: "2027-07", amount: 85000 },
      ],
    });
    const plan = buildPlan({ ...base, budget: b }, TODAY);
    expect(plan.months[2].regular).toBe(1800);
    expect(plan.months[3].regular).toBe(1950);
    expect(plan.months[11].regular).toBe(1950);
    expect(plan.months[6].salary).toBe(85000);
    expect(plan.months[6].pay).toBeGreaterThan(plan.months[5].pay);
    expect(plan.changes.map((c) => [c.target, c.from, c.before, c.after])).toEqual([
      ["rent", "2027-04", 1800, 1950],
      ["salary", "2027-07", 80000, 85000],
    ]);
    expect(plan.changes[0].monthlyEffect).toBe(150);
    expect(plan.changes[1].monthlyEffect).toBeCloseTo(plan.months[6].pay - plan.months[5].pay, 6);
  });

  it("spreads a planned expense over the paydays before it's due", () => {
    const b = budget({
      payFrequency: "biweekly",
      nextPayday: "2027-01-08",
      planned: [{ id: "g", name: "Gift", amount: 600, date: "2027-02-20", yearly: false, kind: "gift" }],
    });
    const plan = buildPlan({ ...base, budget: b }, TODAY);
    // Paydays before Feb 20: Jan 8, Jan 22, Feb 5, Feb 19 => $150 each.
    expect(plan.nextPayday).toBe("2027-01-08");
    expect(plan.setAsidePerPayday).toBeCloseTo(150, 6);
    expect(plan.months[0].setAside).toBeCloseTo(300, 6);
    expect(plan.months[1].setAside).toBeCloseTo(300, 6);
    expect(plan.months[2].setAside).toBe(0);
    expect(plan.months[1].due.map((o) => o.name)).toEqual(["Gift"]);
    expect(plan.comingUp.map((o) => [o.name, o.date])).toEqual([["Gift", "2027-02-20"]]);
  });

  it("flags a planned expense with no payday left before it", () => {
    const b = budget({ nextPayday: "2027-01-15", planned: [{ id: "x", name: "Dinner", amount: 120, date: "2027-01-10", yearly: false, kind: "outing" }] });
    const plan = buildPlan({ ...base, budget: b }, TODAY);
    expect(plan.months[0].setAside).toBe(120);
    expect(plan.comingUp[0].short).toBe(true);
  });

  it("repeats a yearly planned expense and saves for next year's after this year's", () => {
    const b = budget({ payFrequency: "monthly", nextPayday: "2027-01-15", planned: [{ id: "b", name: "Mom's birthday", amount: 240, date: "2026-03-10", yearly: true, kind: "birthday" }] });
    const plan = buildPlan({ ...base, budget: b }, TODAY);
    // 2027: paydays Jan 15, Feb 15 => $120 each. 2028: Mar 15 2027 to Feb 15 2028 => 12 paydays, $20 each.
    expect(plan.months[0].setAside).toBeCloseTo(120, 6);
    expect(plan.months[1].setAside).toBeCloseTo(120, 6);
    expect(plan.months[2].setAside).toBeCloseTo(20, 6);
    expect(plan.months[11].setAside).toBeCloseTo(20, 6);
  });

  it("spreads a yearly cost evenly and lists it in the month it's due", () => {
    const b = budget({ payFrequency: "biweekly", bills: [{ id: "ins", name: "Car insurance", amount: 1300, every: "year", day: 20, month: 3 }] });
    const plan = buildPlan({ ...base, budget: b }, TODAY);
    expect(plan.months[0].regular).toBeCloseTo(1300 / 12, 6);
    expect(plan.months[2].due.map((o) => [o.name, o.date])).toEqual([["Car insurance", "2027-03-20"]]);
    expect(plan.setAsidePerPayday).toBeCloseTo(50, 6);
  });

  it("averages weekly costs and leaves them out of the due lists", () => {
    const b = budget({ bills: [{ id: "l", name: "Lunches out", amount: 60, every: "week", day: 1, month: 1 }] });
    const plan = buildPlan({ ...base, budget: b }, TODAY);
    expect(plan.months[0].regular).toBeCloseTo(260, 6);
    expect(plan.comingUp).toEqual([]);
  });
});

describe("budget data", () => {
  it("drops broken items, keeps good ones, and drops changes to costs that are gone", () => {
    const b = parseBudget({
      payFrequency: "daily",
      nextPayday: "2027-13-01",
      bills: [{ id: "a", name: "<b>Rent</b>", amount: "1800", every: "month", day: 40, month: 0 }, { id: "BAD ID", name: "x", amount: 1 }],
      planned: [{ id: "p", name: "Trip", amount: 900, date: "2027-07-01", yearly: "yes", kind: "vacation" }],
      changes: [{ id: "c", target: "gone", from: "2027-02", amount: 5 }, { id: "d", target: "a", from: "2027-02", amount: 1900 }],
    });
    expect(b.payFrequency).toBe("biweekly");
    expect(b.nextPayday).toBe("");
    expect(b.bills).toEqual([{ id: "a", name: "bRent/b", amount: 1800, every: "month", day: 31, month: 1 }]);
    expect(b.planned).toEqual([{ id: "p", name: "Trip", amount: 900, date: "2027-07-01", yearly: false, kind: "other" }]);
    expect(b.changes.map((c) => c.id)).toEqual(["d"]);
  });

  it("keeps at most the item limit", () => {
    const bills = Array.from({ length: MAX_ITEMS + 5 }, (_, i) => ({ id: `b${i}`, name: "x", amount: 1, every: "month", day: 1, month: 1 }));
    expect(parseBudget({ bills }).bills).toHaveLength(MAX_ITEMS);
  });

  it("adds months across a year end", () => {
    expect(addMonths("2027-11", 3)).toBe("2028-02");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
  });
});
