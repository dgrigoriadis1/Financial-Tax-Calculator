/*
 * Four UI functions from Dimitri's Dec 22, 2026 reel (docs/design/ui-details.md, "Ten UI functions", rows 5 to 8;
 * backlog 38). The parts that are plain sums live here so they can be tested without a browser.
 */

/** Row 5: the next count after a tap on minus (-1) or plus (+1), kept between 0 and `max`. */
export function stepCount(value: number, delta: -1 | 1, max: number): number {
  const n = Math.floor(Number.isFinite(value) ? value : 0) + delta;
  return Math.min(Math.max(n, 0), max);
}

/** Row 8: how the share button works here. Phones use the phone's own share sheet; computers open in place. */
export function shareMode(canShare: boolean, coarsePointer: boolean): "native" | "inline" {
  return canShare && coarsePointer ? "native" : "inline";
}

/** Row 8: an email the person writes themselves, with the subject and the text (and link) filled in. */
export function mailtoHref(subject: string, text: string, url?: string): string {
  const body = url ? (text ? `${text}\n\n${url}` : url) : text;
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

type Box = { left: number; top: number; width: number; height: number };

/**
 * Row 6: how far a stack just added or pinned travels to the Home tab, from its button's middle to the tab's
 * middle, and how small it gets on the way (the tab's size against the button's, never bigger than it was).
 */
export function flyPath(from: Box, to: Box): { dx: number; dy: number; scale: number } {
  const dx = Math.round(to.left + to.width / 2 - (from.left + from.width / 2));
  const dy = Math.round(to.top + to.height / 2 - (from.top + from.height / 2));
  const scale = from.width > 0 ? Math.min(1, Math.max(0.1, to.width / from.width)) : 1;
  return { dx, dy, scale: Math.round(scale * 100) / 100 };
}
