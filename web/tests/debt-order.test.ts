import { describe, expect, it } from "vitest";
import { debtCostOrder } from "../lib/next1000/engine";
import { DEBT_KINDS, parseProfile } from "../lib/profile/schema";
import { creditKind, isRevolving } from "../lib/profile/debtKinds";
import { estimateCredit } from "../lib/credit/estimate";
import { en, fr } from "../lib/i18n/dictionaries";

// Idea 49 (Dimitri, Dec 23, 2026): every kind of debt, and which costs the most for each extra dollar.
describe("every kind of debt", () => {
  it("lists cards, lines, a HELOC, car, personal and student loans, a mortgage and other loans, named in both languages", () => {
    expect(DEBT_KINDS).toEqual(["card", "line", "heloc", "car", "personal", "student", "mortgage", "loan"]);
    for (const d of [en, fr]) for (const k of DEBT_KINDS) expect(d.next.kinds[k]).toBeTruthy();
  });
  it("keeps debts saved before Dec 23 as they were", () => {
    const p = parseProfile({ debts: [{ kind: "loan", balance: 5000, rate: 7 }, { kind: "line", balance: 1000, rate: 9 }] });
    expect(p.debts.map((d) => d.kind)).toEqual(["loan", "line"]);
  });
  it("a HELOC has a limit like a line; the bureaus count it as a line and every term loan as a loan", () => {
    expect(DEBT_KINDS.filter(isRevolving)).toEqual(["card", "line", "heloc"]);
    expect(DEBT_KINDS.map(creditKind)).toEqual(["card", "line", "line", "loan", "loan", "loan", "mortgage", "loan"]);
    const est = estimateCredit({ late: "", oldestYears: null, inquiries: null } as never, [
      { kind: "heloc", balance: 3000, rate: 7, limit: 10000 },
      { kind: "car", balance: 12000, rate: 6.5 },
    ] as never, 0);
    expect(est.kinds).toEqual(["line", "loan"]);
    expect(est.use).toBe(30);
  });
});

describe("which debt costs the most", () => {
  const debts = [
    { kind: "mortgage", balance: 300000, rate: 4.79 },
    { kind: "card", balance: 2500, rate: 20.99 },
    { kind: "car", balance: 0, rate: 7 },
    { kind: "heloc", balance: 8000, rate: 7.2 },
    { kind: "student", balance: 9000, rate: 7.2 },
    { kind: "personal", balance: 4000, rate: 0 },
  ] as never;
  it("orders the debts with a balance and a rate from the highest rate down, the bigger balance first on a tie", () => {
    expect(debtCostOrder(debts, 500).map((d) => d.kind)).toEqual(["card", "student", "heloc", "mortgage"]);
  });
  it("gives each one's yearly interest now and what paying down the amount would save a year (rate times the amount)", () => {
    const [card] = debtCostOrder(debts, 500);
    expect(card).toMatchObject({ index: 1, rate: 20.99, balance: 2500, yearly: 525, saved: 105 });
    // Paying down more than is owed saves only on what is owed.
    expect(debtCostOrder([{ kind: "card", balance: 300, rate: 20 }] as never, 500)[0].saved).toBe(60);
  });
  it("says what each costs, never which to pay", () => {
    for (const d of [en, fr]) expect(`${d.next.orderHeading} ${d.next.orderOwed} ${d.next.orderIntro} ${d.next.orderLine}`).not.toMatch(/\b(should|recommend|devriez|recommand)/i);
  });
});
