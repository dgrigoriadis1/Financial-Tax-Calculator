/**
 * Parental leave pay planner (family stack; Dimitri's yes, Dec 21, 2026).
 * Pure functions, no React. From the salary, province and pay schedule in
 * the shared profile, a leave start date and a plan, it works out each
 * month's take-home pay before and during the leave, the drop, and what to
 * set aside each payday before the leave starts to cover the gap.
 *
 * Figures, read Dec 21, 2026 from the official pages:
 * - EI (outside Québec), claims that start in 2026: 55% of earnings up to
 *   $729 a week for maternity and standard parental benefits; 33% up to $437
 *   a week for extended parental benefits. Up to 15 weeks of maternity
 *   (not shareable), 35 weeks standard parental (40 when shared between
 *   parents), 61 weeks extended parental (69 when shared). Service Canada,
 *   "How much you could receive", modified 2026-12-16. The page gives the
 *   maximums for claims starting in 2026 only; for a later start Anna keeps
 *   the 2026 figures and says so.
 * - EI waiting period: one week, served when the benefit period starts and
 *   before maternity benefits are paid (EI Act s. 13). ESDC Digest of
 *   Benefit Entitlement Principles, chapter 12.2.6, modified 2026-09-17.
 * - QPIP (Québec): basic plan 18 weeks at 70% (birth parent) or 5 weeks at
 *   70% (other parent), then 32 shareable parental weeks: 7 at 70% and 25 at
 *   55%, plus 4 more at 55% once each parent has had 8. Special plan 15 weeks
 *   at 75% (birth parent) or 3 weeks at 75% (other parent), then 25
 *   shareable parental weeks at 75%, plus 3 more once each parent has had 6.
 *   Québec.ca "Choice of Plan and Types of Benefits", updated 2026-10-22.
 * - QPIP maximum insurable earnings: $103,000 in 2026, $106,000 in 2027.
 *   Québec.ca "How Is the Benefit Amount Determined", updated 2026-12-17.
 *   The QPIP pages read don't mention a waiting period, so none is applied.
 *
 * Simplifications (shown on the page): weekly earnings are the yearly salary
 * divided by 52 (the plans use recent insurable earnings); tax on leave pay
 * is worked out as if that week's pay ran a whole year, close to what's taken
 * off at source, with no CPP/QPP, EI or QPIP on the benefits; an employer
 * top-up is taxed like the benefits, with no other payroll deductions; the
 * year's real tax is settled on the return.
 */
import { z } from "zod";
import { dayOf, isoOf, paydays } from "../budget/engine";
import { PAY_FREQUENCIES } from "../budget/schema";
import { takeHome } from "../budget/takehome";
import { EMPTY_INPUTS, calculateTax } from "../tax/engine";
import { PROVINCE_CODES, type ProvinceCode } from "../tax/provinces";
import { taxYearFor, type TaxYear } from "../tax/years";

export const LEAVE_CHECKED_ON = "2026-12-21";

export const LEAVE_SOURCES = {
  ei: "https://www.canada.ca/en/services/benefits/ei/ei-maternity-adoption-parental/benefit-amount.html",
  eiWaiting: "https://www.canada.ca/en/employment-social-development/programs/ei/ei-list/reports/digest/chapter-12/maternity-benefits.html",
  qpipWeeks:
    "https://www.quebec.ca/en/family-and-support-for-individuals/pregnancy-parenthood/financial-support-pregnant-women-families/quebec-parental-insurance-plan/pregnancy-childbirth/choice-plan",
  qpipAmount:
    "https://www.quebec.ca/en/family-and-support-for-individuals/pregnancy-parenthood/financial-support-pregnant-women-families/quebec-parental-insurance-plan/pregnancy-childbirth/benefit-amount",
} as const;

