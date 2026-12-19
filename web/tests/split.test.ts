import { describe, expect, it } from "vitest";
import { buildPlan } from "../lib/budget/engine";
import { EMPTY_BUDGET, parseBudget, type Budget } from "../lib/budget/schema";
import { splitPaycheque } from "../lib/budget/split";

const TODAY = "2027-01-04";
const spend = { grocery: 520, dining: 130 };
const budget = (b: Partial<Budget>): Budget => ({ ...EMPTY_BUDGET, payFrequency: "biweekly", nextPayday: "2027-01-08", ...b });
const room = { tfsa: 7000, rrsp: 0, fhsa: 0 };

describe("paycheque split", () => {
  it("splits each pay into bills, coming up, everyday and the rest, adding up to the pay", () => {
    const b = budget({
      bills: [
        { id: "rent", name: "Rent", amount: 1300, every: "month", day: 1, month: 1 },
        { id: "ins", name: "Car insurance", amount: 1300, every: "year", day: 20, month: 3 },
      ],
      planned: [{ id: "g", name: "Gift", amount: 600, date: "2027-02-20", yearly: false, kind: "gift" }],
      splitTo: "tfsa",
    });
    const plan = buildPlan({ province: "ON", income: 80000, spend, budget: b }, TODAY);
    const s = splitPaycheque(plan, b, spend, room);
    const get = (id: string) => s.lines.find((l) => l.id === id)!.amount;
    expect(get("bills")).toBeCloseTo((1300 * 12) / 26, 2); // rent only; the yearly cost goes to Coming up
    expect(get("comingUp")).toBeCloseTo(150 + 50, 2); // gift over 4 paydays + insurance 1300/26
    expect(get("everyday")).toBeCloseTo((650 * 12) / 26, 2);
    expect(s.lines.reduce((t, l) => t + l.amount, 0)).toBeCloseTo(s.pay, 1);
    expect(s.restTo).toBe("tfsa");
    expect(s.short).toBe(false);
    expect(s.paydaysOfRoom).toBe(Math.floor(7000 / get("rest")));
  });

  it("shows a shortfall when costs are more than the pay", () => {
    const b = budget({ bills: [{ id: "rent", name: "Rent", amount: 9000, every: "month", day: 1, month: 1 }] });
    const plan = buildPlan({ province: "ON", income: 50000, spend, budget: b }, TODAY);
    const s = splitPaycheque(plan, b, spend, room);
    expect(s.short).toBe(true);
    expect(s.paydaysOfRoom).toBeNull();
  });

  it("keeps the rest in chequing unless the person picks an account", () => {
    expect(parseBudget({}).splitTo).toBe("chequing");
    expect(parseBudget({ splitTo: "crypto" }).splitTo).toBe("chequing");
    expect(parseBudget({ splitTo: "rrsp" }).splitTo).toBe("rrsp");
  });

  it("sends the rest to cards and loans, counting paydays until the balance is paid", () => {
    const b = budget({ bills: [{ id: "rent", name: "Rent", amount: 1300, every: "month", day: 1, month: 1 }], splitTo: "debt" });
    const plan = buildPlan({ province: "ON", income: 80000, spend, budget: b }, TODAY);
    const s = splitPaycheque(plan, b, spend, { ...room, debt: 3000 });
    const rest = s.lines.find((l) => l.id === "rest")!.amount;
    expect(s.restTo).toBe("debt");
    expect(s.paydaysOfRoom).toBe(Math.floor(3000 / rest));
    expect(parseBudget({ splitTo: "debt" }).splitTo).toBe("debt");
  });
});
