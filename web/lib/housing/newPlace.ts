/**
 * Try a new place (idea 50, Dimitri, Dec 23, 2026: a rent or mortgage calculator for people who
 * don't have one, with the average rent by city and part of the city feeding the budget, and a
 * moving-out goal with boxes for the costs; design step 18). What the person tries is kept in the
 * one profile (field `newPlace`) so it's still there next time; nothing here changes the budget
 * until they plan the move. Pure functions, no React.
 */
import { buildPlan, monthlyShare } from "../budget/engine";
import { plusMonths } from "../goals/engine";
import { MAX_GOALS, type Goal, type GoalCost } from "../goals/schema";
import type { Profile } from "../profile/schema";
import type { ProvinceCode } from "../tax/provinces";
import { mortgage, POSTED_FIVE_YEAR, type MortgageResult } from "./mortgage";
import type { NewPlace } from "./placeSchema";
import { closingCosts, type ClosingCosts } from "./closing";
import { monthlyAverage, type InsuranceTenure } from "./insurance";
import { DEFAULT_CITY, findCity, RENT_CITIES, type RentCity } from "./rents";

export * from "./placeSchema";

/** The city tried: the one picked, else the biggest one in the person's province. */
export const placeCity = (p: NewPlace, province: ProvinceCode): RentCity => findCity(p.city) ?? findCity(DEFAULT_CITY[province]) ?? RENT_CITIES[0];

export interface RentLookup {
  city: RentCity;
  /** The zone, when one is picked and still in CMHC's table. */
  zone: string;
  /** The average for the size there; null when CMHC gives no reliable figure. */
  average: number | null;
  /** The zone has no figure for this size, so the city's average is shown. */
  fromCity: boolean;
}

/** The average rent for the place tried: the zone's, or the city's when the zone has none for that size. */
export function rentFor(p: NewPlace, province: ProvinceCode): RentLookup {
  const city = placeCity(p, province);
  const zone = city.zones?.find((z) => z.name === p.zone);
  const zoned = zone?.rent[p.size];
  if (zone && zoned) return { city, zone: zone.name, average: zoned, fromCity: false };
  return { city, zone: zone?.name ?? "", average: city.rent[p.size] ?? null, fromCity: Boolean(zone) };
}

/** The rate tried: the person's, else the posted 5-year rate. */
export const placeRate = (p: NewPlace): number => (p.rate > 0 ? p.rate : POSTED_FIVE_YEAR.rate);

export const placeMortgage = (p: NewPlace): MortgageResult => mortgage({ price: p.price, down: p.down, rate: placeRate(p), years: p.years });

/** The closing card for the place tried: the tax on buying in its city, insurance sales tax, quotes and credits (idea 52). */
export function placeClosing(p: NewPlace, province: ProvinceCode): ClosingCosts {
  const city = placeCity(p, province);
  const loan = placeMortgage(p);
  return closingCosts({ price: p.price, down: p.down, province: city.province, cityId: city.id, firstTime: p.firstTime, quotes: p.legalFee + p.inspection, premium: loan.insured ? loan.premium : 0 });
}

/** What owning adds a month beside the mortgage: condo fees and a twelfth of the property tax. */
export const ownCosts = (p: NewPlace): number => Math.round((p.condoFees + p.propertyTax / 12) * 100) / 100;

/** Which Statistics Canada average fits the place tried: a renter, or an owner with or without a mortgage. */
export const insuranceTenure = (p: NewPlace): InsuranceTenure =>
  p.mode === "rent" ? "renter" : placeMortgage(p).mortgage > 0 ? "ownerWithMortgage" : "ownerNoMortgage";

/** Home or tenant insurance a month: the person's own figure when they typed one, else the Canadian average for the place tried. */
export const placeInsurance = (p: NewPlace): number => (p.insurance !== null ? p.insurance : monthlyAverage(insuranceTenure(p)));

/**
 * The monthly housing cost of the place tried: the rent typed or the average, or the mortgage
 * payment plus condo fees and property tax; either way with home or tenant insurance added. A rent
 * with no figure stays 0, so the budget isn't shown insurance alone.
 */
