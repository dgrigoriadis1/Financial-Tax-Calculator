/**
 * Dashboard stacks (Dimitri's Dec 19 design brief): the home screen is a row
 * of stacks, one tool each, that the person can turn on or off and reorder.
 * Anna suggests a hidden stack once the profile shows it would have something
 * to say. The look is the design team's; this file only decides which stacks
 * show and in what order.
 */
import type { Profile } from "../profile/schema";
import { hasRainy } from "../rainy/schema";
import { hasNewPlace } from "../housing/placeSchema";
import { EMPTY_SETUP, familyFrom, hasFamily, hasInvestments, plansRetirement, type SetupAnswers } from "../profile/setup";

export const STACK_IDS = ["found", "pay", "budget", "profile", "goals", "room", "guard", "worth", "next", "rate", "loan", "gains", "family", "cards", "benefits", "pension", "shared", "credit", "brokerage", "rainy", "place"] as const;
export type StackId = (typeof STACK_IDS)[number];

/**
 * Always on from the start (design decision for setup, Dec 21, 2026): the money check, take-home,
 * the budget and the profile, money check first ("Lead with the check", Dec 13). Everything else
 * turns on only when a setup answer points to it, or is suggested once the profile has something
 * for it, never added on its own.
 */
export const DEFAULT_STACKS: StackId[] = ["found", "pay", "budget", "profile"];

/** Where each stack's own page is: the page its "open" link goes to on Home. */
export const STACK_HREF: Record<StackId, string> = {
  found: "/check", pay: "/tools/tax-calculator", budget: "/budget", profile: "/profile", goals: "/budget#goals",
  room: "/tools/savings-room", guard: "/tools/savings-room#guard-heading", worth: "/net-worth", next: "/tools/next-1000",
  rate: "/tools/rate-change", loan: "/tools/benefits#loan-heading", gains: "/tools/capital-gains", family: "/family",
  cards: "/tools/credit-cards", benefits: "/tools/benefits", pension: "/tools/pension-timing", shared: "/budget/shared",
  credit: "/tools/credit-score", brokerage: "/tools/brokerage-cost", rainy: "/tools/rainy-day", place: "/tools/new-place",
};

/**
 * The stack a page belongs to, for the stacks list beside a tool on an iPad held sideways (design step 11). A page
 * that two stacks open into belongs to the one that opens it at the top (Benefits, not the student loan part of it).
 */
export function stackForPath(pathname: string): StackId | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  const whole = STACK_IDS.find((id) => STACK_HREF[id] === path);
  return whole ?? null;
}

export interface StackPrefs {
  /** Stacks turned on, in the order shown. */
  order: StackId[];
  /** Stacks the person turned off, so Anna doesn't suggest them again. */
  hidden: StackId[];
  /** False until the person changes anything; until then new defaults still apply. */
  custom: boolean;
  /** Suggestions the person said Not now to, with the day they may come back (YYYY-MM-DD). */
  snoozed: Partial<Record<StackId, string>>;
  /** The stack the person pinned to the front (transitions doc, row 18: a pin, not a like). It stays first until unpinned or moved. */
  pinned?: StackId;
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
  const pinned = isStackId(r.pinned) && order.includes(r.pinned) ? r.pinned : undefined;
  return pinned ? { order, hidden, custom, snoozed, pinned } : { order, hidden, custom, snoozed };
}

/** Which stacks would have something real to show for this person. */
export function relevantStacks(p: Profile): StackId[] {
  const out: StackId[] = [];
  const setup = p.setup ?? EMPTY_SETUP;
  const h = p.household;
  const household = h.partner || h.childrenUnder6 + h.children6to17 > 0;
  if (p.goals.length > 0) out.push("goals");
  if (p.rrspRoom + p.tfsaRoom + p.fhsaRoom + p.rrsp > 0) out.push("room");
  if (p.assets.length > 0 || p.debts.length > 0) out.push("worth");
  if (p.debts.length > 0) out.push("next");
  if (p.variableDebt > 0) out.push("rate");
  const g = p.guard;
  if (g.tfsaIn + g.tfsaOut + g.rrspIn + g.fhsaIn > 0 || g.resp.length > 0) out.push("guard");
  if (p.studentLoanPayment > 0) out.push("loan");
  if (p.assets.some((a) => a.kind === "nonRegistered" && a.value > 0) || hasInvestments(setup)) out.push("gains");
  if (p.guard.resp.length > 0 || hasFamily(setup)) out.push("family");
  // Setup answers (design, Dec 21, step3-setup.md section 2): each one that points to a stack makes it relevant,
  // so a stack switched off on the plan screen stays a suggestion on Home.
  if (setup.cards === "yes" || p.currentCard !== "none") out.push("cards");
  if (household || hasFamily(setup)) out.push("benefits");
  if (plansRetirement(setup)) out.push("pension");
  if (setup.shares === "yes") out.push("shared");
  // The credit picture (idea 28) once the person has answered any of its questions or added their score.
  const c = p.credit;
  if (c && (c.late !== "" || c.oldestYears !== null || c.inquiries !== null || c.score > 0)) out.push("credit");
  // What your brokerage costs, once the person has named their brokerage or the cash left uninvested there.
  if (p.brokerage && (p.brokerage.id !== "" || p.brokerage.cash > 0)) out.push("brokerage");
  // The rainy day fund (idea 42), once there's a fund goal or the person has set the fund their way.
  if (p.goals.some((g) => g.kind === "emergency") || (p.rainyDay && hasRainy(p.rainyDay))) out.push("rainy");
  // Try a new place (idea 50), once the person has tried one or planned a move.
  if (p.goals.some((g) => g.kind === "move") || (p.newPlace && hasNewPlace(p.newPlace))) out.push("place");
  for (const id of housingStacks(setup)) if (!out.includes(id)) out.push(id);
  return out;
}

