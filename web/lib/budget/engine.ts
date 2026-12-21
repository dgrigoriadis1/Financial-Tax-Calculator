/**
 * The living budget: builds a 12-month plan from the shared profile with no
 * upkeep. Pay comes from the tax engine; regular costs roll forward; a change
 * ("from March, rent is $1,950") carries into every month after it; planned
 * expenses are spread over the paydays before they're due, so each payday has
 * one "set aside" number.
 *
 * Dates are whole days counted from 1970-01-01 (UTC), so time zones and
 * daylight saving never shift a due date.
 */
import type { MonthlySpend } from "../cards/engine";
import type { ProvinceCode } from "../tax/provinces";
import { takeHome } from "./takehome";
import { unevenIncome } from "./uneven";
import { taxYearFor } from "../tax/years";
import { goalPlan, goalsInMonth } from "../goals/engine";
import type { Goal } from "../goals/schema";
import { MAX_ITEMS, type Bill, type BillEvery, type Budget, type PayFrequency, type Planned, type PlannedKind } from "./schema";

const DAY = 86_400_000;

export const dayOf = (iso: string): number => {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / DAY);
};
export const isoOf = (day: number): string => new Date(day * DAY).toISOString().slice(0, 10);
export const monthOf = (day: number): string => isoOf(day).slice(0, 7);
/** Today as a YYYY-MM-DD in the browser's own time zone. */
export const todayIso = (now = new Date()): string =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
/** Day number for a day of a month, clamped to the month's length (the 31st in February is the 28th or 29th). */
const dayIn = (y: number, m: number, d: number) => Math.floor(Date.UTC(y, m - 1, Math.min(d, daysInMonth(y, m))) / DAY);
const ym = (day: number) => {
  const d = new Date(day * DAY);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
};
export const addMonths = (month: string, n: number): string => {
  const [y, m] = month.split("-").map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
};

export const PAYDAYS_PER_YEAR: Record<PayFrequency, number> = { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 };
export const TIMES_PER_YEAR: Record<BillEvery, number> = { week: 52, "2weeks": 26, month: 12, quarter: 4, year: 1 };
export const LUMPY: BillEvery[] = ["quarter", "year"];

