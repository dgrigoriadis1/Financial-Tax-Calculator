/**
 * Credit score estimate (idea 28, Dimitri, Dec 21, 2026: a credit score checker
 * "done right", modelled on what Equifax and TransUnion publish). No bureau is
 * asked: Anna works out a RANGE, never one number, from the living profile.
 *
 * What the bureaus publish, read on Dec 22, 2026:
 * - FCAC, "Credit report and score basics" (modified 2026-07-01): scores usually
 *   range from 300 to 900, and bureaus and lenders "don't share the exact details"
 *   of their formulas. What counts: how long you've had credit, the types of credit
 *   you use, missed payments, how much you owe and how close you are to your limits,
 *   and how often you apply for new credit.
 * - TransUnion Canada, "Do you know your credit score?" (modified 2026-10-19):
 *   payment history (typically the most important), balances, credit utilization,
 *   length of credit history, credit mix and recent activity (applications). Age,
 *   ethnicity, religion, marital status, salary, occupation and employer are not
 *   factors, and checking your own score doesn't lower it.
 * - Equifax Canada, "What is a good credit score?": 760 to 900 excellent, 725 to 759
 *   very good, 660 to 724 good, 560 to 659 fair, 300 to 559 poor.
 *
 * The weights and the steps inside each factor below are Anna's own model built
 * from those published factors, not a bureau's formula, and the page says so.
 * The engine reads only the five factors: never income, age or anything else the
 * bureaus say they don't use.
 */
import type { Debt } from "../profile/schema";
import { creditKind, isRevolving, type CreditKind } from "../profile/debtKinds";
import { overallUtilization, utilization } from "./engine";

export const CREDIT_SOURCES = {
  checkedOn: "2026-12-22",
  fcac: "https://www.canada.ca/en/financial-consumer-agency/services/credit-reports-score/credit-report-score-basics.html",
  transunion: "https://www.transunion.ca/consumer/credit-score",
  equifaxBands: "https://www.equifax.ca/personal/education/credit-score/articles/-/learn/what-is-a-good-credit-score/",
  /** Free reports, as FCAC's "Getting your credit report and credit score" (modified 2026-11-04) points to them. */
  equifaxReport: "https://www.equifax.ca/personal/products/equifax-consumer-credit-report/",
  transunionReport: "https://www.transunion.ca/consumer/consumer-disclosure",
  fcacOrder: "https://www.canada.ca/en/financial-consumer-agency/services/credit-reports-score/order-credit-report.html",
} as const;

export const SCORE_MIN = 300;
export const SCORE_MAX = 900;

/** Equifax Canada's bands, lowest first (equifaxBands above). */
export const BANDS = [
  { id: "poor", from: 300, to: 559 },
  { id: "fair", from: 560, to: 659 },
  { id: "good", from: 660, to: 724 },
  { id: "veryGood", from: 725, to: 759 },
  { id: "excellent", from: 760, to: 900 },
] as const;
export type BandId = (typeof BANDS)[number]["id"];

export const bandOf = (score: number): BandId => (BANDS.find((b) => score <= b.to) ?? BANDS[BANDS.length - 1]).id;

/** Missed payments the person reports: never, once, a few times, often. */
export const LATE_ANSWERS = ["never", "once", "some", "often"] as const;
export type LateAnswer = (typeof LATE_ANSWERS)[number];

export const SCORE_FROM = ["equifax", "transunion", "other"] as const;
export type ScoreFrom = (typeof SCORE_FROM)[number];

/** What the credit picture needs that the rest of the profile doesn't already hold. Cards, limits and loans come from `debts`. */
export interface CreditHistory {
  /** Missed payments the person remembers; "" when not answered. */
  late: LateAnswer | "";
  /** Age of the oldest credit account, in whole years; null when not answered. */
  oldestYears: number | null;
  /** Hard inquiries (applications for credit) in the last 12 months; null when not answered. */
  inquiries: number | null;
  /** The person's own score from a bureau or their bank, 300 to 900; 0 when not given. */
  score: number;
  scoreFrom: ScoreFrom | "";
  /** When that score was read, YYYY-MM-DD; "" when not given. */
  scoreOn: string;
}

