/**
 * The shared profile: what you tell Anna once, so every tool can read it.
 * One change (a raise, new spending) carries into every tool. See docs/MVP.md.
 * Kept in this browser, and in the account for signed-in users (own row only, RLS).
 */
import { BANK_IDS, PLAN_IDS } from "../accounts/banks";
import { EMPTY_STACKS, parseStacks, type StackPrefs } from "../dashboard/stacks";
import { z } from "zod";
import { SPEND_CATEGORIES, type MonthlySpend, type SpendCategory, type TravelHabit } from "../cards/engine";
import { rememberCategories } from "../statement/parse";
import { PROVINCE_CODES, type ProvinceCode } from "../tax/provinces";
import { EMPTY_BUDGET, hasBudget, parseBudget, type Budget } from "../budget/schema";
import { EMPTY_IDLE_CASH, type IdleCash } from "../cash/engine";
import { ASSET_KINDS, MAX_ASSETS, MAX_FEE_PCT, type Asset } from "../networth/engine";
import { MAX_HISTORY, type WorthPoint } from "../networth/history";
import { EMPTY_MIX, type Mix } from "../networth/mix";
import { EMPTY_INPUTS, type TaxInputs } from "../tax/engine";
import { CURRENT_TAX_YEAR, TAX_YEARS, type TaxYear } from "../tax/years";
import { CPP } from "../pensions/engine";
import { LEAVE_PLANS, type LeavePlan } from "../family/leave";
import { EMPTY_SETUP, parseSetup, type SetupAnswers } from "./setup";
import { linkedSchema, withLinked, type Linked } from "./source";
import { parseGoals, type Goal } from "../goals/schema";
import { EMPTY_AIMS, parseAims, type Aims } from "./aims";
import { parseTour, type TourState } from "./tour";
import { cleanText } from "../security/text";
import { EMPTY_CREDIT, parseCredit, type CreditHistory } from "../credit/estimate";
import { EMPTY_BROKERAGE, parseBrokerage, type BrokerageSetup } from "../brokerage/engine";
import { EMPTY_NOTICE, parseSavedNotice, type SavedNotice } from "../notice/saved";
import { EMPTY_RAINY, hasRainy, parseRainy, type RainyDay } from "../rainy/schema";
import { EMPTY_NEW_PLACE, hasNewPlace, parseNewPlace, type NewPlace } from "../housing/placeSchema";

export const PROFILE_STORAGE_KEY = "anna_profile_v1";