/** Paydays from `from` to `to`, both included. Without a next payday, today stands in for it. */
export function paydays(freq: PayFrequency, nextPayday: string, today: number, from: number, to: number): number[] {
  const anchor = nextPayday ? dayOf(nextPayday) : today;
  const out: number[] = [];
  if (freq === "weekly" || freq === "biweekly") {
    const step = freq === "weekly" ? 7 : 14;
    let d = anchor - Math.ceil((anchor - from) / step) * step;
    if (d < from) d += step;
    for (; d <= to; d += step) out.push(d);
    return out;
  }
  const a = ym(anchor);
  let { y, m } = ym(from);
  for (;;) {
    const days = freq === "semimonthly" ? [dayIn(y, m, 15), dayIn(y, m, 31)] : [dayIn(y, m, a.d)];
    for (const d of days) if (d >= from && d <= to) out.push(d);
    if (dayIn(y, m, 1) > to) break;
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}

export interface PlanInput {
  province: ProvinceCode;
  /** Yearly salary from the shared profile. */
  income: number;
  spend: MonthlySpend;
  budget: Budget;
  /** Goals from the shared profile; each one is a monthly set-aside until it lands (lib/goals/engine.ts). */
  goals?: Goal[];
}

export interface Occurrence {
  id: string;
  name: string;
  amount: number;
  /** YYYY-MM-DD */
  date: string;
  source: "bill" | "planned";
  kind: PlannedKind | "bill";
  /** Planned only: true when there aren't enough paydays left to cover it in full before it's due. */
  short?: boolean;
}

export interface MonthPlan {
  /** YYYY-MM */
  month: string;
  salary: number;
  pay: number;
  regular: number;
  everyday: number;
  setAside: number;
  /** Set aside for goals this month. */
  goals: number;
  leftOver: number;
  due: Occurrence[];
}

export interface ChangeLine {
  id: string;
  target: string;
  name: string;
  from: string;
  before: number;
  after: number;
  /** Change in take-home pay or cost per month. */
  monthlyEffect: number;
}

export interface Plan {
  today: string;
  nextPayday: string | null;
  paydaysPerYear: number;
  /** Take-home pay per payday at today's salary. */
  payPerPayday: number;
  /** What to move to savings on the next payday, for yearly bills and planned expenses. */
  setAsidePerPayday: number;
  /** What the goals take from each payday this month. */
  goalsPerPayday: number;
  months: MonthPlan[];
  comingUp: Occurrence[];
  /** Every monthly-or-longer bill and planned expense in the next 12 months, by date (for the calendar feed). */
  yearAhead: Occurrence[];
  changes: ChangeLine[];
}

/** How far back a check-in looks: costs due in the last two weeks. */
export const CHECK_IN_DAYS = 14;

export interface CheckInQuestion {
  bill: string;
  name: string;
  /** YYYY-MM-DD the cost was due. */
  date: string;
  /** The amount the budget expects for that date. */
  amount: number;
}

/**
 * "Did Hydro come out at $X?" One question per monthly, quarterly or yearly
 * cost that was due in the last two weeks and hasn't been answered. Weekly
 * and every-two-weeks costs are left out so the list stays short.
 */
export function checkInQuestions(budget: Budget, todayStr: string): CheckInQuestion[] {
  const today = dayOf(todayStr);
  const answered = new Set(budget.checkIns.map((c) => `${c.bill}:${c.date}`));
  const out: CheckInQuestion[] = [];
  for (const bill of budget.bills) {
    if (bill.every === "week" || bill.every === "2weeks") continue;
    for (const d of billDates(bill, today - CHECK_IN_DAYS, today)) {
      const date = isoOf(d);
      const amount = amountIn(budget, bill.id, bill.amount, date.slice(0, 7));
      if (amount <= 0 || answered.has(`${bill.id}:${date}`)) continue;
      out.push({ bill: bill.id, name: bill.name, date, amount });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * The budget after answering a check-in. A different amount becomes a change
 * from that month on, so every later month updates; answers older than a
 * year are dropped so the list stays small.
 */
export function answerCheckIn(budget: Budget, q: CheckInQuestion, actual: number | null, newChangeId: string, todayStr: string): Budget {
  const cutoff = isoOf(dayOf(todayStr) - 366);
  const checkIns = [...budget.checkIns.filter((c) => c.date >= cutoff && !(c.bill === q.bill && c.date === q.date)), { bill: q.bill, date: q.date }].slice(-MAX_ITEMS);
  if (actual === null || !(actual > 0) || Math.abs(actual - q.amount) < 0.005) return { ...budget, checkIns };
  const from = q.date.slice(0, 7);
  const others = budget.changes.filter((c) => !(c.target === q.bill && c.from === from));
  // Same limit as the "Something changing?" form: at 40 changes, nothing is added.
  if (others.length >= MAX_ITEMS) return { ...budget, checkIns };
  const changes = [...others, { id: newChangeId, target: q.bill, from, amount: Math.round(actual * 100) / 100 }];
  return { ...budget, checkIns, changes };
}

/** The amount in effect in a month for "salary" or a cost: the latest change on or before that month. */
export function amountIn(budget: Budget, target: string, base: number, month: string): number {
  let best: { from: string; amount: number } | null = null;
  for (const c of budget.changes) {
    if (c.target !== target || c.from > month) continue;
    if (!best || c.from >= best.from) best = c;
  }
  return best ? best.amount : base;
}

/** True when there's pay to budget with: a salary or business income. */
export const hasPay = (income: number, budget: Budget): boolean => income > 0 || budget.selfEmployedNet > 0;

/** Monthly pay after tax: the salary's take-home plus, when self-employed, the steady pay left after setting tax aside. */
const monthlyPay = (input: PlanInput, salary: number, month?: string) =>
  Math.max(
    0,
    (salary > 0 ? takeHome(input.province, salary, month ? taxYearFor(month) : undefined).net / 12 : 0) +
      (input.budget.selfEmployedNet > 0 ? unevenIncome(input.province, salary, input.budget.selfEmployedNet).steadyMonthly : 0) -
      input.budget.otherDeductions,
  );

/** A cost's share of one month: weekly and every-two-weeks costs averaged, quarterly and yearly costs spread evenly. */
export const monthlyShare = (amount: number, every: BillEvery) => (amount * TIMES_PER_YEAR[every]) / 12;

/** Due dates of a cost from `from` to `to`. */
function billDates(bill: Bill, from: number, to: number): number[] {
  const out: number[] = [];
  let { y, m } = ym(from);
  for (;;) {
    const d = dayIn(y, m, bill.day);
    if (d > to) break;
    const due =
      bill.every === "month" ||
      (bill.every === "year" && m === bill.month) ||
      (bill.every === "quarter" && (((m - bill.month) % 3) + 3) % 3 === 0);
    if (due && d >= from) out.push(d);
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}

/** The dates a planned expense falls on, with the day its saving starts. */
function plannedOccurrences(p: Planned, today: number, until: number): { due: number; start: number }[] {
  const first = dayOf(p.date);
  if (!p.yearly) return first >= today ? [{ due: first, start: today }] : [];
  const { m, d } = ym(first);
  const out: { due: number; start: number }[] = [];
  let y = ym(Math.max(today, first)).y;
  let prev: number | null = null;
  for (let i = 0; i < 4; i++, y++) {
    const due = dayIn(y, m, d);
    if (due < first || due < today) { prev = due; continue; }
    const start = Math.max(today, prev != null ? prev + 1 : dayIn(y - 1, m, d) + 1);
    if (start > until) break;
    out.push({ due, start });
    prev = due;
  }
  return out;
}

export function buildPlan(input: PlanInput, todayStr: string, horizonMonths = 12): Plan {
  const { budget } = input;
  const today = dayOf(todayStr);
  const firstMonth = todayStr.slice(0, 7);
  const lastMonth = addMonths(firstMonth, horizonMonths - 1);
  const [ly, lm] = lastMonth.split("-").map(Number);
  const until = dayIn(ly, lm, 31);
  const freq = budget.payFrequency;
  const perYear = PAYDAYS_PER_YEAR[freq];
  const pays = paydays(freq, budget.nextPayday, today, today, until + 400);
  const nextPay = pays[0] ?? null;

  // Planned expenses: spread each one over the paydays before it's due.
  const setAsideByMonth = new Map<string, number>();
  const add = (month: string, n: number) => setAsideByMonth.set(month, (setAsideByMonth.get(month) ?? 0) + n);
  let setAsideNext = 0;
  const plannedDue: Occurrence[] = [];
  for (const p of budget.planned) {
    if (p.amount <= 0) continue;
    for (const occ of plannedOccurrences(p, today, until)) {
      const before = pays.filter((d) => d >= occ.start && d < occ.due);
      const short = before.length === 0;
      if (short) {
        add(monthOf(today), p.amount);
      } else {
        const share = p.amount / before.length;
        for (const d of before) add(monthOf(d), share);
        if (nextPay != null && before[0] === nextPay) setAsideNext += share;
      }
      plannedDue.push({ id: p.id, name: p.name, amount: p.amount, date: isoOf(occ.due), source: "planned", kind: p.kind, short });
    }
  }

  // Quarterly and yearly costs: a steady share each payday so the month they're due isn't a shock.
  for (const b of budget.bills) {
    if (!LUMPY.includes(b.every)) continue;
    setAsideNext += (amountIn(budget, b.id, b.amount, firstMonth) * TIMES_PER_YEAR[b.every]) / perYear;
  }

  const goalPlans = (input.goals ?? []).map((g) => goalPlan(g, todayStr));

  const everyday = Object.values(input.spend).reduce<number>((s, v) => s + (v ?? 0), 0);
  const billDue: Occurrence[] = [];
  const months: MonthPlan[] = [];
  for (let i = 0; i < horizonMonths; i++) {
    const month = addMonths(firstMonth, i);
    const [y, m] = month.split("-").map(Number);
    const from = Math.max(today, dayIn(y, m, 1));
    const to = dayIn(y, m, 31);
    const salary = amountIn(budget, "salary", input.income, month);
    const pay = monthlyPay(input, salary, month);
    let regular = 0;
    const due: Occurrence[] = [];
    for (const b of budget.bills) {
      const amt = amountIn(budget, b.id, b.amount, month);
      regular += monthlyShare(amt, b.every);
      // Weekly costs would crowd the lists; they show in the monthly totals only.
      if (b.every === "week" || b.every === "2weeks") continue;
      for (const d of billDates(b, from, to)) {
        const occ: Occurrence = { id: b.id, name: b.name, amount: amt, date: isoOf(d), source: "bill", kind: "bill" };
        billDue.push(occ);
        if (LUMPY.includes(b.every)) due.push(occ);
      }
    }
    due.push(...plannedDue.filter((o) => o.date.startsWith(month)));
    due.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    // Yearly costs are already in "regular" as a monthly share; planned expenses come out as set-asides.
    const setAside = setAsideByMonth.get(month) ?? 0;
    const goals = goalsInMonth(goalPlans, i);
    months.push({ month, salary, pay, regular, everyday, setAside, goals, leftOver: pay - regular - everyday - setAside - goals, due });
  }

  const soon = today + 60;
  const comingUp = [...billDue, ...plannedDue]
    .filter((o) => dayOf(o.date) >= today && dayOf(o.date) <= soon)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.name.localeCompare(b.name)));

  const yearAhead = [...billDue, ...plannedDue]
    .filter((o) => dayOf(o.date) >= today)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.name.localeCompare(b.name)));

  const changes: ChangeLine[] = [...budget.changes]
    .sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0))
    .map((c) => {
      const prevMonth = addMonths(c.from, -1);
      if (c.target === "salary") {
        const before = amountIn(budget, "salary", input.income, prevMonth);
        return { id: c.id, target: c.target, name: "salary", from: c.from, before, after: c.amount, monthlyEffect: monthlyPay(input, c.amount, c.from) - monthlyPay(input, before, c.from) };
      }
      const bill = budget.bills.find((b) => b.id === c.target);
      const before = bill ? amountIn(budget, bill.id, bill.amount, prevMonth) : 0;
      const every = bill?.every ?? "month";
      return { id: c.id, target: c.target, name: bill?.name ?? "", from: c.from, before, after: c.amount, monthlyEffect: monthlyShare(c.amount, every) - monthlyShare(before, every) };
    });

  return {
    today: todayStr,
    nextPayday: nextPay != null ? isoOf(nextPay) : null,
    paydaysPerYear: perYear,
    payPerPayday: (monthlyPay(input, amountIn(budget, "salary", input.income, firstMonth), firstMonth) * 12) / perYear,
    setAsidePerPayday: setAsideNext,
    goalsPerPayday: ((months[0]?.goals ?? 0) * 12) / perYear,
    months,
    comingUp,
    yearAhead,
    changes,
  };
}