export const EMPTY_CREDIT: CreditHistory = { late: "", oldestYears: null, inquiries: null, score: 0, scoreFrom: "", scoreOn: "" };

export const MAX_YEARS = 80;
export const MAX_INQUIRIES = 30;

const wholeOrNull = (raw: unknown, max: number): number | null => {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.min(Math.floor(n), max) : null;
};

/** Reads stored answers safely: anything malformed reads as not answered. */
export function parseCredit(raw: unknown): CreditHistory {
  if (!raw || typeof raw !== "object") return EMPTY_CREDIT;
  const r = raw as Record<string, unknown>;
  const score = Number(r.score);
  const okScore = Number.isFinite(score) && score >= SCORE_MIN && score <= SCORE_MAX ? Math.round(score) : 0;
  return {
    late: (LATE_ANSWERS as readonly unknown[]).includes(r.late) ? (r.late as LateAnswer) : "",
    oldestYears: wholeOrNull(r.oldestYears, MAX_YEARS),
    inquiries: wholeOrNull(r.inquiries, MAX_INQUIRIES),
    score: okScore,
    scoreFrom: okScore && (SCORE_FROM as readonly unknown[]).includes(r.scoreFrom) ? (r.scoreFrom as ScoreFrom) : "",
    scoreOn: okScore && typeof r.scoreOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.scoreOn) ? r.scoreOn : "",
  };
}

export const FACTOR_IDS = ["payment", "utilization", "length", "inquiries", "mix"] as const;
export type FactorId = (typeof FACTOR_IDS)[number];

/** Anna's own weights, in percent of the scale. Payment history weighs most, as TransUnion says it typically does. */
export const WEIGHTS: Record<FactorId, number> = { payment: 35, utilization: 30, length: 15, inquiries: 10, mix: 10 };

/** Where a factor sits between worst (0) and best (1) when the profile doesn't say: middling, so the range widens instead. */
const UNKNOWN: Record<FactorId, number> = { payment: 0.75, utilization: 0.6, length: 0.5, inquiries: 0.8, mix: 0.5 };

/** Straight lines between points, flat past both ends. */
function along(points: ReadonlyArray<readonly [number, number]>, x: number): number {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return points[points.length - 1][1];
}

const LATE_SCORE: Record<LateAnswer, number> = { never: 1, once: 0.6, some: 0.3, often: 0.05 };
/** Share of limits in use, in percent: lower is better, falling faster past about a third. */
const USE_POINTS = [[0, 1], [10, 1], [30, 0.85], [50, 0.6], [75, 0.35], [100, 0.15], [120, 0]] as const;
/** Oldest account, in years: longer is better. */
const YEARS_POINTS = [[0, 0.1], [1, 0.3], [3, 0.5], [7, 0.75], [15, 0.95], [25, 1]] as const;
/** Applications in the last 12 months: fewer is better, and TransUnion says each has only a small effect. */
const INQUIRY_POINTS = [[0, 1], [1, 0.85], [2, 0.7], [3, 0.55], [4, 0.4], [6, 0.2], [10, 0.1]] as const;
/** Kinds of credit (card, line, loan, mortgage): more kinds is better. */
const MIX_SCORE = [0.3, 0.55, 0.8, 0.95, 1] as const;

export type Tag = "helpsMost" | "holdsDownMost" | "helps" | "holdsDown" | "small" | "unknown";

export interface Factor {
  id: FactorId;
  weight: number;
  known: boolean;
  /** Where the profile puts this factor, 0 (worst) to 1 (best). */
  value: number;
  /** About how many points it moves the estimate from a middling profile; 0 when unknown. */
  effect: number;
  tag: Tag;
}

export interface CardUse {
  /** Place in the profile's debts list, from 1, as the debts editor numbers it. */
  n: number;
  kind: "card" | "line";
  pct: number;
}

export interface CreditEstimate {
  low: number;
  high: number;
  /** How many of the five factors the profile answers. */
  known: number;
  factors: Factor[];
  /** The known factor that pulls the estimate down most, or, when none does, the one that lifts it most. */
  lead: Factor | null;
  /** Share of card and line limits in use, null without a limit. */
  use: number | null;
  cards: CardUse[];
  /** Kinds of credit the profile lists. */
  kinds: CreditKind[];
}