/** Service Canada, modified 2026-12-16: claims that start in 2026. */
export const EI_LEAVE = {
  modified: "2026-12-16",
  claimYear: 2026,
  standardRate: 0.55,
  standardMaxWeekly: 729,
  extendedRate: 0.33,
  extendedMaxWeekly: 437,
  maternityWeeks: 15,
  standardWeeks: 35,
  standardSharedWeeks: 40,
  extendedWeeks: 61,
  extendedSharedWeeks: 69,
  /** ESDC Digest 12.2.6, modified 2026-09-17. */
  waitingWeeks: 1,
  waitingModified: "2026-09-17",
} as const;

interface Band {
  weeks: number;
  rate: number;
}

/** Québec.ca, updated 2026-10-22 (weeks and rates) and 2026-12-17 (maximum insurable earnings). */
export const QPIP_LEAVE = {
  weeksModified: "2026-10-22",
  amountModified: "2026-12-17",
  maxInsurable: { 2026: 103000, 2027: 106000 } as Record<number, number>,
  basic: {
    maternity: { weeks: 18, rate: 0.7 } as Band,
    paternity: { weeks: 5, rate: 0.7 } as Band,
    parental: [{ weeks: 7, rate: 0.7 }, { weeks: 25, rate: 0.55 }] as Band[],
    extraShared: 4,
    extraAfter: 8,
  },
  special: {
    maternity: { weeks: 15, rate: 0.75 } as Band,
    paternity: { weeks: 3, rate: 0.75 } as Band,
    parental: [{ weeks: 25, rate: 0.75 }] as Band[],
    extraShared: 3,
    extraAfter: 6,
  },
} as const;

export const LEAVE_PLANS = ["eiStandard", "eiExtended", "qpipBasic", "qpipSpecial"] as const;
export type LeavePlan = (typeof LEAVE_PLANS)[number];

/** The plans a person can pick: QPIP in Québec, EI everywhere else. */
export const plansFor = (province: ProvinceCode): LeavePlan[] =>
  province === "QC" ? ["qpipBasic", "qpipSpecial"] : ["eiStandard", "eiExtended"];

/** The most parental weeks one parent can take on a plan. */
export function maxParentalWeeks(plan: LeavePlan): number {
  if (plan === "eiStandard") return EI_LEAVE.standardWeeks;
  if (plan === "eiExtended") return EI_LEAVE.extendedWeeks;
  return QPIP_LEAVE[plan === "qpipBasic" ? "basic" : "special"].parental.reduce((s, b) => s + b.weeks, 0);
}

const isoDate = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
const money = z.number().finite().min(0).max(10_000_000);

export const leaveInputsSchema = z.object({
  province: z.enum(PROVINCE_CODES as [ProvinceCode, ...ProvinceCode[]]),
  /** Yearly salary before tax, from the shared profile. */
  salary: money,
  plan: z.enum(LEAVE_PLANS),
  /** The parent who gives birth gets maternity weeks first; the other parent gets QPIP paternity weeks (none under EI). */
  birthParent: z.boolean(),
  parentalWeeks: z.number().int().min(0).max(EI_LEAVE.extendedWeeks),
  /** First day of the leave. */
  start: isoDate,
  today: isoDate,
  /** The employer brings pay up to this percent of regular weekly salary (0 for no top-up). */
  topUpPct: z.number().finite().min(0).max(100).default(0),
  /** For this many weeks from the start of the leave. */
  topUpWeeks: z.number().int().min(0).max(80).default(0),
  payFrequency: z.enum(PAY_FREQUENCIES),
  nextPayday: z.union([isoDate, z.literal("")]).default(""),
});
export type LeaveInputs = z.input<typeof leaveInputsSchema>;

export type SegmentKind = "waiting" | "maternity" | "paternity" | "parental";

export interface LeaveSegment {
  kind: SegmentKind;
  weeks: number;
  /** Share of weekly earnings paid (0 for the waiting week). */
  rate: number;
  /** Gross benefit a week, before tax. */
  weekly: number;
}

export interface LeaveMonth {
  /** YYYY-MM */
  month: string;
  /** Take-home in a regular month at work. */
  usual: number;
  /** Estimated take-home this month: pay for the days worked plus leave pay after tax. */
  takeHome: number;
  /** How much less than usual (0 when not less). */
  drop: number;
}

