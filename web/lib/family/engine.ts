/**
 * Family stack (Dimitri, Dec 19: "a separate stack that tackles the family
 * finances, family budget, saving for the kids ... and then making sure
 * they're connected so that if financing commitments are needed that involve
 * both, you can see that").
 *
 * Pure functions, no React. Two parts:
 * - Saving for the kids: each child's RESP from the registered account guard,
 *   the basic Canada Education Savings Grant it earns this year and what's
 *   left to put in this year for the full grant (CRA CESG page, checked
 *   Dec 19, 2026; see lib/guard/engine.ts for the figures and sources).
 * - Shared commitments: the person's part of their household's shared costs,
 *   monthly, and the shared one-off costs coming up in the next 12 months.
 */
import type { MyShared } from "../household/schema";
import type { RespChild } from "../profile/schema";
import { basicCesg, CESG_LAST_AGE, fullGrantDeposit, respGuard } from "../guard/engine";

export interface KidPlan {
  name: string;
  age: number;
  /** Basic grant earned by what's gone in this year. */
  grantThisYear: number;
  /** Still to put in this year for the full $500 basic grant; 0 once reached or past grant age. */
  toFullGrant: number;
  /** That amount spread over the months left in the year, this month included. */
  perMonth: number;
  /** Lifetime contribution room left of $50,000. */
  lifetimeLeft: number;
  grantAge: boolean;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Months left in the calendar year, counting the current one: December is 1. */
export const monthsLeft = (todayIso: string) => 12 - Number(todayIso.slice(5, 7)) + 1;

export function kidPlans(resp: RespChild[], todayIso: string): KidPlan[] {
  const months = Math.max(1, monthsLeft(todayIso));
  return resp.map((c) => {
    const grantAge = c.age <= CESG_LAST_AGE;
    const toFullGrant = grantAge ? r2(Math.max(0, fullGrantDeposit() - c.yearIn)) : 0;
    return {
      name: c.name,
      age: c.age,
      grantThisYear: basicCesg(c.yearIn, c.age, 0),
      toFullGrant,
      perMonth: r2(toFullGrant / months),
      lifetimeLeft: r2(Math.max(0, respGuard(c.lifetimeIn, 0).left)),
      grantAge,
    };
  });
}

export interface SharedCommitment {
  name: string;
  /** YYYY-MM-DD of the next time it's due. */
  date: string;
  /** The person's part of it. */
  myAmount: number;
}

/** The next date a planned item falls on, on or after today: a yearly one rolls forward a year at a time. */
function nextDate(date: string, yearly: boolean, todayIso: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  if (date >= todayIso) return date;
  if (!yearly) return null;
  const y = Number(todayIso.slice(0, 4));
  const md = date.slice(5);
  const thisYear = `${y}-${md}`;
  return thisYear >= todayIso ? thisYear : `${y + 1}-${md}`;
}

/** Shared one-off and yearly costs in the next 12 months, soonest first, with the person's part. */
export function upcomingShared(mine: MyShared | null, todayIso: string): SharedCommitment[] {
  if (!mine) return [];
  const y = Number(todayIso.slice(0, 4));
  const horizon = `${y + 1}${todayIso.slice(4)}`;
  return mine.planned
    .map((p) => ({ name: p.name, date: nextDate(p.date, p.yearly, todayIso), myAmount: p.amount }))
    .filter((p): p is SharedCommitment => p.date !== null && p.date <= horizon)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export interface FamilySummary {
  kids: KidPlan[];
  /** Total still to put in this year across the kids for every full grant. */
  kidsToFullGrant: number;
  kidsPerMonth: number;
  /** The person's monthly part of shared household costs. */
  sharedMonthly: number;
  upcoming: SharedCommitment[];
  /** True when there's anything family-related to show. */
  any: boolean;
}

export function familySummary(resp: RespChild[], mine: MyShared | null, todayIso: string): FamilySummary {
  const kids = kidPlans(resp, todayIso);
  const upcoming = upcomingShared(mine, todayIso);
  return {
    kids,
    kidsToFullGrant: r2(kids.reduce((s, k) => s + k.toFullGrant, 0)),
    kidsPerMonth: r2(kids.reduce((s, k) => s + k.perMonth, 0)),
    sharedMonthly: mine?.monthly ?? 0,
    upcoming,
    any: kids.length > 0 || (mine !== null && (mine.monthly > 0 || upcoming.length > 0)),
  };
}
