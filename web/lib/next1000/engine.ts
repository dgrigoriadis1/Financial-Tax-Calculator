/**
 * Where your next $1,000 goes: the same amount put in an RRSP, an FHSA, a
 * TFSA or on a debt, compared side by side. Your options compared, not advice.
 *
 * What comes back is worked out with the engines the other tools use, so the
 * numbers match them:
 * - Tax back: the tax calculator, with the deduction added (RRSP, FHSA).
 * - Benefits: the benefits check, run again with net income lowered by the
 *   deduction. The Canada workers benefit and Québec's work premium come with
 *   the tax return; the Canada Groceries and Essentials Benefit (formerly the GST/HST credit), Canada child benefit and Ontario
 *   credits are paid from July of the next year, for twelve months. Anna uses
 *   this year's benefit amounts; the next ones are set each July.
 * - Debt: the interest a payment saves over the next twelve months.
 * Québec's solidarity credit also goes up when net income goes down, but its
 * reduction rate isn't published, so it is left out and flagged instead.
 */
import { checkBenefits, type BenefitId } from "../benefits/engine";
import type { Debt, HomeCosts, Household, Profile } from "../profile/schema";
import { calculateTax, EMPTY_INPUTS } from "../tax/engine";
import type { ProvinceCode } from "../tax/provinces";
import { CURRENT_TAX_YEAR } from "../tax/years";

/** When the formulas behind this tool were last read at their source. */
export const NEXT_CHECKED_ON = "2026-12-19";

export type OptionId = "rrsp" | "fhsa" | "tfsa" | "debt";
/** fits: all of it. partly: only `amount` fits. none: no room left. unknown: room not entered, so Anna can't check. */
export type RoomCheck = "fits" | "partly" | "none" | "unknown";

export interface NextInputs {
  province: ProvinceCode;
  /** Yearly employment income. */
  income: number;
  /** RRSP contribution already planned this year (the money check's figure). */
  rrspPlanned: number;
  /** RRSP deduction limit; 0 = not entered. */
  rrspRoom: number;
  /** TFSA room; 0 = not entered. */
  tfsaRoom: number;
  /** FHSA room; 0 = no FHSA, so the option isn't shown. */
  fhsaRoom: number;
  household?: Household;
  /** Ontario home costs, for the energy and property tax credit. */
  home?: HomeCosts;
  debts: Debt[];
  /** How much there is to put somewhere. */
  amount: number;
}

export interface BenefitChange {
  id: BenefitId;
  /** Yearly change in what the benefit pays; positive is more. */
  change: number;
}

export interface NextOption {
  id: OptionId;
  /** For a debt, its place in the profile's list. */
  debtIndex?: number;
  /** What goes in: the amount, or less when the room or the balance is smaller. */
  amount: number;
  room: RoomCheck;
  /** Less income tax for this year. */
  taxBack: number;
  /** More Canada workers benefit or Québec work premium, paid with the return. */
  withReturn: number;
  /** More Canada Groceries and Essentials Benefit, child benefit and provincial credits, over the twelve months from July next year. */
  benefitsLater: number;
  /** Interest not paid over the next twelve months. */
  interestSaved: number;
  /** Everything above added up. */
  total: number;
  benefitChanges: BenefitChange[];
  /** Québec: the solidarity credit may add a little more, not counted. */
  solidarityMayAdd: boolean;
}

export interface NextResult {
  amount: number;
  options: NextOption[];
  /** The option that brings the most back in the next year; null when none brings anything. */
  top: NextOption | null;
}

/** Paid with the tax return; the rest of the benefits come monthly or quarterly from July. */
const WITH_RETURN: BenefitId[] = ["cwb", "qcWorkPremium"];

const round2 = (n: number) => Math.round(n * 100) / 100;
const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** Income tax saved by deducting `amount` more, on top of what's already deducted. */
export function taxSaved(province: ProvinceCode, income: number, already: number, amount: number, field: "rrsp" | "fhsa"): number {
  if (income <= 0 || amount <= 0) return 0;
  const base = { ...EMPTY_INPUTS, province, year: CURRENT_TAX_YEAR, employment: income, rrsp: Math.min(already, income) };
  const room = Math.max(0, income - base.rrsp);
  const after = { ...base, [field]: field === "rrsp" ? base.rrsp + Math.min(amount, room) : Math.min(amount, room) };
  return round2(Math.max(0, calculateTax(base).totalTax - calculateTax(after).totalTax));
}

/** How each benefit Anna can work out changes when net income drops by `deduction`. */
export function benefitChanges(province: ProvinceCode, income: number, already: number, deduction: number, household?: Household, home?: HomeCosts): BenefitChange[] {
  if (deduction <= 0) return [];
  const net = Math.max(0, income - already);
  const at = (n: number) => {
    const m = new Map<BenefitId, number>();
    for (const b of checkBenefits({ province, income: n, workIncome: income, household, rentPaid: home?.rentPaid, propertyTax: home?.propertyTax, senior: home?.senior, northernOntario: home?.northernOntario })) m.set(b.id, b.estimate ?? 0);
    return m;
  };
  const before = at(net);
  const after = at(Math.max(0, net - deduction));
  const out: BenefitChange[] = [];
  for (const [id, v] of after) {
    const change = round2(v - (before.get(id) ?? 0));
    if (change !== 0) out.push({ id, change });
  }
  return out;
}

function roomFor(amount: number, room: number | null): { put: number; room: RoomCheck } {
  if (room == null) return { put: amount, room: "unknown" };
  if (room <= 0) return { put: 0, room: "none" };
  return room >= amount ? { put: amount, room: "fits" } : { put: room, room: "partly" };
}