export interface Profile {
  province: ProvinceCode;
  /** Yearly employment income before tax. */
  income: number;
  /** What you plan to put in your RRSP this year. */
  rrsp: number;
  /** Monthly spending by category. */
  spend: MonthlySpend;
  /** Card id from Anna's list, "none" for no rewards, "other" for one Anna doesn't have yet. */
  currentCard: string;
  travel: TravelHabit;
  /** RRSP deduction limit from the latest notice of assessment. */
  rrspRoom: number;
  /** TFSA contribution room, from CRA My Account. */
  tfsaRoom: number;
  /** FHSA participation room this year. */
  fhsaRoom: number;
  /** The living budget: pay schedule, regular costs, planned expenses and changes. */
  budget: Budget;
  /** Who's in the household, for benefits that depend on family income and children. */
  household: Household;
  /** Opt-in reminders. Sending is off until Dimitri picks an email service. */
  reminders: Reminders;
  /** What's owed on debts whose rate follows prime (variable mortgage, line of credit). */
  variableDebt: number;
  /** What you own, typed by hand, for the net worth page and the fee check. */
  assets: Asset[];
  /** Target mix of stocks, bonds and cash, in percent, for the rebalance helper. */
  targetMix: Mix;
  /** Net worth by month, for the history chart. */
  worthHistory: WorthPoint[];
  /** Cash that sits in chequing and the rates on both sides, for "money in the wrong bucket". */
  idleCash: IdleCash;
  /** Ontario home costs and situation, for the Ontario Trillium benefit parts. */
  home: HomeCosts;
  /** Cards and loans with a balance, for "Where your next $1,000 goes". Up to MAX_DEBTS. */
  debts: Debt[];
  /** What has gone into registered accounts, for the registered account guard. */
  guard: GuardLog;
  /** Monthly student loan payment, for the student loan payment check. */
  studentLoanPayment: number;
  /** Which dashboard stacks show, in what order. */
  stacks: StackPrefs;
  /** Opted in to anonymous counts of checks run (no amounts, nothing about the person). Off by default. */
  countChecks: boolean;
  /** Categories the person changed on a statement, by merchant name, kept for their next statement. */
  merchantCategories: Record<string, SpendCategory>;
  /** Tax slip and receipt figures from the tax calculator. Province, income and RRSP live above, once. */
  taxReturn: TaxReturn;
  /** What the pension timing tool needs: expected CPP at 65, years in Canada, other retirement income, age to plan to. */
  pensions: PensionPlan;
  /** Year the person turned 18, for TFSA room when they never put money in one (0 when not given). */
  turned18: number;
  /** Spending in other currencies, for the currency cost check. */
  fx: FxHabits;
  /** Parental leave plan, for the leave pay planner. */
  leave: LeavePrefs;
  /** Chequing plans the person holds (ids from lib/accounts/banks.ts), for card fee rebates. */
  bankPlans: string[];
  /** Goals up to 10 years out, each a monthly set-aside in the living budget (lib/goals/). */
  goals: Goal[];
  /** The first run's setup answers (cards, household, investments or pension, shared costs); each turns on its stacks. */
  setup: SetupAnswers;
  /** Setup part 2's answers (what you want from Anna, horizon, what's next, pace) and whether it's done or put off (lib/profile/aims.ts). */
  aims: Aims;
  /** What the credit estimate needs beyond cards and loans (missed payments, oldest account, applications) and the person's own score (lib/credit/estimate.ts). */
  credit: CreditHistory;
  /** Which brokerage, the cash left uninvested there and the rate it earns, for the true cost of your brokerage (lib/brokerage/engine.ts). */
  brokerage: BrokerageSetup;
  /** The quick tour after setup: "" none, "due" Home shows it, "seen" skipped or finished (lib/profile/tour.ts). */
  tour: TourState;
  /** Figures read from the latest notice of assessment, never the file or its text (lib/notice/saved.ts). */
  notice: SavedNotice;
  /** How the person sets their rainy day fund's target (idea 42, lib/rainy/schema.ts); what's saved is the goal of kind "emergency". */
  rainyDay: RainyDay;
  /** The place the person is trying out, to rent or buy (idea 50, lib/housing/newPlace.ts). */
  newPlace: NewPlace;
}

/** Every tax calculator figure except province, employment income and RRSP, which the profile keeps at the top level. */
export type TaxReturn = Omit<TaxInputs, "province" | "employment" | "rrsp" | "year"> & { year: TaxYear };
type TaxReturnNumber = keyof Omit<TaxReturn, "provCredits" | "year">;
export const TAX_RETURN_NUMBERS = Object.keys(EMPTY_INPUTS).filter(
  (k) => !["province", "employment", "rrsp", "year", "provCredits"].includes(k),
) as TaxReturnNumber[];
export const EMPTY_TAX_RETURN: TaxReturn = {
  ...(Object.fromEntries(TAX_RETURN_NUMBERS.map((k) => [k, 0])) as Record<TaxReturnNumber, number>),
  provCredits: {},
  year: CURRENT_TAX_YEAR,
};

export interface PensionPlan {
  /** Monthly CPP at 65, from the Service Canada statement of contributions. */
  cppAt65: number;
  /** Years lived in Canada after 18, for OAS. */
  yearsInCanada: number;
  /** Other yearly income in retirement, for the OAS recovery tax. */
  otherIncome: number;
  /** Age to count to. */
  untilAge: number;
}
export const EMPTY_PENSIONS: PensionPlan = { cppAt65: CPP.average65, yearsInCanada: 40, otherIncome: 0, untilAge: 90 };

export interface FxHabits {
  /** Yearly spending in other currencies, in Canadian dollars. */
  yearly: number;
  /** Size of a typical transfer to another currency. */
  size: number;
  /** The person's own card or bank fee in percent, as typed ("" when not given; 0 is a real answer). */
  own: string;
}
export const EMPTY_FX: FxHabits = { yearly: 0, size: 0, own: "" };

