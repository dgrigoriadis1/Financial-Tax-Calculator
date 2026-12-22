/**
 * The made-up person behind the opening screen and the computer hero (design hand-off steps 8 and 10,
 * Dec 22, 2026): Alex, who rents in Montreal and earns $70,000. Every sample figure on the first screen is
 * worked out here by Anna's own engines, never typed in (slop sign 17, and the hand-off's rule: "if a number
 * differs, the calculator wins"). Pure functions, no React, no network: the page passes the cards it loaded.
 *
 * The hand-off's figures ($1,030 found, $2,227 a payday, $812 left, a trip at $1,500 of $6,000) were drawn
 * from the canvas; the engines below give today's numbers for the same person, and those are what show.
 */
import { EMPTY_BUDGET, type Budget } from "../budget/schema";
import { buildPlan } from "../budget/engine";
import { bestByCategory, type Card, type MonthlySpend } from "../cards/engine";
import { runMoneyCheck, type CheckResult } from "../check/engine";
import { goalPlan, type GoalPlan } from "../goals/engine";
import type { Goal } from "../goals/schema";
import type { ProvinceCode } from "../tax/provinces";

/** One grocery run, for the Cards layer: which card earns most on it. */
export const SAMPLE_PURCHASE = 120;

/** Alex: rents in Montreal, $70,000 a year, paid every two weeks, putting $3,000 in an RRSP, saving for a trip. */
export const SAMPLE_PERSON: {
  province: ProvinceCode;
  income: number;
  rrsp: number;
  spend: MonthlySpend;
  bills: Budget["bills"];
  goal: Omit<Goal, "date">;
} = {
  province: "QC",
  income: 70000,
  rrsp: 3000,
  spend: { grocery: 520, dining: 160, transit: 97, streaming: 25, online: 90, other: 220 },
  bills: [
    { id: "rent", name: "Rent", amount: 1450, every: "month", day: 1, month: 1 },
    { id: "phone", name: "Phone", amount: 65, every: "month", day: 12, month: 1 },
    { id: "hydro", name: "Hydro", amount: 55, every: "month", day: 20, month: 1 },
    { id: "insurance", name: "Tenant insurance", amount: 300, every: "year", day: 15, month: 3 },
  ],
  /** The trip goal: $6,000, $1,500 saved, by December next year. */
  goal: { id: "trip", name: "Trip", kind: "trip", target: 6000, saved: 1500, pace: "around" },
};

/** December of the year after `today`, so the trip is always ahead of the sample person. */
export const sampleGoalDate = (today: string) => `${Number(today.slice(0, 4)) + 1}-12`;

export interface SampleFigures {
  /** The money check: "Anna found $X a year", with its two parts. */
  check: CheckResult;
  /** Take-home pay per payday (every two weeks), after tax, QPP, EI and QPIP. */
  payday: number;
  /** What's left this month after rent, bills, everyday spending and the trip goal. */
  left: number;
  /** Take-home pay this month (the budget's monthly average). */
  monthPay: number;
  /** The best card for groceries among the cards Anna has checked, or null when none are loaded. */
  groceries: { card: string; issuer: string; perPurchase: number; yearly: number; sourceUrl: string; checkedOn: string } | null;
  goal: { name: string; saved: number; target: number; monthly: number; lands: string; date: string; plan: GoalPlan };
}

/** Every sample figure, from the money check, budget, cards and goals engines. `today` is YYYY-MM-DD. */
export function sampleFigures(today: string, cards: Card[]): SampleFigures {
  const p = SAMPLE_PERSON;
  const goal: Goal = { ...p.goal, date: sampleGoalDate(today) };
  const check = runMoneyCheck({ province: p.province, income: p.income, rrsp: p.rrsp, spend: p.spend, currentCard: "none", travel: "no" }, cards);
  const budget: Budget = { ...EMPTY_BUDGET, payFrequency: "biweekly", nextPayday: today, bills: p.bills.map((b) => ({ ...b })) };
  const plan = buildPlan({ province: p.province, income: p.income, spend: p.spend, budget, goals: [goal] }, today, 1);
  const best = bestByCategory(cards, p.spend, { income: p.income, travel: "no" }).find((b) => b.category === "grocery") ?? null;
  const gp = goalPlan(goal, today);
  return {
    check,
    payday: Math.round(plan.payPerPayday),
    left: Math.round(plan.months[0]?.leftOver ?? 0),
    monthPay: Math.round(plan.months[0]?.pay ?? 0),
    groceries: best
      ? {
          card: best.card.name,
          issuer: best.card.issuer,
          // The same rate as the year's grocery earnings, on one purchase.
          perPurchase: Math.round(((best.annualValue / (12 * best.monthly)) * SAMPLE_PURCHASE) * 100) / 100,
          yearly: Math.round(best.annualValue),
          sourceUrl: best.card.sourceUrl,
          checkedOn: best.card.checkedOn,
        }
      : null,
    goal: { name: goal.name, saved: goal.saved, target: goal.target, monthly: gp.monthly, lands: gp.lands, date: goal.date, plan: gp },
  };
}