/** Below this many points either way, a factor is called a small effect. */
const SMALL = 10;
/** Middle of the scale a factor is measured from. */
const MIDDLE = 0.6;

const round10 = (n: number) => Math.round(n / 10) * 10;

/** At least this many factors must be known before a range is shown. */
export const MIN_KNOWN = 2;

export function estimateCredit(credit: CreditHistory, debts: ReadonlyArray<Debt>, studentLoanPayment = 0): CreditEstimate {
  const revolving = debts.filter((d) => isRevolving(d.kind));
  const use = overallUtilization(revolving.map((d) => ({ balance: d.balance, limit: d.limit })));
  const cards: CardUse[] = [];
  debts.forEach((d, i) => {
    if (!isRevolving(d.kind)) return;
    const pct = utilization(d.balance, d.limit);
    if (pct !== null) cards.push({ n: i + 1, kind: d.kind === "card" ? "card" : "line", pct });
  });
  const kindSet = new Set<CreditKind>(debts.map((d) => creditKind(d.kind)));
  // A student loan payment in the profile is a loan too.
  if (studentLoanPayment > 0) kindSet.add("loan");
  const kinds = (["card", "line", "loan", "mortgage"] as const).filter((k) => kindSet.has(k));

  const raw: Record<FactorId, { known: boolean; value: number }> = {
    payment: credit.late ? { known: true, value: LATE_SCORE[credit.late] } : { known: false, value: UNKNOWN.payment },
    utilization: use !== null ? { known: true, value: along(USE_POINTS, use) } : { known: false, value: UNKNOWN.utilization },
    length: credit.oldestYears !== null ? { known: true, value: along(YEARS_POINTS, credit.oldestYears) } : { known: false, value: UNKNOWN.length },
    inquiries: credit.inquiries !== null ? { known: true, value: along(INQUIRY_POINTS, credit.inquiries) } : { known: false, value: UNKNOWN.inquiries },
    mix: kinds.length > 0 ? { known: true, value: MIX_SCORE[Math.min(kinds.length, MIX_SCORE.length - 1)] } : { known: false, value: UNKNOWN.mix },
  };

  const span = SCORE_MAX - SCORE_MIN;
  let sum = 0;
  let unknownWeight = 0;
  const base = FACTOR_IDS.map((id) => {
    const { known, value } = raw[id];
    const weight = WEIGHTS[id];
    sum += weight * value;
    if (!known) unknownWeight += weight;
    const effect = known ? Math.round((span * weight * (value - MIDDLE)) / 100) : 0;
    return { id, weight, known, value, effect };
  });

  const knownOnes = base.filter((f) => f.known);
  const down = [...knownOnes].filter((f) => f.effect <= -SMALL).sort((a, b) => a.effect - b.effect)[0];
  const up = [...knownOnes].filter((f) => f.effect >= SMALL).sort((a, b) => b.effect - a.effect)[0];
  const factors: Factor[] = base.map((f) => {
    let tag: Tag;
    if (!f.known) tag = "unknown";
    else if (down && f.id === down.id) tag = "holdsDownMost";
    else if (up && f.id === up.id) tag = "helpsMost";
    else if (f.effect >= SMALL) tag = "helps";
    else if (f.effect <= -SMALL) tag = "holdsDown";
    else tag = "small";
    return { ...f, tag };
  });
  const lead = factors.find((f) => f.tag === "holdsDownMost") ?? factors.find((f) => f.tag === "helpsMost") ?? null;

  // The middle of the range, then a half-width that grows with what the profile doesn't say.
  const middle = SCORE_MIN + (span * sum) / 100;
  const half = 40 + 1.2 * unknownWeight;
  let low = Math.max(SCORE_MIN, round10(middle - half));
  let high = Math.min(SCORE_MAX, round10(middle + half));
  if (high - low < 20) {
    if (high >= SCORE_MAX) low = SCORE_MAX - 20;
    else high = Math.min(SCORE_MAX, low + 20);
  }
  return { low, high, known: knownOnes.length, factors, lead, use, cards, kinds };
}