export interface LeavePrefs {
  /** First day of leave, YYYY-MM-DD ("" when not given). */
  start: string;
  /** The plan picked; "" means the first plan offered in the person's province. */
  plan: LeavePlan | "";
  birthParent: boolean;
  /** Parental weeks; null means the longest the plan allows. */
  weeks: number | null;
  /** Employer top-up, percent of salary. */
  topUpPct: number;
  topUpWeeks: number;
}
export const EMPTY_LEAVE: LeavePrefs = { start: "", plan: "", birthParent: true, weeks: null, topUpPct: 0, topUpWeeks: 0 };

export const HEADS_UP_DAYS = [0, 1, 3, 7] as const;
export type HeadsUpDays = (typeof HEADS_UP_DAYS)[number];

export interface Reminders {
  /** A weekly "what's coming" email. */
  weekly: boolean;
  /** A heads-up this many days before each bill and planned expense; 0 is off. */
  headsUpDays: HeadsUpDays;
}

export const EMPTY_REMINDERS: Reminders = { weekly: false, headsUpDays: 0 };

export interface Household {
  /** Married or living common-law. */
  partner: boolean;
  /** The partner's yearly income before tax. */
  partnerIncome: number;
  childrenUnder6: number;
  /** Children aged 6 to 17. */
  children6to17: number;
}

export const EMPTY_HOUSEHOLD: Household = { partner: false, partnerIncome: 0, childrenUnder6: 0, children6to17: 0 };

export const MAX_CHILDREN = 10;

// Idea 49 (Dimitri, Dec 23, 2026): every kind of debt a person carries, so the payoff order can compare them.
// "loan" stays for anything else (and for profiles saved before Dec 23).
export const DEBT_KINDS = ["card", "line", "heloc", "car", "personal", "student", "mortgage", "loan"] as const;
export type DebtKind = (typeof DEBT_KINDS)[number];
// isRevolving and creditKind live in lib/profile/debtKinds.ts, so the credit engine needs nothing from this file at run time.

export interface Debt {
  kind: DebtKind;
  /** What's owed now. */
  balance: number;
  /** Yearly interest rate, in percent (20.99 for 20.99%). */
  rate: number;
  /** Credit limit, for cards and lines (0 when not given). */
  limit?: number;
  /** Day of the month the card's statement is made (1 to 31; 0 when not given). */
  statementDay?: number;
  /** Set when a connection wrote the balance (lib/profile/source.ts); absent when the person typed it. */
  linked?: Linked;
}

export const MAX_DEBTS = 5;

export interface HomeCosts {
  /** Rent paid for the home in the last tax year. */
  rentPaid: number;
  /** Property tax paid for the home in the last tax year. */
  propertyTax: number;
  /** 64 or older on December 31 of the last tax year (either partner, for a couple). */
  senior: boolean;
  /** Lived in Northern Ontario on December 31 of the last tax year. */
  northernOntario: boolean;
  /** Has access to private dental coverage (work, pension, a family member's plan or one they bought). */
  dentalCoverage: boolean;
}

export interface RespChild {
  name: string;
  /** Everything put in for this child by everyone, withdrawals included, since the plan opened. */
  lifetimeIn: number;
  /** Put in this calendar year. */
  yearIn: number;
  /** Age at the end of this year. */
  age: number;
}

export interface GuardLog {
  /** Put in a TFSA this year. */
  tfsaIn: number;
  /** Taken out of a TFSA this year. */
  tfsaOut: number;
  /** RRSP contributions not yet deducted, since the notice of assessment's limit. */
  rrspIn: number;
  /** Put in an FHSA this year. */
  fhsaIn: number;
  resp: RespChild[];
}

export const MAX_RESP_CHILDREN = 6;
export const EMPTY_GUARD: GuardLog = { tfsaIn: 0, tfsaOut: 0, rrspIn: 0, fhsaIn: 0, resp: [] };

export const EMPTY_HOME: HomeCosts = { rentPaid: 0, propertyTax: 0, senior: false, northernOntario: false, dentalCoverage: false };
/** Rates above this are taken as a typo. */
export const MAX_DEBT_RATE = 60;