export interface LeaveResult {
  plan: LeavePlan;
  /** Tax year used for take-home. */
  taxYear: TaxYear;
  /** Year whose benefit maximum was used. */
  benefitYear: number;
  /** True when the start is after the last year with published maximums, so an older maximum stands in. */
  maxFromEarlierYear: boolean;
  weeklyEarnings: number;
  /** The insurable earnings cap (EI: max weekly benefit; QPIP: max insurable earnings a year). */
  cap: number;
  segments: LeaveSegment[];
  totalWeeks: number;
  parentalWeeks: number;
  maxParental: number;
  /** Last day of the leave. */
  end: string;
  /** Total benefits before tax over the leave. */
  benefitsTotal: number;
  topUpTotal: number;
  usualMonthly: number;
  months: LeaveMonth[];
  /** Sum of the monthly drops. */
  gap: number;
  /** Paydays from today until the day before the leave starts. */
  paydaysBefore: number;
  /** gap spread over those paydays; null when no payday is left before the start. */
  perPayday: number | null;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Income tax on a week's leave pay, as if it ran a whole year: benefits are other income (no payroll deductions), the top-up is pay. */
function weeklyTax(province: ProvinceCode, year: TaxYear, benefit: number, topUp: number): number {
  if (benefit + topUp <= 0) return 0;
  // "interest" is plain fully taxed income with no credit attached, which is how EI and QPIP benefits are taxed.
  return calculateTax({ ...EMPTY_INPUTS, province, year, employment: topUp * 52, interest: benefit * 52 }).totalTax / 52;
}

function segmentsFor(i: z.output<typeof leaveInputsSchema>, plan: LeavePlan, weeklyEarnings: number, benefitYear: number) {
  const segs: LeaveSegment[] = [];
  const parental = Math.min(i.parentalWeeks, maxParentalWeeks(plan));
  if (plan === "eiStandard" || plan === "eiExtended") {
    const std = (rate: number, max: number) => r2(Math.min(rate * weeklyEarnings, max));
    segs.push({ kind: "waiting", weeks: EI_LEAVE.waitingWeeks, rate: 0, weekly: 0 });
    if (i.birthParent) segs.push({ kind: "maternity", weeks: EI_LEAVE.maternityWeeks, rate: EI_LEAVE.standardRate, weekly: std(EI_LEAVE.standardRate, EI_LEAVE.standardMaxWeekly) });
    if (parental > 0) {
      const ext = plan === "eiExtended";
      const rate = ext ? EI_LEAVE.extendedRate : EI_LEAVE.standardRate;
      segs.push({ kind: "parental", weeks: parental, rate, weekly: std(rate, ext ? EI_LEAVE.extendedMaxWeekly : EI_LEAVE.standardMaxWeekly) });
    }
    return { segs, parental, cap: plan === "eiExtended" ? EI_LEAVE.extendedMaxWeekly : EI_LEAVE.standardMaxWeekly };
  }
  const p = QPIP_LEAVE[plan === "qpipBasic" ? "basic" : "special"];
  const cap = QPIP_LEAVE.maxInsurable[benefitYear];
  const insured = Math.min(weeklyEarnings, cap / 52);
  const first = i.birthParent ? p.maternity : p.paternity;
  segs.push({ kind: i.birthParent ? "maternity" : "paternity", weeks: first.weeks, rate: first.rate, weekly: r2(first.rate * insured) });
  let left = parental;
  for (const band of p.parental) {
    const w = Math.min(left, band.weeks);
    if (w > 0) segs.push({ kind: "parental", weeks: w, rate: band.rate, weekly: r2(band.rate * insured) });
    left -= w;
  }
  return { segs, parental, cap };
}

/** Days of [from, to) that fall in a month (YYYY-MM). */
function daysInside(month: string, from: number, to: number): number {
  const [y, m] = month.split("-").map(Number);
  const first = Math.floor(Date.UTC(y, m - 1, 1) / 86_400_000);
  const next = Math.floor(Date.UTC(y, m, 1) / 86_400_000);
  return Math.max(0, Math.min(to, next) - Math.max(from, first));
}

const nextMonth = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
};

