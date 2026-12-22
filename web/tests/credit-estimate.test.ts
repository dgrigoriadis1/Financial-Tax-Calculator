import { describe, expect, it } from "vitest";
import { bandOf, EMPTY_CREDIT, estimateCredit, FACTOR_IDS, LATE_ANSWERS, MIN_KNOWN, parseCredit, WEIGHTS, type CreditHistory } from "../lib/credit/estimate";
import { EMPTY_PROFILE, parseProfile, type Debt } from "../lib/profile/schema";
import { relevantStacks } from "../lib/dashboard/stacks";
import { en, fr } from "../lib/i18n/dictionaries";

// Idea 28 (Dimitri, Dec 21, 2026): an estimated credit score range from the profile, never one
// number, built from the factors FCAC and TransUnion Canada publish.

const card = (balance: number, limit: number): Debt => ({ kind: "card", balance, rate: 20.99, limit });
const base: CreditHistory = { ...EMPTY_CREDIT, late: "never", oldestYears: 8, inquiries: 1 };
const mid = (c: CreditHistory, debts: Debt[] = [card(1000, 5000)]) => {
  const e = estimateCredit(c, debts);
  return (e.low + e.high) / 2;
};

const every: CreditHistory[] = [];
for (const late of ["", ...LATE_ANSWERS] as const)
  for (const oldestYears of [null, 0, 1, 5, 30, 80])
    for (const inquiries of [null, 0, 2, 9, 30]) every.push({ ...EMPTY_CREDIT, late, oldestYears, inquiries });
const debtSets: Debt[][] = [[], [card(0, 1000)], [card(5000, 5000)], [card(9000, 3000), { kind: "mortgage", balance: 300000, rate: 5 }], [{ kind: "line", balance: 100, rate: 8, limit: 10000 }, { kind: "loan", balance: 5000, rate: 7 }]];

describe("credit score estimate", () => {
  it("the weights add up to the whole scale, with payment history weighing most", () => {
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100);
    expect(Math.max(...Object.values(WEIGHTS))).toBe(WEIGHTS.payment);
  });

  it("always gives a range inside 300 to 900, low below high, in tens", () => {
    for (const c of every)
      for (const d of debtSets) {
        const e = estimateCredit(c, d);
        expect(e.low).toBeGreaterThanOrEqual(300);
        expect(e.high).toBeLessThanOrEqual(900);
        expect(e.low).toBeLessThan(e.high);
        expect(e.low % 10).toBe(0);
        expect(e.high % 10).toBe(0);
      }
  });

  it("missed payments lower it", () => {
    const order = LATE_ANSWERS.map((late) => mid({ ...base, late }));
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeLessThan(order[i - 1]);
  });

  it("using more of your limits lowers it", () => {
    const at = [0, 20, 40, 60, 90, 110].map((pct) => mid(base, [card(pct * 50, 5000)]));
    for (let i = 1; i < at.length; i++) expect(at[i]).toBeLessThanOrEqual(at[i - 1]);
    expect(at[at.length - 1]).toBeLessThan(at[0]);
  });

  it("a longer history raises it", () => {
    const at = [0, 2, 5, 10, 20].map((oldestYears) => mid({ ...base, oldestYears }));
    for (let i = 1; i < at.length; i++) expect(at[i]).toBeGreaterThan(at[i - 1]);
  });

  it("more applications lower it", () => {
    const at = [0, 1, 3, 6].map((inquiries) => mid({ ...base, inquiries }));
    for (let i = 1; i < at.length; i++) expect(at[i]).toBeLessThan(at[i - 1]);
  });

  it("more kinds of credit raise it", () => {
    // A middling profile, so the range isn't held at the top of the scale.
    const fair: CreditHistory = { ...EMPTY_CREDIT, late: "once", oldestYears: 3, inquiries: 3 };
    const one = mid(fair, [card(1000, 5000)]);
    const two = mid(fair, [card(1000, 5000), { kind: "loan", balance: 8000, rate: 6 }]);
    const three = mid(fair, [card(1000, 5000), { kind: "loan", balance: 8000, rate: 6 }, { kind: "mortgage", balance: 250000, rate: 4.5 }]);
    expect(two).toBeGreaterThan(one);
    expect(three).toBeGreaterThan(two);
  });

  it("a student loan payment in the profile counts as a loan", () => {
    expect(estimateCredit(base, [card(1000, 5000)], 250).kinds).toEqual(["card", "loan"]);
  });

  it("the range is wider when the profile says less", () => {
    const full = estimateCredit(base, [card(1000, 5000)]);
    const some = estimateCredit({ ...EMPTY_CREDIT, late: "never", oldestYears: 8 }, []);
    expect(full.known).toBe(5);
    expect(some.known).toBe(2);
    expect(some.high - some.low).toBeGreaterThan(full.high - full.low);
    expect(MIN_KNOWN).toBe(2);
  });

  it("names the factor that weighs most, or the one that helps most when none weighs", () => {
    const heavy = estimateCredit(base, [card(4800, 5000)]);
    expect(heavy.lead?.id).toBe("utilization");
    expect(heavy.lead?.tag).toBe("holdsDownMost");
    expect(heavy.factors.find((f) => f.id === "payment")?.tag).toBe("helpsMost");
    const good = estimateCredit(base, [card(200, 5000)]);
    expect(good.lead?.tag).toBe("helpsMost");
    expect(good.lead?.id).toBe("payment");
    expect(estimateCredit(EMPTY_CREDIT, []).factors.every((f) => f.tag === "unknown")).toBe(true);
  });

  it("reads each card's share of its limit, numbered as in the debts list", () => {
    const e = estimateCredit(base, [{ kind: "loan", balance: 5000, rate: 6 }, card(500, 1000), card(0, 4000)]);
    expect(e.cards).toEqual([{ n: 2, kind: "card", pct: 50 }, { n: 3, kind: "card", pct: 0 }]);
    expect(e.use).toBe(10);
  });

  it("Equifax Canada's bands", () => {
    expect([300, 559, 560, 659, 660, 724, 725, 759, 760, 900].map(bandOf)).toEqual(["poor", "poor", "fair", "fair", "good", "good", "veryGood", "veryGood", "excellent", "excellent"]);
  });
});

