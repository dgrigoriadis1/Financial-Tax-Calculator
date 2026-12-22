/**
 * The rainy day fund (idea 42, approved by Dimitri Dec 22, 2026: "I would call it the rainy day fund
 * because that's more what's commonly used by people ... you should have a base way of being
 * calculated, but then people should be able to input it and have their rainy day fund act,
 * whichever way they want it to be used. So it could be percentages of the current expenses, could
 * be percentages of the revenues, specific expense future values").
 *
 * Money for whatever comes up, not only emergencies. The amount saved lives in the person's goal of
 * kind "emergency" (lib/goals/schema.ts), so the budget, Your goals and the dashboard plan count it
 * once; this file keeps only how the person sets the target (profile field `rainyDay`).
 *
 * The default comes from FCAC, "Setting up an emergency fund" (modified 2026-11-24, read Dec 22, 2026):
 * "Ideally, you should try to save the equivalent of 3 to 6 months of your regular expenses. You can
 * also aim to save 3 to 6 months of income. Both methods work, so choose the one that is easier for
 * you." The same page's example: "at $5 a week, you'll have $260 after a year".
 *
 * Essential costs (for "how many months your savings cover") are Anna's own reading of FCAC's needs
 * and wants on the same page: every regular cost in the living budget, plus everyday spending on
 * groceries, gas, transit, pharmacy and utilities. Pure functions, no React.
 */
import { buildPlan } from "../budget/engine";
import type { MonthlySpend } from "../cards/engine";
import { plusMonths } from "../goals/engine";
import { MAX_GOALS, type Goal } from "../goals/schema";
import type { Asset, AssetKind } from "../networth/engine";
import type { Profile } from "../profile/schema";
import { sourceOf, type FigureSource } from "../profile/source";
import { ESSENTIAL_SPEND, FCAC_MONTHS, WEEKS_PER_YEAR, type RainyCost, type RainyDay } from "./schema";

export * from "./schema";

/**
 * Accounts the fund can sit in (design hand-off step 13, "Where it sits"): cash and accounts the
 * person can draw from without tax or a home purchase attached. RRSP and FHSA are left out (a
 * withdrawal is taxed or tied to buying a home), and so are a home, a car and crypto.
 */
export const FUND_ACCOUNT_KINDS: readonly AssetKind[] = ["savings", "chequing", "tfsa", "nonRegistered", "other"];

/** The profile's accounts the fund can sit in, with a name to pick them by. */
export const fundAccounts = (assets: Asset[]): Asset[] => assets.filter((a) => FUND_ACCOUNT_KINDS.includes(a.kind) && a.name !== "");

/** The account the fund sits in, when the person picked one that is still in the profile. */
export const heldAccount = (assets: Asset[], heldIn: string): Asset | undefined => (heldIn ? fundAccounts(assets).find((a) => a.name === heldIn) : undefined);

/** The person's rainy day fund goal: their first goal of kind "emergency". */
export const findFund = (goals: Goal[]): Goal | undefined => goals.find((g) => g.kind === "emergency");

const round2 = (n: number) => Math.round(n * 100) / 100;
const round1 = (n: number) => Math.round(n * 10) / 10;

/** A month of costs: everything, and only the essential part. */
export function monthlyCosts(regular: number, spend: MonthlySpend): { all: number; essential: number } {
  const everyday = Object.values(spend).reduce<number>((s, v) => s + (v ?? 0), 0);
  const needs = ESSENTIAL_SPEND.reduce((s, c) => s + (spend[c] ?? 0), 0);
  return { all: round2(regular + everyday), essential: round2(regular + needs) };
}

export interface RainyInput {
  settings: RainyDay;
  /** A month of regular costs from the living budget (yearly costs spread over the months). */
  regular: number;
  spend: MonthlySpend;
  /** A month of take-home pay (0 when not known). */
  payMonthly: number;
  /** Saved so far: the account it sits in, or else the fund goal's saved amount. */
  saved: number;
  today: string;
}

export interface RainyResult {
  costs: { all: number; essential: number };
  /** The monthly cost the target counts, by the person's base. */
  baseMonthly: number;
  /** The part from the chosen way (months, a share of costs or income, a set amount); 0 for "costs". */
  fromMethod: number;
  /** Listed costs still ahead (this month or later). */
  fromCosts: number;
  upcoming: RainyCost[];
  /** The whole target, rounded to the dollar. */
  target: number;
  saved: number;
  remaining: number;
  /** Saved as a share of the target, 0 to 100 (0 when there's no target). */
  progress: number;
  /** Months of essential costs the savings cover, one decimal; null without essential costs. */
  coverMonths: number | null;
  /** What the weekly set-aside adds over a year. */
  weeklyYear: number;
  /** ...in months of essential costs, one decimal; null without essential costs. */
  weeklyMonths: number | null;
  /** Weeks to the target at the weekly set-aside; 0 when reached; null with no set-aside or no target. */
  weeksToTarget: number | null;
  /** FCAC's 3 to 6 months, for this person, by costs and by income (null when not known). */
  fcac: { costsLow: number; costsHigh: number; incomeLow: number; incomeHigh: number } | null;
  /** What's missing for the chosen way: costs in the budget, or pay. */
  needs: "costs" | "pay" | null;
}