export const EMPTY_PROFILE: Profile = {
  province: "QC",
  income: 0,
  rrsp: 0,
  spend: {},
  currentCard: "none",
  travel: "sometimes",
  rrspRoom: 0,
  tfsaRoom: 0,
  fhsaRoom: 0,
  budget: EMPTY_BUDGET,
  household: EMPTY_HOUSEHOLD,
  reminders: EMPTY_REMINDERS,
  variableDebt: 0,
  assets: [],
  worthHistory: [],
  targetMix: EMPTY_MIX,
  idleCash: EMPTY_IDLE_CASH,
  home: EMPTY_HOME,
  debts: [],
  guard: EMPTY_GUARD,
  studentLoanPayment: 0,
  stacks: EMPTY_STACKS,
  countChecks: false,
  merchantCategories: {},
  taxReturn: EMPTY_TAX_RETURN,
  pensions: EMPTY_PENSIONS,
  turned18: 0,
  fx: EMPTY_FX,
  leave: EMPTY_LEAVE,
  goals: [],
  bankPlans: [],
  setup: EMPTY_SETUP,
  aims: EMPTY_AIMS,
  credit: EMPTY_CREDIT,
  brokerage: EMPTY_BROKERAGE,
  tour: "",
  notice: EMPTY_NOTICE,
  rainyDay: EMPTY_RAINY,
  newPlace: EMPTY_NEW_PLACE,
};

const MAX_AMOUNT = 100_000_000;
const amount = z.coerce.number().catch(0).transform((n) => (Number.isFinite(n) && n > 0 ? Math.min(n, MAX_AMOUNT) : 0));

/** A yearly interest rate in percent, 0 to 30, to two decimals. */
const rate = (raw: unknown) => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.min(Math.round(n * 100) / 100, 30) : 0;
};

/** A percent from 0 to 100, to one decimal. */
const percent = (raw: unknown) => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.min(Math.round(n * 10) / 10, 100) : 0;
};

/** One month of net worth history; a bad entry is dropped on its own, not the whole list. */
const worthPointSchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  net: z.coerce
    .number()
    .refine(Number.isFinite)
    .transform((n) => Math.max(-MAX_AMOUNT, Math.min(MAX_AMOUNT, Math.round(n * 100) / 100))),
  note: z.unknown().transform((s) => cleanText(s, 60)),
});

/** A whole or decimal number from 0 to max; a missing value takes the default. */
const bounded = (fallback: number, max: number, whole = false) =>
  z.unknown().optional().transform((raw) => {
    if (raw === undefined || raw === null || raw === "") return fallback;
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return 0;
    const v = Math.min(n, max);
    return whole ? Math.floor(v) : Math.round(v * 100) / 100;
  });

const taxReturnSchema = z
  .object({
    ...(Object.fromEntries(TAX_RETURN_NUMBERS.map((k) => [k, amount])) as Record<TaxReturnNumber, typeof amount>),
    provCredits: z
      .record(z.string(), z.unknown())
      .catch({})
      .transform((raw) => {
        const out: Record<string, number> = {};
        for (const [k, v] of Object.entries(raw)) {
          const n = amount.parse(v);
          if (/^[a-zA-Z]{1,40}$/.test(k) && n > 0) out[k] = n;
        }
        return out;
      }),
    year: z.coerce.number().catch(CURRENT_TAX_YEAR).transform((n): TaxYear => ((TAX_YEARS as readonly number[]).includes(n) ? (n as TaxYear) : CURRENT_TAX_YEAR)),
  })
  .catch(EMPTY_TAX_RETURN);

const childCount = z.coerce.number().catch(0).transform((n) => (Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), MAX_CHILDREN) : 0));

const spendSchema = z
  .record(z.string(), z.unknown())
  .catch({})
  .transform((raw) => {
    const out: MonthlySpend = {};
    for (const c of SPEND_CATEGORIES) {
      const v = amount.parse(raw[c]);
      if (v > 0) out[c] = v;
    }
    return out;
  });