export function planLeave(raw: LeaveInputs): LeaveResult {
  const i = leaveInputsSchema.parse(raw);
  const plan = plansFor(i.province).includes(i.plan) ? i.plan : plansFor(i.province)[0];
  const startYear = Number(i.start.slice(0, 4));
  const isEi = plan === "eiStandard" || plan === "eiExtended";
  const lastYear = isEi ? EI_LEAVE.claimYear : Math.max(...Object.keys(QPIP_LEAVE.maxInsurable).map(Number));
  const firstYear = isEi ? EI_LEAVE.claimYear : Math.min(...Object.keys(QPIP_LEAVE.maxInsurable).map(Number));
  const benefitYear = Math.min(lastYear, Math.max(firstYear, startYear));
  const weeklyEarnings = i.salary / 52;
  const { segs, parental, cap } = segmentsFor(i, plan, weeklyEarnings, benefitYear);
  const taxYear = taxYearFor(i.start.slice(0, 7));

  // Week by week: benefit, top-up and take-home.
  const weeks: { benefit: number; topUp: number; net: number }[] = [];
  const target = (i.topUpPct / 100) * weeklyEarnings;
  const taxCache = new Map<string, number>();
  for (const s of segs) {
    for (let w = 0; w < s.weeks; w++) {
      const topUp = weeks.length < i.topUpWeeks ? Math.max(0, target - s.weekly) : 0;
      const key = `${s.weekly}|${topUp}`;
      if (!taxCache.has(key)) taxCache.set(key, weeklyTax(i.province, taxYear, s.weekly, topUp));
      weeks.push({ benefit: s.weekly, topUp, net: s.weekly + topUp - (taxCache.get(key) ?? 0) });
    }
  }

  const startDay = dayOf(i.start);
  const endDay = startDay + weeks.length * 7; // first day back
  const usualMonthly = r2(takeHome(i.province, i.salary, taxYear).net / 12);

  const months: LeaveMonth[] = [];
  const lastMonth = isoOf(endDay - 1).slice(0, 7);
  for (let month = i.start.slice(0, 7); month <= lastMonth; month = nextMonth(month)) {
    const [y, m] = month.split("-").map(Number);
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const leaveDays = daysInside(month, startDay, endDay);
    let leaveNet = 0;
    weeks.forEach((w, k) => {
      leaveNet += (w.net / 7) * daysInside(month, startDay + k * 7, startDay + (k + 1) * 7);
    });
    const takeHomeMonth = r2(usualMonthly * ((days - leaveDays) / days) + leaveNet);
    months.push({ month, usual: usualMonthly, takeHome: takeHomeMonth, drop: r2(Math.max(0, usualMonthly - takeHomeMonth)) });
  }
  const gap = r2(months.reduce((s, m) => s + m.drop, 0));

  const todayDay = dayOf(i.today);
  const before = startDay > todayDay ? paydays(i.payFrequency, i.nextPayday, todayDay, todayDay, startDay - 1).length : 0;

  return {
    plan,
    taxYear,
    benefitYear,
    maxFromEarlierYear: startYear > lastYear,
    weeklyEarnings: r2(weeklyEarnings),
    cap,
    segments: segs,
    totalWeeks: weeks.length,
    parentalWeeks: parental,
    maxParental: maxParentalWeeks(plan),
    end: isoOf(endDay - 1),
    benefitsTotal: r2(weeks.reduce((s, w) => s + w.benefit, 0)),
    topUpTotal: r2(weeks.reduce((s, w) => s + w.topUp, 0)),
    usualMonthly,
    months,
    gap,
    paydaysBefore: before,
    perPayday: before > 0 ? r2(gap / before) : null,
  };
}

/** Fixed id of the planned expense the planner adds to the living budget, so adding again updates it. */
export const LEAVE_PLANNED_ID = "parentalleave";