export function rainyDay(input: RainyInput): RainyResult {
  const { settings: s, payMonthly, today } = input;
  const costs = monthlyCosts(input.regular, input.spend);
  const baseMonthly = s.base === "essential" ? costs.essential : costs.all;
  const fromMethod =
    s.method === "months"
      ? baseMonthly * s.months
      : s.method === "expenses"
        ? (baseMonthly * 12 * s.pct) / 100
        : s.method === "income"
          ? (Math.max(0, payMonthly) * 12 * s.pct) / 100
          : s.method === "amount"
            ? Math.max(0, s.amount)
            : 0;
  const thisMonth = today.slice(0, 7);
  const upcoming = s.costs.filter((c) => c.amount > 0 && c.date >= thisMonth).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const fromCosts = round2(upcoming.reduce((sum, c) => sum + c.amount, 0));
  const target = Math.round(fromMethod + fromCosts);
  const saved = Math.max(0, input.saved);
  const remaining = Math.max(0, round2(target - saved));
  const weeklyYear = round2(s.weekly * WEEKS_PER_YEAR);
  const needs: RainyResult["needs"] =
    (s.method === "months" || s.method === "expenses") && baseMonthly <= 0 ? "costs" : s.method === "income" && payMonthly <= 0 ? "pay" : null;
  const fcac =
    costs.all > 0 || payMonthly > 0
      ? {
          costsLow: Math.round(costs.all * FCAC_MONTHS.low),
          costsHigh: Math.round(costs.all * FCAC_MONTHS.high),
          incomeLow: Math.round(Math.max(0, payMonthly) * FCAC_MONTHS.low),
          incomeHigh: Math.round(Math.max(0, payMonthly) * FCAC_MONTHS.high),
        }
      : null;
  return {
    costs,
    baseMonthly: round2(baseMonthly),
    fromMethod: round2(fromMethod),
    fromCosts,
    upcoming,
    target,
    saved,
    remaining,
    progress: target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0,
    coverMonths: costs.essential > 0 ? round1(saved / costs.essential) : null,
    weeklyYear,
    weeklyMonths: costs.essential > 0 ? round1(weeklyYear / costs.essential) : null,
    weeksToTarget: target <= 0 ? null : remaining <= 0 ? 0 : s.weekly > 0 ? Math.ceil(remaining / s.weekly) : null,
    fcac,
    needs,
  };
}

/**
 * Everything the fund needs from the one profile: the settings, a month of regular costs and
 * take-home pay from the living budget (the same plan the budget page shows), and the fund goal's
 * saved amount.
 */
export function rainyFromProfile(p: Profile, today: string): RainyFromProfile {
  const month = buildPlan({ province: p.province, income: p.income, spend: p.spend, budget: p.budget }, today, 1).months[0];
  const held = heldAccount(p.assets, p.rainyDay.heldIn);
  const result = rainyDay({
    settings: p.rainyDay,
    regular: month?.regular ?? 0,
    spend: p.spend,
    payMonthly: month?.pay ?? 0,
    saved: held ? held.value : (findFund(p.goals)?.saved ?? 0),
    today,
  });
  return { ...result, held: held ? { name: held.name, source: sourceOf([held]) } : null };
}

export interface RainyFromProfile extends RainyResult {
  /** The account the saved figure follows, and where its value came from; null when typed on the fund. */
  held: { name: string; source: FigureSource } | null;
}

/**
 * The goals list with the fund goal changed (or added, when the person first types into it):
 * kind "emergency", landing a year from now at the gentler pace until they pick a month.
 * Answers null when a new goal would go past MAX_GOALS.
 */
export function withFund(goals: Goal[], patch: Partial<Pick<Goal, "saved" | "target" | "date">>, ctx: { today: string; name: string; id: string }): Goal[] | null {
  const fund = findFund(goals);
  if (fund) return goals.map((g) => (g.id === fund.id ? { ...g, ...patch } : g));
  if (goals.length >= MAX_GOALS) return null;
  const goal: Goal = { id: ctx.id, name: ctx.name, kind: "emergency", target: 0, saved: 0, date: plusMonths(ctx.today.slice(0, 7), 12), pace: "around", ...patch };
  return [...goals, goal];
}