export function newHousing(p: NewPlace, province: ProvinceCode): number {
  if (p.mode === "buy") return Math.round((placeMortgage(p).payment + ownCosts(p) + placeInsurance(p)) * 100) / 100;
  const rent = p.rent > 0 ? p.rent : (rentFor(p, province).average ?? 0);
  return rent > 0 ? Math.round((rent + placeInsurance(p)) * 100) / 100 : 0;
}

export interface BudgetCompare {
  /** A month of take-home pay; 0 when the budget has none. */
  pay: number;
  nowHousing: number;
  newHousing: number;
  /** Housing as a share of take-home pay, in percent, one decimal; null without pay. */
  nowShare: number | null;
  newShare: number | null;
  /** What's left this month after costs, set-asides and goals, now and at the new place. */
  leftNow: number;
  leftNew: number;
}

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : null);

/** Now and the new place side by side, from this month of the living budget (the same plan the budget page shows). */
export function compareBudget(p: Profile, today: string): BudgetCompare {
  const month = buildPlan({ province: p.province, income: p.income, spend: p.spend, budget: p.budget, goals: p.goals }, today, 1).months[0];
  const pay = month?.pay ?? 0;
  const bill = p.budget.bills.find((b) => b.id === p.newPlace.nowBill);
  const nowHousing = bill ? Math.round(monthlyShare(bill.amount, bill.every) * 100) / 100 : 0;
  const next = Math.round(newHousing(p.newPlace, p.province) * 100) / 100;
  const leftNow = Math.round((month?.leftOver ?? 0) * 100) / 100;
  return {
    pay,
    nowHousing,
    newHousing: next,
    nowShare: pct(nowHousing, pay),
    newShare: pct(next, pay),
    leftNow,
    leftNew: Math.round((leftNow + nowHousing - next) * 100) / 100,
  };
}

/** The cost boxes a moving-out goal starts with (design step 18); the person fills the amounts. */
export const MOVE_COSTS = ["firstRent", "truck", "furniture", "kitchen", "setup"] as const;
export type MoveCost = (typeof MOVE_COSTS)[number];
/** Buying: the cash at closing comes first, then the same moving costs as renting. */
export const BUY_MOVE_COSTS = ["downPayment", "transferTax", "insuranceTax", "legal", "inspection", "truck", "furniture", "kitchen", "setup"] as const;
export type BuyMoveCost = (typeof BUY_MOVE_COSTS)[number];

/** The person's moving-out goal: their first goal of kind "move". */
export const findMove = (goals: Goal[]): Goal | undefined => goals.find((g) => g.kind === "move");

/** Amounts known for a purchase, from the closing card, to fill the move's boxes. */
export type BuyAmounts = Partial<Record<BuyMoveCost, number>>;

/**
 * Plans the move: a goal of kind "move" with a box for each cost, landing six months out at the
 * gentler pace until the person picks a month. Renting fills the first month's rent from the place
 * tried; buying fills the down payment, the tax on buying, the sales tax on mortgage insurance and
 * any quotes from the closing card (idea 52). Answers null when the goals list is full; leaves an
 * existing move goal as it is.
 */
export function planMove(
  goals: Goal[],
  ctx: { today: string; name: string; labels: Record<MoveCost, string> & Partial<Record<BuyMoveCost, string>>; firstRent: number; newId: () => string; buy?: BuyAmounts },
): Goal[] | null {
  if (findMove(goals)) return goals;
  if (goals.length >= MAX_GOALS) return null;
  const whole = (n: number | undefined) => Math.max(0, Math.round(n ?? 0));
  const costs: GoalCost[] = ctx.buy
    ? BUY_MOVE_COSTS.map((k) => ({ id: ctx.newId(), name: ctx.labels[k] ?? k, amount: whole(ctx.buy?.[k]) }))
    : MOVE_COSTS.map((k) => ({ id: ctx.newId(), name: ctx.labels[k], amount: k === "firstRent" ? whole(ctx.firstRent) : 0 }));
  const target = costs.reduce((s, c) => s + c.amount, 0);
  return [...goals, { id: ctx.newId(), name: ctx.name, kind: "move", target, saved: 0, date: plusMonths(ctx.today.slice(0, 7), 6), pace: "around", costs }];
}