const profileSchema = z.object({
  province: z.enum(PROVINCE_CODES as [ProvinceCode, ...ProvinceCode[]]).catch(EMPTY_PROFILE.province),
  income: amount,
  rrsp: amount,
  spend: spendSchema,
  currentCard: z.string().regex(/^[a-z0-9-]{1,60}$/).catch(EMPTY_PROFILE.currentCard),
  travel: z.enum(["no", "sometimes", "often"]).catch(EMPTY_PROFILE.travel),
  rrspRoom: amount,
  tfsaRoom: amount,
  fhsaRoom: amount,
  budget: z.unknown().transform(parseBudget),
  household: z
    .object({
      partner: z.boolean().catch(false),
      partnerIncome: amount,
      childrenUnder6: childCount,
      children6to17: childCount,
    })
    .catch(EMPTY_HOUSEHOLD)
    .transform((h) => (h.partner ? h : { ...h, partnerIncome: 0 })),
  reminders: z
    .object({
      weekly: z.boolean().catch(false),
      headsUpDays: z.coerce
        .number()
        .catch(0)
        .transform((n): HeadsUpDays => ((HEADS_UP_DAYS as readonly number[]).includes(n) ? (n as HeadsUpDays) : 0)),
    })
    .catch(EMPTY_REMINDERS),
  variableDebt: amount,
  assets: z
    .array(
      z.object({
        kind: z.enum(ASSET_KINDS).catch("other"),
        name: z.unknown().transform((s) => cleanText(s, 40)),
        value: amount,
        feePct: z.unknown().transform((raw) => {
          const n = Number(raw);
          return Number.isFinite(n) && n > 0 ? Math.min(Math.round(n * 100) / 100, MAX_FEE_PCT) : 0;
        }),
        accountFee: amount,
        interest: amount,
        eligDiv: amount,
        nonEligDiv: amount,
        stocksPct: z.unknown().transform(percent),
        bank: z.enum(BANK_IDS).optional().catch(undefined),
        linked: linkedSchema,
      }),
    )
    .catch([])
    .transform((a) => a.slice(0, MAX_ASSETS).map(withLinked)),
  targetMix: z
    .object({ stocks: z.unknown().transform(percent), bonds: z.unknown().transform(percent), cash: z.unknown().transform(percent) })
    .catch(EMPTY_MIX),
  worthHistory: z
    .array(z.unknown())
    .catch([])
    .transform((items) =>
      items
        .map((raw) => worthPointSchema.safeParse(raw))
        .flatMap((r) => (r.success ? [r.data] : []))
        .slice(-MAX_HISTORY),
    ),
  idleCash: z
    .object({ balance: amount, chequingRate: z.unknown().transform(rate), savingsRate: z.unknown().transform(rate) })
    .catch(EMPTY_IDLE_CASH),
  home: z
    .object({ rentPaid: amount, propertyTax: amount, senior: z.boolean().catch(false), northernOntario: z.boolean().catch(false), dentalCoverage: z.boolean().catch(false) })
    .catch(EMPTY_HOME),
  debts: z
    .array(
      z.object({
        kind: z.enum(DEBT_KINDS).catch("card"),
        balance: amount,
        rate: z.coerce.number().catch(0).transform((n) => (Number.isFinite(n) && n > 0 ? Math.min(Math.round(n * 100) / 100, MAX_DEBT_RATE) : 0)),
        limit: amount,
        statementDay: z.coerce.number().catch(0).transform((n) => (Number.isFinite(n) && n >= 1 && n <= 31 ? Math.floor(n) : 0)),
        linked: linkedSchema,
      }),
    )
    .catch([])
    .transform((d) => d.slice(0, MAX_DEBTS).map(withLinked)),
  guard: z
    .object({
      tfsaIn: amount,
      tfsaOut: amount,
      rrspIn: amount,
      fhsaIn: amount,
      resp: z
        .array(z.unknown())
        .catch([])
        .transform((items) =>
          items
            .map((raw) =>
              z
                .object({
                  name: z.unknown().transform((v) => cleanText(v, 40)),
                  lifetimeIn: amount,
                  yearIn: amount,
                  age: z.coerce.number().catch(0).transform((n) => (Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 40) : 0)),
                })
                .safeParse(raw),
            )
            .flatMap((r) => (r.success ? [r.data] : []))
            .slice(0, MAX_RESP_CHILDREN),
        ),
    })
    .catch(EMPTY_GUARD),
  studentLoanPayment: amount,
  stacks: z.unknown().transform(parseStacks),
  countChecks: z.boolean().catch(false),
  merchantCategories: z
    .record(z.string(), z.unknown())
    .catch({})
    .transform((raw) => rememberCategories({}, raw as Record<string, SpendCategory>)),
  taxReturn: taxReturnSchema,
  bankPlans: z
    .array(z.unknown())
    .catch([])
    .transform((ids) => [...new Set(ids.filter((id): id is string => typeof id === "string" && PLAN_IDS.includes(id)))]),
  pensions: z
    .object({
      cppAt65: bounded(EMPTY_PENSIONS.cppAt65, 10_000),
      yearsInCanada: bounded(EMPTY_PENSIONS.yearsInCanada, 60, true),
      otherIncome: bounded(0, MAX_AMOUNT),
      untilAge: bounded(EMPTY_PENSIONS.untilAge, 105, true),
    })
    .catch(EMPTY_PENSIONS),
  turned18: z.coerce.number().catch(0).transform((n) => (Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 9999) : 0)),
  fx: z
    .object({
      yearly: amount,
      size: amount,
      own: z.string().catch("").transform((s) => (/^\d{0,3}([.,]\d{0,6})?$/.test(s.trim()) ? s.trim() : "")),
    })
    .catch(EMPTY_FX),
  leave: z
    .object({
      start: z.string().catch("").transform((s) => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "")),
      plan: z.enum(LEAVE_PLANS).or(z.literal("")).catch(""),
      birthParent: z.boolean().catch(true),
      weeks: z.unknown().optional().transform((raw) => {
        if (raw === null || raw === undefined || raw === "") return null;
        const n = Number(raw);
        return Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n), 80) : null;
      }),
      topUpPct: bounded(0, 100),
      topUpWeeks: bounded(0, 80, true),
    })
    .catch(EMPTY_LEAVE),
  goals: z.unknown().transform(parseGoals),
  setup: z.unknown().transform(parseSetup),
  aims: z.unknown().transform(parseAims),
  credit: z.unknown().transform(parseCredit),
  brokerage: z.unknown().transform(parseBrokerage),
  tour: z.unknown().transform(parseTour),
  notice: z.unknown().transform(parseSavedNotice),
  rainyDay: z.unknown().transform(parseRainy),
  newPlace: z.unknown().transform(parseNewPlace),
});