/** The stacks to show, in order: exactly the person's own list. Nothing is added without a tap. */
export function visibleStacks(prefs: StackPrefs, _p?: Profile): StackId[] {
  const pin = prefs.pinned;
  return pin && prefs.order.includes(pin) ? [pin, ...prefs.order.filter((id) => id !== pin)] : prefs.order;
}

/** A pin keeps a stack first; moving something above it, or moving it, lets it go. */
const keepPin = (prefs: StackPrefs, order: StackId[]): StackId | undefined => (prefs.pinned && order[0] === prefs.pinned ? prefs.pinned : undefined);

/** Pins a stack to the front, or unpins it if it's the pinned one (it then stays where it is). */
export function pinStack(prefs: StackPrefs, shown: StackId[], id: StackId): StackPrefs {
  if (!shown.includes(id)) return prefs;
  if (prefs.pinned === id) return { ...prefs, order: shown, pinned: undefined, custom: true };
  return { ...prefs, order: [id, ...shown.filter((s) => s !== id)], pinned: id, custom: true };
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
  return { ...prefs, order, hidden: [], custom: true, pinned: undefined };
}

export function addStack(prefs: StackPrefs, shown: StackId[], id: StackId): StackPrefs {
  return { ...prefs, order: shown.includes(id) ? shown : [...shown, id], hidden: prefs.hidden.filter((h) => h !== id), custom: true };
}

export function removeStack(prefs: StackPrefs, shown: StackId[], id: StackId): StackPrefs {
  const order = shown.filter((s) => s !== id);
  return { ...prefs, order, hidden: prefs.hidden.includes(id) ? prefs.hidden : [...prefs.hidden, id], custom: true, pinned: keepPin(prefs, order) };
}

export function moveStack(prefs: StackPrefs, shown: StackId[], id: StackId, by: -1 | 1): StackPrefs {
  const i = shown.indexOf(id);
  const j = i + by;
  if (i < 0 || j < 0 || j >= shown.length) return prefs;
  const order = [...shown];
  [order[i], order[j]] = [order[j], order[i]];
  return { ...prefs, order, custom: true, pinned: keepPin(prefs, order) };
}

/** Drag to reorder: puts a shown stack at a new place in the list. */
export function moveStackTo(prefs: StackPrefs, shown: StackId[], id: StackId, to: number): StackPrefs {
  const i = shown.indexOf(id);
  if (i < 0 || to < 0 || to >= shown.length || to === i) return prefs;
  const order = shown.filter((s) => s !== id);
  order.splice(to, 0, id);
  return { ...prefs, order, custom: true, pinned: keepPin(prefs, order) };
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
  budget: ["budget"],
  benefits: ["benefits"],
  cards: ["cards"],
  debt: ["next", "worth"],
  save: ["room"],
};

/**
 * What the home answer turns on (design hand-off step 5, Dec 22, 2026): renting turns on the
 * budget, where the rent line goes, and Savings room, where the FHSA for a first home sits; a
 * mortgage turns on the rate change tool and Net worth, where the home and its mortgage sit;
 * owning it outright turns on Net worth for the home's value; living with family turns on the
 * budget only. The budget is always on from the start, so it's listed only to say what it's for.
 */
export function housingStacks(setup: SetupAnswers): StackId[] {
  switch (setup.housing) {
    case "rent":
      return ["budget", "room"];
    case "mortgage":
      return ["rate", "worth"];
    case "owned":
      return ["worth"];
    case "family":
      return ["budget"];
    default:
      return [];
  }
}