describe("credit answers in the one living profile", () => {
  it("start empty and read safely", () => {
    expect(EMPTY_PROFILE.credit).toEqual(EMPTY_CREDIT);
    expect(parseCredit("junk")).toEqual(EMPTY_CREDIT);
    expect(parseCredit({ late: "sometimes", oldestYears: -3, inquiries: "x", score: 1200, scoreFrom: "equifax", scoreOn: "2026-12-01" })).toEqual(EMPTY_CREDIT);
    expect(parseCredit({ late: "once", oldestYears: 7.8, inquiries: 99, score: "742", scoreFrom: "transunion", scoreOn: "2026-12-01" })).toEqual({
      late: "once", oldestYears: 7, inquiries: 30, score: 742, scoreFrom: "transunion", scoreOn: "2026-12-01",
    });
  });

  it("are kept in the profile and survive a save and load", () => {
    const p = parseProfile(JSON.stringify({ ...EMPTY_PROFILE, credit: { ...base, score: 701, scoreFrom: "other", scoreOn: "" } }));
    expect(p.credit).toEqual({ ...base, score: 701, scoreFrom: "other", scoreOn: "" });
  });

  it("turn on the credit stack suggestion once answered", () => {
    expect(relevantStacks(EMPTY_PROFILE)).not.toContain("credit");
    expect(relevantStacks({ ...EMPTY_PROFILE, credit: { ...EMPTY_CREDIT, inquiries: 0 } })).toContain("credit");
  });
});

describe("credit picture wording", () => {
  it("every factor and tag is named in both languages", () => {
    for (const d of [en, fr]) {
      for (const id of FACTOR_IDS) {
        expect(d.creditScore.factors[id]).toBeTruthy();
        expect(d.creditScore.factorsLower[id]).toBeTruthy();
      }
      expect(Object.keys(d.creditScore.tags).sort()).toEqual(["helps", "helpsMost", "holdsDown", "holdsDownMost", "small", "unknown"]);
    }
  });

  it("says it is an estimate and never tells people what to do", () => {
    expect(en.creditScore.intro).toMatch(/estimate/);
    expect(en.creditScore.nfa).toMatch(/estimate/);
    const all = JSON.stringify(en.creditScore);
    expect(all).not.toMatch(/\b(you should|we recommend|try to|boost|improve your score|pay down|keep (it|your))\b/i);
  });
});