/** Reads a stored profile safely: anything missing or malformed falls back to the empty value. */
export function parseProfile(raw: unknown): Profile {
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return EMPTY_PROFILE;
    }
  }
  if (!raw || typeof raw !== "object") return EMPTY_PROFILE;
  const result = profileSchema.safeParse({ ...EMPTY_PROFILE, ...(raw as object) });
  return result.success ? result.data : EMPTY_PROFILE;
}

/** True once there's anything worth showing back to the user. */
export function hasDetails(p: Profile): boolean {
  return p.income > 0 || p.rrsp > 0 || Object.keys(p.spend).length > 0 || p.currentCard !== "none" || p.rrspRoom > 0 || p.tfsaRoom > 0 || p.fhsaRoom > 0 || hasBudget(p.budget) || hasHousehold(p.household) || p.variableDebt > 0 || p.debts.some((d) => d.balance > 0) || p.home.rentPaid > 0 || p.home.propertyTax > 0 || p.idleCash.balance > 0 || p.assets.some((a) => a.value > 0) || hasTaxReturn(p.taxReturn) || p.turned18 > 0 || p.fx.yearly > 0 || p.leave.start !== "" || p.goals.length > 0 || JSON.stringify(p.credit) !== JSON.stringify(EMPTY_CREDIT) || p.brokerage.id !== "" || p.brokerage.cash > 0 || hasRainy(p.rainyDay) || hasNewPlace(p.newPlace) || JSON.stringify(p.pensions) !== JSON.stringify(EMPTY_PENSIONS) || p.notice.taxYear > 0 || p.bankPlans.length > 0;
}

/** True once any tax slip or receipt figure is in. */
export function hasTaxReturn(r: TaxReturn): boolean {
  return TAX_RETURN_NUMBERS.some((k) => r[k] > 0) || Object.keys(r.provCredits).length > 0;
}

/** True once the person has told Anna about a partner or children. */
export function hasHousehold(h: Household): boolean {
  return h.partner || h.childrenUnder6 > 0 || h.children6to17 > 0;
}