function deductionOption(id: "rrsp" | "fhsa", put: number, room: RoomCheck, i: NextInputs): NextOption {
  const taxBack = taxSaved(i.province, i.income, i.rrspPlanned, put, id);
  const changes = benefitChanges(i.province, i.income, i.rrspPlanned, Math.min(put, Math.max(0, i.income - i.rrspPlanned)), i.household, i.home);
  const withReturn = round2(changes.filter((c) => WITH_RETURN.includes(c.id)).reduce((s, c) => s + c.change, 0));
  const benefitsLater = round2(changes.filter((c) => !WITH_RETURN.includes(c.id)).reduce((s, c) => s + c.change, 0));
  return {
    id,
    amount: put,
    room,
    taxBack,
    withReturn,
    benefitsLater,
    interestSaved: 0,
    total: round2(taxBack + withReturn + benefitsLater),
    benefitChanges: changes,
    solidarityMayAdd: i.province === "QC" && put > 0 && i.income > 0,
  };
}

export function compareNext(raw: NextInputs): NextResult {
  const amount = pos(raw.amount);
  const i = { ...raw, income: pos(raw.income), rrspPlanned: pos(raw.rrspPlanned), amount };
  const options: NextOption[] = [];

  const rrspLeft = i.rrspRoom > 0 ? Math.max(0, i.rrspRoom - i.rrspPlanned) : null;
  const rrsp = roomFor(amount, rrspLeft);
  options.push(deductionOption("rrsp", rrsp.put, rrsp.room, i));

  if (i.fhsaRoom > 0) {
    const fhsa = roomFor(amount, i.fhsaRoom);
    options.push(deductionOption("fhsa", fhsa.put, fhsa.room, i));
  }

  const tfsa = roomFor(amount, i.tfsaRoom > 0 ? i.tfsaRoom : null);
  options.push({ id: "tfsa", amount: tfsa.put, room: tfsa.room, taxBack: 0, withReturn: 0, benefitsLater: 0, interestSaved: 0, total: 0, benefitChanges: [], solidarityMayAdd: false });

  i.debts.forEach((d, debtIndex) => {
    if (d.balance <= 0 || d.rate <= 0) return;
    const put = Math.min(amount, d.balance);
    const interestSaved = round2((put * d.rate) / 100);
    options.push({
      id: "debt",
      debtIndex,
      amount: put,
      room: put < amount ? "partly" : "fits",
      taxBack: 0,
      withReturn: 0,
      benefitsLater: 0,
      interestSaved,
      total: interestSaved,
      benefitChanges: [],
      solidarityMayAdd: false,
    });
  });

  // On a tie the FHSA goes first: the same money back now, and taking it out for a first home isn't taxed.
  const beats = (o: NextOption, best: NextOption) => o.total > best.total || (o.total === best.total && o.id === "fhsa" && best.id === "rrsp");
  const top = options.reduce<NextOption | null>((best, o) => (o.total > 0 && (!best || beats(o, best)) ? o : best), null);
  return { amount, options, top };
}

/** The comparison for the shared profile, as the dashboard and money check show it. */
export function compareForProfile(p: Pick<Profile, "province" | "income" | "rrsp" | "rrspRoom" | "tfsaRoom" | "fhsaRoom" | "household" | "home" | "debts">, amount = 1000): NextResult {
  return compareNext({ province: p.province, income: p.income, rrspPlanned: p.rrsp, rrspRoom: p.rrspRoom, tfsaRoom: p.tfsaRoom, fhsaRoom: p.fhsaRoom, household: p.household, home: p.home, debts: p.debts, amount });
}

/** Dictionary key for an option's name; a debt adds its kind and rate. */
export function optionLabel(o: NextOption, debts: Debt[], words: { optRrsp: string; optFhsa: string; optTfsa: string; optDebt: string; kinds: Record<Debt["kind"], string> }, pct: (n: number) => string): string {
  if (o.id === "rrsp") return words.optRrsp;
  if (o.id === "fhsa") return words.optFhsa;
  if (o.id === "tfsa") return words.optTfsa;
  const d = debts[o.debtIndex ?? 0];
  return words.optDebt.split("{kind}").join(words.kinds[d.kind]).split("{rate}").join(pct(d.rate));
}

/** One debt in the payoff order: what it costs a year at its rate, on what's owed now and on each $100 of it. */
export interface DebtCost {
  /** Its place in the profile's debts list, from 0. */
  index: number;
  kind: Debt["kind"];
  rate: number;
  balance: number;
  /** Yearly interest on what's owed now, at the yearly rate (before any tax credit), to the dollar. */
  yearly: number;
  /** Yearly interest the amount paid down would stop costing: the rate on the amount, or on the balance if smaller. */
  saved: number;
}

/**
 * Idea 49 (Dimitri, Dec 23, 2026; design step 18): what paying down an amount would save on each debt. The debts with a balance and a
 * rate, from the highest yearly rate to the lowest (on a tie, the bigger balance first). Facts only: what each costs,
 * never which to pay.
 */
export function debtCostOrder(debts: ReadonlyArray<Debt>, amount: number): DebtCost[] {
  const pay = Math.max(0, amount);
  return debts
    .map((d, index) => ({ index, kind: d.kind, rate: d.rate, balance: d.balance, yearly: Math.round((d.balance * d.rate) / 100), saved: Math.round((Math.min(pay, d.balance) * d.rate) / 100) }))
    .filter((d) => d.balance > 0 && d.rate > 0)
    .sort((a, b) => b.rate - a.rate || b.balance - a.balance || a.index - b.index);
}
