/**
 * Setup, part 2 (Dimitri, Dec 21, 2026: "add a second portion of the on-boarding after you've
 * entered into the platform where it asks more simple questions ... framing it about goals and
 * what they want out of it"). Design: anna-design/handoff/step4-one-font-and-onboarding.md item 4,
 * canvas board "After setup: four quick questions about your goals".
 *
 * Four questions, one a screen, each skippable: what you want from Anna, how far ahead you plan,
 * what's on your mind next (with what it costs), and how hard to push. The answers live in the
 * shared profile (`aims`), set the budget's goal lines (lib/goals/) and decide which home stacks
 * come first. Pure functions, no React.
 *
 * The answers also pick one of three internal profiles of who a person is, used only to order
 * the home stacks. It is never stored, shown or named on screen: it's worked out from the
 * answers each time it's needed.
 */
import { orderForKind, type StackId, type StackPrefs } from "../dashboard/stacks";
import { plusMonths } from "../goals/engine";
import { GOAL_KINDS, MAX_GOALS, type Goal, type GoalKind, type GoalPace } from "../goals/schema";
import type { SetupAnswers } from "./setup";

/** What the person wants from Anna, most of all. */
export const AIM_WANTS = ["basics", "picture", "grow"] as const;
export type AimWant = (typeof AIM_WANTS)[number];

/** How far ahead they plan, in years. */
export const AIM_HORIZONS = ["1", "5", "10"] as const;
export type AimHorizon = (typeof AIM_HORIZONS)[number];

/** What's on their mind next: a goal kind, or nothing big right now. */
export const AIM_NEXT = [...GOAL_KINDS, "none"] as const;
export type AimNext = GoalKind | "none";

export const AIM_PACES = ["aggressive", "around"] as const satisfies readonly GoalPace[];

/** "": not answered yet (the home card shows); "done": answered; "dismissed": Not now, kept off until Settings. */
export const AIM_STATES = ["", "done", "dismissed"] as const;
export type AimState = (typeof AIM_STATES)[number];

export interface Aims {
  state: AimState;
  want: AimWant | "";
  horizon: AimHorizon | "";
  next: AimNext | "";
  pace: GoalPace | "";
}

export const EMPTY_AIMS: Aims = { state: "", want: "", horizon: "", next: "", pace: "" };

/** The questions, in order. Pace is asked only when there's a goal to pace. */
export const AIM_QUESTIONS = ["want", "horizon", "next", "pace"] as const;
export type AimQuestion = (typeof AIM_QUESTIONS)[number];

const pick = <T extends string>(list: readonly T[], v: unknown): T | "" => (typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : "");

/** Reads stored answers safely: anything unknown reads as not answered. */
export function parseAims(raw: unknown): Aims {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    state: pick(AIM_STATES, r.state),
    want: pick(AIM_WANTS, r.want),
    horizon: pick(AIM_HORIZONS, r.horizon),
    next: pick(AIM_NEXT, r.next),
    pace: pick(AIM_PACES, r.pace),
  };
}

/** The questions to ask: pace only when the person has a goal, or picked one just now. */
export function aimQuestions(aims: Aims, goalCount: number): AimQuestion[] {
  const hasGoal = goalCount > 0 || (aims.next !== "" && aims.next !== "none");
  return AIM_QUESTIONS.filter((q) => q !== "pace" || hasGoal);
}

/**
 * Three internal profiles, from the strategy plan (never shown to people):
 * - "starter": early in their money life, wants the basics in order, near goals.
 * - "builder": building toward big decisions (a home, a family), wants the whole picture.
 * - "optimizer": established, wants every dollar working, long horizon, investments.
 */
export const KINDS = ["builder", "starter", "optimizer"] as const;
export type Kind = (typeof KINDS)[number];

const NEXT_POINTS: Partial<Record<AimNext, [Kind, number]>> = {
  emergency: ["starter", 1],
  debt: ["starter", 1],
  car: ["starter", 1],
  trip: ["starter", 1],
  home: ["builder", 2],
  retire: ["optimizer", 2],
};

/**
 * Picks the internal profile from the answers (and setup answers where they say more): what
 * they want counts most (3), then what's next (1 or 2), horizon (1), household (1) and
 * investments (1). A tie goes to the builder (the core user), then the starter.
 */
export function pickKind(aims: Aims, setup?: Partial<SetupAnswers>): Kind {
  const score: Record<Kind, number> = { builder: 0, starter: 0, optimizer: 0 };
  if (aims.want === "basics") score.starter += 3;
  if (aims.want === "picture") score.builder += 3;
  if (aims.want === "grow") score.optimizer += 3;
  if (aims.horizon === "1") score.starter += 1;
  if (aims.horizon === "5") score.builder += 1;
  if (aims.horizon === "10") score.optimizer += 1;
  const next = aims.next ? NEXT_POINTS[aims.next] : undefined;
  if (next) score[next[0]] += next[1];
  if (setup?.family === "partner" || setup?.family === "kids" || setup?.family === "both") score.builder += 1;
  if (setup?.invest === "investments" || setup?.invest === "both") score.optimizer += 1;
  return KINDS.reduce((best, k) => (score[k] > score[best] ? k : best), "builder" as Kind);
}

/** The month a goal picked here aims for: the horizon out, or a year when none was given. */
export function aimDate(today: string, horizon: AimHorizon | ""): string {
  return plusMonths(today.slice(0, 7), 12 * Number(horizon || "1"));
}

export interface AimsResult {
  aims: Aims;
  goals: Goal[];
  stacks: StackPrefs;
}

/**
 * Finishing part 2: saves the answers as done, adds the goal on their mind if they don't have
 * one of that kind yet (its cost as given, its date the horizon out), sets the chosen pace on
 * every goal, turns on Goals when there's one, and puts the stacks that fit this person first.
 * The person's pin stays first; nothing they turned off comes back.
 */
export function finishAims(
  current: { goals: Goal[]; stacks: StackPrefs; setup?: Partial<SetupAnswers> },
  answers: Aims,
  today: string,
  makeGoal: (kind: GoalKind) => Goal,
  cost = 0,
  shown: StackId[] = current.stacks.order,
): AimsResult {
  const aims: Aims = { ...answers, state: "done" };
  let goals = current.goals;
  const next = aims.next;
  if (next && next !== "none" && goals.length < MAX_GOALS && !goals.some((g) => g.kind === next)) {
    goals = [...goals, { ...makeGoal(next), target: Math.max(0, cost), date: aimDate(today, aims.horizon) }];
  }
  if (aims.pace) goals = goals.map((g) => ({ ...g, pace: aims.pace as GoalPace }));
  const withGoals = goals.length > 0 && !shown.includes("goals") && !current.stacks.hidden.includes("goals") ? [...shown, "goals" as const] : shown;
  const ordered = orderForKind(withGoals, pickKind(aims, current.setup));
  const pinned = current.stacks.pinned && ordered.includes(current.stacks.pinned) ? current.stacks.pinned : undefined;
  const order = pinned ? [pinned, ...ordered.filter((id) => id !== pinned)] : ordered;
  const { pinned: _old, ...rest } = current.stacks;
  return { aims, goals, stacks: { ...rest, order, custom: true, ...(pinned ? { pinned } : {}) } };
}
