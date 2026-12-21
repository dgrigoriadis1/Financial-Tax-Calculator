/**
 * Dashboard stacks (Dimitri's Dec 19 design brief): the home screen is a row
 * of stacks, one tool each, that the person can turn on or off and reorder.
 * Anna suggests a hidden stack once the profile shows it would have something
 * to say. The look is the design team's; this file only decides which stacks
 * show and in what order.
 */
import type { Profile } from "../profile/schema";

export const STACK_IDS = ["found", "pay", "budget", "profile", "goals", "room", "guard", "worth", "next", "rate", "loan", "gains", "family"] as const;
export type StackId = (typeof STACK_IDS)[number];

/**
 * Always on from the start (design decision for setup, Dec 21, 2026): the money check, take-home,
 * the budget and the profile, money check first ("Lead with the check", Dec 13). Everything else
 * turns on only when a setup answer points to it, or is suggested once the profile has something
 * for it, never added on its own.
 */
export const DEFAULT_STACKS: StackId[] = ["found", "pay", "budget", "profile"];

export interface StackPrefs {
  /** Stacks turned on, in the order shown. */
  order: StackId[];
  /** Stacks the person turned off, so Anna doesn't suggest them again. */
  hidden: StackId[];
  /** False until the person changes anything; until then new defaults still apply. */
  custom: boolean;
  /** Suggestions the person said Not now to, with the day they may come back (YYYY-MM-DD). */
  snoozed: Partial<Record<StackId, string>>;
}

/** Not now hides a suggestion for this many days (Dimitri, Dec 19). */
export const SNOOZE_DAYS = 30;

export const PRESETS = {
  budgeting: ["pay", "budget", "goals"],
  everything: [...STACK_IDS],
} as const satisfies Record<string, readonly StackId[]>;

export const EMPTY_STACKS: StackPrefs = { order: [...DEFAULT_STACKS], hidden: [], custom: false, snoozed: {} };

export const isStackId = (v: unknown): v is StackId => typeof v === "string" && (STACK_IDS as readonly string[]).includes(v);

/** Reads stored stack choices safely: unknown ids and repeats are dropped. */
export function parseStacks(raw: unknown): StackPrefs {
  if (!raw || typeof raw !== "object") return { ...EMPTY_STACKS, order: [...DEFAULT_STACKS], snoozed: {} };
  const r = raw as Record<string, unknown>;
  const custom = r.custom === true;
  const uniq = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter(isStackId))] : []);
  const hidden = uniq(r.hidden);
  const order = custom ? uniq(r.order).filter((id) => !hidden.includes(id)) : [...DEFAULT_STACKS];
  const snoozed: Partial<Record<StackId, string>> = {};
  if (r.snoozed && typeof r.snoozed === "object") {
    for (const [k, v] of Object.entries(r.snoozed as Record<string, unknown>)) {
      if (isStackId(k) && typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) snoozed[k] = v;
    }
  }
  return { order, hidden, custom, snoozed };
}

/** Which stacks would have something real to show for this person. */
export function relevantStacks(p: Profile): StackId[] {
  const out: StackId[] = [];
  if (p.goals.length > 0) out.push("goals");
  if (p.rrspRoom + p.tfsaRoom + p.fhsaRoom + p.rrsp > 0) out.push("room");
  if (p.assets.length > 0 || p.debts.length > 0) out.push("worth");
  if (p.debts.length > 0) out.push("next");
  if (p.variableDebt > 0) out.push("rate");
  const g = p.guard;
  if (g.tfsaIn + g.tfsaOut + g.rrspIn + g.fhsaIn > 0 || g.resp.length > 0) out.push("guard");
  if (p.studentLoanPayment > 0) out.push("loan");
  if (p.assets.some((a) => a.kind === "nonRegistered" && a.value > 0)) out.push("gains");
  if (p.guard.resp.length > 0) out.push("family");
  return out;
}

/** The stacks to show, in order: exactly the person's own list. Nothing is added without a tap. */
export function visibleStacks(prefs: StackPrefs, _p?: Profile): StackId[] {
  return prefs.order;
}

