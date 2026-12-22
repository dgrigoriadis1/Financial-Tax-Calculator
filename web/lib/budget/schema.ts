/**
 * The living budget, stored inside the shared profile. Every value is cleaned
 * on read, item by item, so one bad entry never wipes the rest.
 */
import { z } from "zod";
import { cleanText } from "../security/text";

export const PAY_FREQUENCIES = ["weekly", "biweekly", "semimonthly", "monthly"] as const;
export type PayFrequency = (typeof PAY_FREQUENCIES)[number];

export const BILL_EVERY = ["week", "2weeks", "month", "quarter", "year"] as const;
export type BillEvery = (typeof BILL_EVERY)[number];

export const PLANNED_KINDS = ["gift", "birthday", "trip", "outing", "other"] as const;
export type PlannedKind = (typeof PLANNED_KINDS)[number];

/** "debt" sends what's left to the cards and loans in the profile. */
export const SPLIT_TARGETS = ["chequing", "tfsa", "rrsp", "fhsa", "debt"] as const;
export type SplitTarget = (typeof SPLIT_TARGETS)[number];

export const MAX_ITEMS = 40;
const MAX_AMOUNT = 10_000_000;

/** A regular cost: rent, phone, insurance, or a habit like lunches out. */
export interface Bill {
  id: string;
  name: string;
  amount: number;
  every: BillEvery;
  /** Day of the month it's due (1 to 31). */
  day: number;
  /** For quarterly and yearly costs, the month it's due (1 to 12). */
  month: number;
}

/** A one-off or yearly expense to plan for: a gift, a birthday, a trip. */
export interface Planned {
  id: string;
  name: string;
  amount: number;
  /** YYYY-MM-DD */
  date: string;
  yearly: boolean;
  kind: PlannedKind;
}

/** "From this month, this amount changes": a raise, a new rent. */
export interface Change {
  id: string;
  /** "salary" or the id of a regular cost. */
  target: string;
  /** YYYY-MM */
  from: string;
  amount: number;
}

export interface Budget {
  payFrequency: PayFrequency;
  /** YYYY-MM-DD, or "" when not given. */
  nextPayday: string;
  /** Monthly deductions on the pay stub beyond tax, CPP/QPP and EI (benefits, workplace pension). */
  otherDeductions: number;
  bills: Bill[];
  planned: Planned[];
  changes: Change[];
  /** Where the paycheque split sends what's left each payday. */
  splitTo: SplitTarget;
  /** Check-ins already answered: "did this cost come out on this date?" */
  checkIns: CheckIn[];
  /** Business income after expenses for the year, when self-employed (0 when not). */
  selfEmployedNet: number;
}

/** One answered check-in: a cost and the due date it was asked about. */
export interface CheckIn {
  bill: string;
  /** YYYY-MM-DD */
  date: string;
}

export const EMPTY_BUDGET: Budget = {
  payFrequency: "biweekly",
  nextPayday: "",
  otherDeductions: 0,
  bills: [],
  planned: [],
  changes: [],
  splitTo: "chequing",
  checkIns: [],
  selfEmployedNet: 0,
};

const amount = z.coerce.number().catch(0).transform((n) => (Number.isFinite(n) && n > 0 ? Math.min(Math.round(n * 100) / 100, MAX_AMOUNT) : 0));
const id = z.string().regex(/^[a-z0-9]{1,16}$/);
const name = z.string().transform((s) => cleanText(s, 60));
const isoDate = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
const isoMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const intIn = (lo: number, hi: number, fallback: number) =>
  z.coerce.number().catch(fallback).transform((n) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : fallback));

const billSchema = z.object({
  id,
  name,
  amount,
  every: z.enum(BILL_EVERY).catch("month"),
  day: intIn(1, 31, 1),
  month: intIn(1, 12, 1),
});

const plannedSchema = z.object({
  id,
  name,
  amount,
  date: isoDate,
  yearly: z.boolean().catch(false),
  kind: z.enum(PLANNED_KINDS).catch("other"),
});

const checkInSchema = z.object({ bill: id, date: isoDate });

const changeSchema = z.object({
  id,
  target: z.string().regex(/^(salary|[a-z0-9]{1,16})$/),
  from: isoMonth,
  amount,
});

/** Keeps the valid items of a list, at most MAX_ITEMS, dropping only the broken ones. */
function listOf<T>(schema: z.ZodType<T>) {
  return z
    .array(z.unknown())
    .catch([])
    .transform((items) => {
      const out: T[] = [];
      for (const item of items) {
        const r = schema.safeParse(item);
        if (r.success) out.push(r.data);
        if (out.length >= MAX_ITEMS) break;
      }
      return out;
    });
}

export const budgetSchema = z
  .object({
    payFrequency: z.enum(PAY_FREQUENCIES).catch(EMPTY_BUDGET.payFrequency),
    nextPayday: z.union([isoDate, z.literal("")]).catch(""),
    otherDeductions: amount,
    bills: listOf(billSchema),
    planned: listOf(plannedSchema),
    changes: listOf(changeSchema),
    splitTo: z.enum(SPLIT_TARGETS).catch("chequing"),
    checkIns: listOf(checkInSchema),
    selfEmployedNet: amount,
  })
  .transform((b) => {
    // A change can only point at salary or a cost that still exists.
    const ids = new Set(b.bills.map((x) => x.id));
    return {
      ...b,
      changes: b.changes.filter((c) => c.target === "salary" || ids.has(c.target)),
      checkIns: b.checkIns.filter((c) => ids.has(c.bill)),
    };
  });

export function parseBudget(raw: unknown): Budget {
  if (!raw || typeof raw !== "object") return EMPTY_BUDGET;
  const r = budgetSchema.safeParse({ ...EMPTY_BUDGET, ...(raw as object) });
  return r.success ? r.data : EMPTY_BUDGET;
}

export function hasBudget(b: Budget): boolean {
  return b.bills.length > 0 || b.planned.length > 0 || b.changes.length > 0 || b.otherDeductions > 0 || b.nextPayday !== "" || b.selfEmployedNet > 0;
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 12) || "x";
}
