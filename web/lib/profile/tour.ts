/**
 * The quick tour after setup (Dimitri's idea 33, Dec 22, 2026: "showing a quick 30sec worth of where to tap,
 * what it means"; docs/design/onboarding.md "Quick tour after the setup questions"; design hand-off step 9).
 *
 * Four tips on Home, one at a time, each pointing at the thing it explains. Whether the tour is waiting or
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

/** The four tips in order: move between stacks, get around, add or remove a stack, where numbers come from. */
export const TOUR_STEPS = ["stacks", "nav", "arrange", "sources"] as const;
export type TourStep = (typeof TOUR_STEPS)[number];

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

/** What a press does at tip `at` (0-based): the next tip's index, or "seen" after the last one. */
export function tourNext(at: number): number | "seen" {
  return at + 1 < TOUR_STEPS.length ? at + 1 : "seen";
}

/**
 * Where each tip points, first match that's on screen. `nav` is the floating pill on phones and the top menu
 * on computers; `sources` is the first "where it came from" line under a figure on a stack.
 */
export const TOUR_TARGETS: Record<TourStep, readonly string[]> = {
  stacks: ['[data-tour="stacks"]'],
  nav: [".tab-pill-bar", ".site-header .nav-list", ".site-header"],
  arrange: ['[data-tour="arrange"]'],
  sources: ['[data-tour="stacks"] .figure-source', '[data-tour="stacks"]'],
};
