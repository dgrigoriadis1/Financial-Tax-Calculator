/**
 * The paycheque split plan (Dimitri's yes, Dec 14, 2026): the budget turned
 * into one instruction per payday, e.g. "each pay: $X to bills, $Y to Coming
 * up, $Z to your TFSA". The person sets these up as automatic transfers at
 * their own bank. Anna gives the numbers only and never moves money.
 *
 * Every amount comes from the living budget, so the split always adds up to
 * the pay: bills + coming up + goals + everyday + the rest = pay per payday.
 * The goals line shows only when the profile has goals that need money.
 */
import type { MonthlySpend } from "../cards/engine";
import { LUMPY, PAYDAYS_PER_YEAR, TIMES_PER_YEAR, amountIn, type Plan } from "./engine";
import type { Budget, SplitTarget } from "./schema";

export interface SplitLine {
  id: "bills" | "comingUp" | "goals" | "everyday" | "rest";
  amount: number;
}

export interface PaychequeSplit {
  pay: number;
  nextPayday: string | null;
  lines: SplitLine[];
  /** Where "the rest" goes, as the person chose. */
  restTo: SplitTarget;
  /** True when the costs are more than the pay, so "the rest" is a shortfall. */
  short: boolean;
  /** Paydays until the chosen account's room runs out (or, for debt, the balance is paid) at this pace, when known. */
  paydaysOfRoom: number | null;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function splitPaycheque(plan: Plan, budget: Budget, spend: MonthlySpend, room: { tfsa: number; rrsp: number; fhsa: number; debt?: number }): PaychequeSplit {
  const perYear = PAYDAYS_PER_YEAR[budget.payFrequency];
  const month = plan.months[0]?.month ?? plan.today.slice(0, 7);
  // Regular bills (weekly to monthly) go to the bills account. Quarterly and
  // yearly costs are saved up in "Coming up", like planned expenses.
  let billsPerYear = 0;
  for (const b of budget.bills) {
    if (LUMPY.includes(b.every)) continue;
    billsPerYear += amountIn(budget, b.id, b.amount, month) * TIMES_PER_YEAR[b.every];
  }
  const everydayPerYear = Object.values(spend).reduce<number>((s, v) => s + (v ?? 0), 0) * 12;
  const bills = round2(billsPerYear / perYear);
  const comingUp = round2(plan.setAsidePerPayday);
  const goals = round2(plan.goalsPerPayday ?? 0);
  const everyday = round2(everydayPerYear / perYear);
  const pay = round2(plan.payPerPayday);
  const rest = round2(pay - bills - comingUp - goals - everyday);
  const roomLeft = budget.splitTo === "chequing" ? 0 : (room[budget.splitTo] ?? 0);
  return {
    pay,
    nextPayday: plan.nextPayday,
    lines: [
      { id: "bills", amount: bills },
      { id: "comingUp", amount: comingUp },
      ...(goals > 0 ? [{ id: "goals" as const, amount: goals }] : []),
      { id: "everyday", amount: everyday },
      { id: "rest", amount: rest },
    ],
    restTo: budget.splitTo,
    short: rest < 0,
    paydaysOfRoom: roomLeft > 0 && rest > 0 ? Math.floor(roomLeft / rest) : null,
  };
}
