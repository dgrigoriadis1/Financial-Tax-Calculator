/**
 * Goals as part of the living budget (Dimitri, Dec 21, 2026: "if you want to save X amount of money
 * because you have a trip planned ... that also trickles into your budget, and as it's connected to
 * your spending ... you could see that if your current spending patterns are above or under the
 * goals you're trying to set").
 *
 * Each goal becomes a monthly set-aside, counted from this month:
 * - Push hard ("aggressive"): what's left to save divided by the months until the goal's date, so it
 *   lands on its date with no slack.
 * - Land close ("around"): the same amount spread over up to a quarter more months (at least one,
 *   never more than twelve), so each month asks less and the goal lands a little after its date.
 *
 * Then the goal-vs-spending check: what's left each month after pay, regular costs, planned
 * set-asides and everyday spending, against what the goals need. Pure functions, no React.
 */
import type { Goal, GoalPace } from "./schema";

/** The farthest a goal is planned: ten years. */
export const MAX_GOAL_MONTHS = 120;
/** Land close spreads a goal over up to this share more months... */
export const AROUND_SHARE = 0.25;
/** ...but never more than this many months past its date. */
export const AROUND_MAX_EXTRA = 12;

const idx = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return y * 12 + (m - 1);
};
const fromIdx = (n: number) => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`;
/** YYYY-MM plus n months. */
export const plusMonths = (month: string, n: number) => fromIdx(idx(month) + n);

/** Monthly set-asides from this month up to the goal's month: at least 1, at most MAX_GOAL_MONTHS. */
export function monthsUntil(today: string, date: string): number {
  return Math.min(MAX_GOAL_MONTHS, Math.max(1, idx(date) - idx(today.slice(0, 7))));
}

/** Extra months Land close adds to a goal that is `months` away. */
export const extraMonths = (pace: GoalPace, months: number) =>
  pace === "aggressive" ? 0 : Math.min(AROUND_MAX_EXTRA, Math.max(1, Math.round(months * AROUND_SHARE)));

export interface GoalPlan {
  id: string;
  pace: GoalPace;
  /** Still to save: the target less what's saved. */
  remaining: number;
  /** Months until the goal's date (counted from this month). */
  months: number;
  /** Months Land close adds (0 when pushing hard). */
  extra: number;
  /** What to set aside each month, rounded up to the cent. */
  monthly: number;
  /** The month the goal is reached at this amount, YYYY-MM. */
  lands: string;
  /** True when what's saved already covers it. */
  done: boolean;
}

/** One goal's monthly set-aside at its own pace, or at the pace given. */
export function goalPlan(goal: Goal, today: string, pace: GoalPace = goal.pace): GoalPlan {
  const remaining = Math.max(0, Math.round((goal.target - goal.saved) * 100) / 100);
  const months = monthsUntil(today, goal.date);
  const extra = extraMonths(pace, months);
  if (remaining <= 0) return { id: goal.id, pace, remaining: 0, months, extra, monthly: 0, lands: today.slice(0, 7), done: true };
  const n = months + extra;
  return { id: goal.id, pace, remaining, months, extra, monthly: Math.ceil((remaining * 100) / n) / 100, lands: plusMonths(today.slice(0, 7), n), done: false };
}

/** What the goals take from month `i` (0 is this month): each goal's amount until it lands. */
export function goalsInMonth(plans: GoalPlan[], i: number): number {
  return plans.reduce((s, p) => s + (!p.done && i < p.months + p.extra ? p.monthly : 0), 0);
}

/** This month's total for every goal, at each goal's own pace or all at one pace (for the first-run comparison). */
export function goalsMonthly(goals: Goal[], today: string, pace?: GoalPace): number {
  return Math.round(goalsInMonth(goals.map((g) => goalPlan(g, today, pace ?? g.pace)), 0) * 100) / 100;
}

export interface MonthMoney {
  pay: number;
  regular: number;
  everyday: number;
  /** Planned expenses and yearly bills set aside this month (not goals). */
  setAside: number;
}

export interface GoalProjection {
  id: string;
  /** The month it lands at its planned amount. */
  planned: string;
  /** The month it lands at today's spending; null when nothing is left over for goals. */
  atToday: string | null;
  /** Months later than planned at today's spending (0 when on pace; null when it never lands). */
  late: number | null;
}

export interface GoalsCheck {
  /** "none": no goal needs money; "under": spending leaves enough for the goals; "over": it doesn't. */
  status: "none" | "under" | "over";
  /** Left each month for goals: pay less regular costs, planned set-asides and everyday spending. */
  room: number;
  /** What the goals need this month. */
  need: number;
  /** room - need: above 0 is spare, below 0 is how much spending runs over what the goals need. */
  gap: number;
  everyday: number;
  /** The most everyday spending can be with every goal still on pace (0 when costs alone take it all). */
  everydayLimit: number;
  /** What the same goals need at Land close, to show the gentler option. */
  needAround: number;
  projections: GoalProjection[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Goals against spending, for this month. When spending leaves less than the goals need, the room
 * left is shared between the goals in proportion to what each needs, and each goal's landing month
 * is worked out again at that slower amount.
 */
export function checkGoals(money: MonthMoney, goals: Goal[], today: string): GoalsCheck {
  const plans = goals.map((g) => goalPlan(g, today));
  const need = round2(goalsInMonth(plans, 0));
  const room = round2(money.pay - money.regular - money.setAside - money.everyday);
  const gap = round2(room - need);
  const thisMonth = today.slice(0, 7);
  const share = need > 0 ? Math.max(0, Math.min(1, room / need)) : 1;
  const projections: GoalProjection[] = plans
    .filter((p) => !p.done)
    .map((p) => {
      if (gap >= 0) return { id: p.id, planned: p.lands, atToday: p.lands, late: 0 };
      if (share <= 0) return { id: p.id, planned: p.lands, atToday: null, late: null };
      const n = Math.ceil(p.remaining / (p.monthly * share) - 1e-9);
      return { id: p.id, planned: p.lands, atToday: plusMonths(thisMonth, n), late: Math.max(0, n - (p.months + p.extra)) };
    });
  return {
    status: need <= 0 ? "none" : gap >= 0 ? "under" : "over",
    room,
    need,
    gap,
    everyday: round2(money.everyday),
    everydayLimit: round2(Math.max(0, money.everyday + gap)),
    needAround: goalsMonthly(goals, today, "around"),
    projections,
  };
}
