/**
 * Goals in the shared profile (Dimitri, Dec 21, 2026: Anna works "also as a financial planner":
 * goals 1 to 10 years out, what each costs, and whether to meet them "aggressively or kind of land
 * somewhat around those goals"). Each goal is cleaned on read, one by one, so a bad entry never
 * wipes the rest, and profiles saved before goals existed load with none.
 */
import { z } from "zod";
import { cleanText } from "../security/text";

export const GOAL_KINDS = ["trip", "emergency", "home", "move", "car", "debt", "retire", "other"] as const;
export type GoalKind = (typeof GOAL_KINDS)[number];

/**
 * "aggressive": push hard, the goal lands on its date with no slack.
 * "around": land close, a gentler amount each month; the goal lands up to a quarter of the time
 * later than its date, never more than a year later (lib/goals/engine.ts).
 */
export const GOAL_PACES = ["aggressive", "around"] as const;
export type GoalPace = (typeof GOAL_PACES)[number];

export interface Goal {
  id: string;
  name: string;
  kind: GoalKind;
  /** What the goal costs, in dollars. */
  target: number;
  /** Already put aside for it. */
  saved: number;
  /** The month to reach it by, YYYY-MM (up to 10 years out; the engine counts at most 120 months). */
  date: string;
  pace: GoalPace;
  /**
   * The goal in the person's own few words (idea 29, Dimitri, Dec 21, 2026: "Explain your goal in a few
   * words", kept short so Anna can process it). Optional: goals saved before it existed load without one.
   */
  note?: string;
  /**
   * The costs that make up the goal, each in its own box (idea 50, design step 18: the moving-out
   * goal's first month's rent, truck, furniture and so on). When there are any, the goal costs
   * their total. Optional: goals without boxes load as before.
   */
  costs?: GoalCost[];
}

export interface GoalCost {
  id: string;
  name: string;
  amount: number;
}

export const MAX_GOAL_COSTS = 12;

export const MAX_GOALS = 8;
/** The write-in is a few words, not a story. */
export const GOAL_NOTE_MAX = 80;
const MAX_AMOUNT = 100_000_000;

const amount = z.coerce.number().catch(0).transform((n) => (Number.isFinite(n) && n > 0 ? Math.min(Math.round(n * 100) / 100, MAX_AMOUNT) : 0));

const goalSchema = z.object({
  id: z.string().regex(/^[a-z0-9]{1,16}$/),
  name: z.unknown().transform((s) => cleanText(s, 60)),
  kind: z.enum(GOAL_KINDS).catch("other"),
  target: amount,
  saved: amount,
  date: z.string().regex(/^(20\d{2})-(0[1-9]|1[0-2])$/),
  pace: z.enum(GOAL_PACES).catch("around"),
  // Missing, empty or not text: no note, so older goals parse exactly as before.
  note: z.unknown().transform((s) => cleanGoalNote(s) || undefined).optional(),
  costs: z.unknown().transform(parseGoalCosts).optional(),
});

const goalCostSchema = z.object({
  id: z.string().regex(/^[a-z0-9]{1,16}$/),
  name: z.unknown().transform((s) => cleanText(s, 40)),
  amount,
});

/** Reads a goal's cost boxes: keeps the valid ones, at most MAX_GOAL_COSTS; none at all reads as no boxes. */
function parseGoalCosts(raw: unknown): GoalCost[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: GoalCost[] = [];
  for (const item of raw) {
    const r = goalCostSchema.safeParse(item);
    if (r.success) out.push(r.data);
    if (out.length >= MAX_GOAL_COSTS) break;
  }
  return out.length > 0 ? out : undefined;
}

/** What the boxes add up to, to the cent. */
export const costsTotal = (costs: GoalCost[]): number => Math.round(costs.reduce((s, c) => s + c.amount, 0) * 100) / 100;

/** Cleans the write-in the same way as every other short text a person types, at most GOAL_NOTE_MAX characters. */
export function cleanGoalNote(raw: unknown): string {
  return cleanText(raw, GOAL_NOTE_MAX);
}

/** Reads stored goals: keeps the valid ones, at most MAX_GOALS. */
export function parseGoals(raw: unknown): Goal[] {
  if (!Array.isArray(raw)) return [];
  const out: Goal[] = [];
  for (const item of raw) {
    const r = goalSchema.safeParse(item);
    if (r.success) out.push(r.data.costs ? { ...r.data, target: costsTotal(r.data.costs) } : r.data);
    if (out.length >= MAX_GOALS) break;
  }
  return out;
}
