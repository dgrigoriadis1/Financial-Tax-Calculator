/**
 * The quick tour after setup (Dimitri's idea 33, Dec 22, 2026: "showing a quick 30sec worth of where to tap,
 * what it means"; docs/design/onboarding.md "Quick tour after the setup questions"; design hand-off step 9).
 *
 * Design hand-off step 9 (Dec 22, 2026) is the source of truth: four tips on Home, one at a time, each pointing
 * at the thing it explains: the first stack, the Budget stack, the floating pill (the top menu on computers) and
 * the Profile tab (the Profile link in the top menu on computers). Whether the tour is waiting or
 * was seen is kept in the one living profile (`tour`), so it shows once on every device when signed in.
 *
 * - ""     never set up through /start (profiles from before the tour, or people who skipped setup): no tour.
 * - "due"  setup just ended, or Settings asked for it again: Home shows the tour.
 * - "seen" skipped or finished: never shown again unless Settings replays it.
 *
 * Pure logic, no React, so it's tested without a browser (tests/tour.test.ts).
 */

import { z } from "zod";

export const TOUR_STATES = ["", "due", "seen"] as const;
export type TourState = (typeof TOUR_STATES)[number];

/** The four tips in order (step 9): Your stacks, What's left, Get around, Your profile. */
export const TOUR_STEPS = ["stacks", "budget", "nav", "profile"] as const;
export type TourStep = (typeof TOUR_STEPS)[number];

/**
 * The tips this person sees. The Budget tip points at the Budget stack, so when that stack isn't on their Home
 * (turned off in "Change your stacks") the tip is left out and the counter reads "1 of 3" rather than pointing
 * at nothing.
 */
export function tourSteps(budgetOnHome: boolean): TourStep[] {
  return TOUR_STEPS.filter((s) => s !== "budget" || budgetOnHome);
}

/** Anything unknown, from an older build or a bad save, reads as no tour rather than failing the profile. */
export function parseTour(raw: unknown): TourState {
  return z.enum(TOUR_STATES).catch("").parse(raw);
}

/** Setup just ended: the tour is due, unless it was already seen (running setup again doesn't replay it). */
export function tourAfterSetup(state: TourState): TourState {
  return state === "seen" ? "seen" : "due";
}

/** Home shows the tour only while it's due. */
export function tourShows(state: TourState): boolean {
  return state === "due";
}

/** What a press does at tip `at` (0-based) of `total` tips: the next tip's index, or "seen" after the last one. */
export function tourNext(at: number, total: number = TOUR_STEPS.length): number | "seen" {
  return at + 1 < total ? at + 1 : "seen";
}

/**
 * Where each tip points, first match that's on screen. `stacks` is the first stack on Home and `budget` the
 * Budget stack; `nav` is the floating pill on phones and the top menu on computers; `profile` is the pill's
 * Profile tab on phones and the Profile link in the top menu on computers.
 */
export const TOUR_TARGETS: Record<TourStep, readonly string[]> = {
  stacks: ['[data-tour="stacks"] .stack', '[data-tour="stacks"]'],
  budget: ['[data-tour="stacks"] .stack[data-stack="budget"]'],
  nav: [".tab-pill-bar", ".site-header .nav-list", ".site-header"],
  profile: ['.tab-pill-bar [data-tab="profile"]', '.site-header .nav-list [data-tour="profile"]', ".site-header"],
};

/** Whether a tip's lit part is on a computer's top menu rather than the phone's pill (its words differ). */
export const tourWide = (step: TourStep, target: Element | null) =>
  (step === "nav" || step === "profile") && target !== null && target.closest(".tab-pill-bar") === null;