/** Hidden or never-added stacks that would have something to show, to suggest adding; Not now keeps one away until its date. */
export function suggestedStacks(prefs: StackPrefs, p: Profile, today = "0000-00-00"): StackId[] {
  const shown = visibleStacks(prefs, p);
  return relevantStacks(p).filter((id) => !shown.includes(id) && !prefs.hidden.includes(id) && !((prefs.snoozed[id] ?? "") > today));
}

export function snoozeStack(prefs: StackPrefs, id: StackId, today: string): StackPrefs {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + SNOOZE_DAYS);
  return { ...prefs, snoozed: { ...prefs.snoozed, [id]: d.toISOString().slice(0, 10) } };
}

export function applyPreset(prefs: StackPrefs, preset: keyof typeof PRESETS): StackPrefs {
  const order = [...PRESETS[preset]];
  // A preset only sets what shows; it doesn't count as turning the rest off, so Anna can still suggest them.
  return { ...prefs, order, hidden: [], custom: true };
}

export function addStack(prefs: StackPrefs, shown: StackId[], id: StackId): StackPrefs {
  return { ...prefs, order: shown.includes(id) ? shown : [...shown, id], hidden: prefs.hidden.filter((h) => h !== id), custom: true };
}

export function removeStack(prefs: StackPrefs, shown: StackId[], id: StackId): StackPrefs {
  return { ...prefs, order: shown.filter((s) => s !== id), hidden: prefs.hidden.includes(id) ? prefs.hidden : [...prefs.hidden, id], custom: true };
}

export function moveStack(prefs: StackPrefs, shown: StackId[], id: StackId, by: -1 | 1): StackPrefs {
  const i = shown.indexOf(id);
  const j = i + by;
  if (i < 0 || j < 0 || j >= shown.length) return prefs;
  const order = [...shown];
  [order[i], order[j]] = [order[j], order[i]];
  return { ...prefs, order, custom: true };
}

/** Drag to reorder: puts a shown stack at a new place in the list. */
export function moveStackTo(prefs: StackPrefs, shown: StackId[], id: StackId, to: number): StackPrefs {
  const i = shown.indexOf(id);
  if (i < 0 || to < 0 || to >= shown.length || to === i) return prefs;
  const order = shown.filter((s) => s !== id);
  order.splice(to, 0, id);
  return { ...prefs, order, custom: true };
}

export function resetStacks(): StackPrefs {
  return { order: [...DEFAULT_STACKS], hidden: [], custom: false, snoozed: {} };
}

/**
 * First run, screen 1 (docs/design/onboarding.md): "What do you want help with?", up to three.
 * Answers shape the stacks below; nothing is picked for the person.
 */
export const HELP_ANSWERS = ["tax", "budget", "benefits", "cards", "debt", "save"] as const;
export type HelpAnswer = (typeof HELP_ANSWERS)[number];
export const MAX_HELP_ANSWERS = 3;

const HELP_STACKS: Record<HelpAnswer, StackId[]> = {
  tax: ["room"],
  budget: [],
  benefits: [],
  cards: [],
  debt: ["next", "worth"],
  save: ["room"],
};

/**
 * The stacks a first run starts (design decision, Dec 21, 2026): the four always on, then what
 * the answers point to, in answer order, each once. A goal turns on Goals. Budget, benefits and
 * cards are already covered by the four (the money check holds cards and benefits).
 */
export function stacksFor(answers: readonly HelpAnswer[], hasGoals = false): StackId[] {
  return [...new Set([...DEFAULT_STACKS, ...answers.slice(0, MAX_HELP_ANSWERS).flatMap((a) => HELP_STACKS[a]), ...(hasGoals ? (["goals"] as const) : [])])];
}

/** Stack choices from the first run's plan screen: the ones left on, in order. */
export function firstRunStacks(prefs: StackPrefs, on: StackId[]): StackPrefs {
  return { ...prefs, order: [...new Set(on)], hidden: prefs.hidden.filter((h) => !on.includes(h)), custom: true };
}
