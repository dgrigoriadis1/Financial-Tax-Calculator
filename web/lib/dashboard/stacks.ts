/**
 * Dashboard stacks (Dimitri's Dec 19 design brief): the home screen is a row
 * of stacks, one tool each, that the person can turn on or off and reorder.
 * Anna suggests a hidden stack once the profile shows it would have something
 * to say. The look is the design team's; this file only decides which stacks
 * show and in what order.
 */
import type { Profile } from "../profile/schema";

export const STACK_IDS = ["found", "pay", "room", "guard", "worth", "next", "rate", "loan", "gains"] as const;
export type StackId = (typeof STACK_IDS)[number];

/** Shown to everyone until they change it. */
export const DEFAULT_STACKS: StackId[] = ["found", "pay", "room", "worth", "next"];

export interface StackPrefs {
  /** Stacks turned on, in the order shown. */
  order: StackId[];
  /** Stacks the person turned off, so Anna doesn't suggest them again. */
  hidden: StackId[];
  /** False until the person changes anything; until then new defaults still apply. */
  custom: boolean;
}

export const EMPTY_STACKS: StackPrefs = { order: [...DEFAULT_STACKS], hidden: [], custom: false };

export const isStackId = (v: unknown): v is StackId => typeof v === "string" && (STACK_IDS as readonly string[]).includes(v);

/** Reads stored stack choices safely: unknown ids and repeats are dropped. */
export function parseStacks(raw: unknown): StackPrefs {
  if (!raw || typeof raw !== "object") return { ...EMPTY_STACKS, order: [...DEFAULT_STACKS] };
  const r = raw as Record<string, unknown>;
  const custom = r.custom === true;
  const uniq = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter(isStackId))] : []);
  const hidden = uniq(r.hidden);
  const order = custom ? uniq(r.order).filter((id) => !hidden.includes(id)) : [...DEFAULT_STACKS];
  return { order, hidden, custom };
}

/** Which stacks would have something real to show for this person. */
export function relevantStacks(p: Profile): StackId[] {
  const out: StackId[] = [];
  if (p.variableDebt > 0) out.push("rate");
  const g = p.guard;
  if (g.tfsaIn + g.tfsaOut + g.rrspIn + g.fhsaIn > 0 || g.resp.length > 0) out.push("guard");
  if (p.studentLoanPayment > 0) out.push("loan");
  if (p.assets.some((a) => a.kind === "nonRegistered" && a.value > 0)) out.push("gains");
  return out;
}

/** The stacks to show, in order: the person's own list, plus defaults' relevant extras until they customise. */
export function visibleStacks(prefs: StackPrefs, p: Profile): StackId[] {
  if (prefs.custom) return prefs.order;
  const extra = relevantStacks(p).filter((id) => !prefs.order.includes(id) && !prefs.hidden.includes(id));
  return [...prefs.order, ...extra];
}

/** Hidden or never-added stacks that would have something to show, to suggest adding. */
export function suggestedStacks(prefs: StackPrefs, p: Profile): StackId[] {
  const shown = visibleStacks(prefs, p);
  return relevantStacks(p).filter((id) => !shown.includes(id) && !prefs.hidden.includes(id));
}

export function addStack(prefs: StackPrefs, shown: StackId[], id: StackId): StackPrefs {
  return { order: shown.includes(id) ? shown : [...shown, id], hidden: prefs.hidden.filter((h) => h !== id), custom: true };
}

export function removeStack(prefs: StackPrefs, shown: StackId[], id: StackId): StackPrefs {
  return { order: shown.filter((s) => s !== id), hidden: prefs.hidden.includes(id) ? prefs.hidden : [...prefs.hidden, id], custom: true };
}

export function moveStack(prefs: StackPrefs, shown: StackId[], id: StackId, by: -1 | 1): StackPrefs {
  const i = shown.indexOf(id);
  const j = i + by;
  if (i < 0 || j < 0 || j >= shown.length) return prefs;
  const order = [...shown];
  [order[i], order[j]] = [order[j], order[i]];
  return { ...prefs, order, custom: true };
}

export function resetStacks(): StackPrefs {
  return { order: [...DEFAULT_STACKS], hidden: [], custom: false };
}