/** The stacks each setup answer turns on (design, Dec 21, 2026, step3-setup.md section 2). */
export function setupStacks(setup: SetupAnswers): StackId[] {
  return [
    ...(setup.cards === "yes" ? (["cards"] as const) : []),
    ...housingStacks(setup),
    ...(hasFamily(setup) ? (["family", "benefits"] as const) : []),
    ...(hasInvestments(setup) ? (["gains"] as const) : []),
    ...(plansRetirement(setup) ? (["pension"] as const) : []),
    ...(setup.shares === "yes" ? (["shared"] as const) : []),
  ];
}

/**
 * The stacks a first run starts (design decision, Dec 21, 2026): the four always on, then what
 * the help answers point to, in answer order, then what the setup answers point to, each once.
 * A goal turns on Goals. "Know where my money goes" points to Budget, which is already on.
 */
export function stacksFor(answers: readonly HelpAnswer[], hasGoals = false, setup: SetupAnswers = EMPTY_SETUP): StackId[] {
  return [
    ...new Set([
      ...DEFAULT_STACKS,
      ...answers.slice(0, MAX_HELP_ANSWERS).flatMap((a) => HELP_STACKS[a]),
      ...setupStacks(setup),
      ...(hasGoals ? (["goals"] as const) : []),
    ]),
  ];
}

/** Stack choices from the first run's plan screen: the ones left on, in order. */
export function firstRunStacks(prefs: StackPrefs, on: StackId[]): StackPrefs {
  return { ...prefs, order: [...new Set(on)], hidden: prefs.hidden.filter((h) => !on.includes(h)), custom: true };
}

/**
 * The setup questions the first run can ask, in order, one screen each. Who lives with you is
 * asked later, where it matters (Dimitri, Dec 21, 2026); whether you rent or own took its place.
 */
export const SETUP_QUESTIONS = ["cards", "housing", "invest", "shares"] as const;
export type SetupQuestion = (typeof SETUP_QUESTIONS)[number];

export interface SetupContext {
  answers: readonly HelpAnswer[];
  /** The card Anna already has for the person ("none" when there's none). */
  currentCard: string;
  /** True when the profile already says there's a partner or children. */
  household: { partner: boolean; childrenUnder6: number; children6to17: number };
  /** True when the person is already in a shared budget. */
  inSharedBudget: boolean;
  /** Rent paid last year, from the profile's home costs. */
  rentPaid?: number;
  /** True when the profile already lists a mortgage with something owing. */
  mortgage?: boolean;
}

/**
 * What the profile or the help answers already say, so the question isn't asked: picking "Pick
 * a better credit card" or having a card says yes to cards, a mortgage in the profile says you
 * own with a mortgage and rent paid says you rent, a household in the profile gives the family
 * answer, and being in a shared budget says yes to sharing costs.
 */
export function impliedSetup(ctx: SetupContext): Partial<SetupAnswers> {
  const family = familyFrom(ctx.household);
  return {
    ...(ctx.answers.includes("cards") || ctx.currentCard !== "none" ? { cards: "yes" as const } : {}),
    ...(ctx.mortgage ? { housing: "mortgage" as const } : (ctx.rentPaid ?? 0) > 0 ? { housing: "rent" as const } : {}),
    ...(family ? { family } : {}),
    ...(ctx.inSharedBudget ? { shares: "yes" as const } : {}),
  };
}

/** The setup questions to ask: each one only when the profile and help answers don't already answer it. */
export function setupQuestions(ctx: SetupContext): SetupQuestion[] {
  const known = impliedSetup(ctx);
  return SETUP_QUESTIONS.filter((q) => known[q] === undefined);
}

/**
 * Setup part 2 (lib/profile/aims.ts): which stacks come first for each of the three internal
 * profiles of who a person is. Only the order changes: a stack the person didn't have on isn't
 * added, and the rest keep their order after these.
 */
export const KIND_FIRST: Record<"builder" | "starter" | "optimizer", StackId[]> = {
  starter: ["budget", "pay", "goals", "found", "next", "loan", "benefits"],
  builder: ["found", "goals", "budget", "room", "family", "shared", "worth"],
  optimizer: ["worth", "room", "found", "gains", "guard", "pension", "cards"],
};

/** The shown stacks reordered for one internal profile: its first stacks in its order, then the rest as they were. */
export function orderForKind(shown: readonly StackId[], kind: keyof typeof KIND_FIRST): StackId[] {
  const first = KIND_FIRST[kind].filter((id) => shown.includes(id));
  return [...new Set([...first, ...shown])];
}
