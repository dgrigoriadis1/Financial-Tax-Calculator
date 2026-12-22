/**
 * Where a tour tip sits next to the part it points at (design hand-off step 9): below it when there's room,
 * otherwise above, kept inside the screen with a margin on every side, so a 320 px phone never scrolls
 * sideways. The pointer stays over the middle of the lit part, but never past the tip's rounded corners.
 *
 * Pure numbers in CSS pixels, so it's tested without a browser (tests/tour.test.ts).
 */

export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface TipPlace {
  top: number;
  left: number;
  /** Which side of the lit part the tip is on; the pointer is on the opposite edge of the tip. */
  side: "below" | "above";
  /** The pointer's centre, from the tip's left edge. */
  pointerX: number;
}

/** Room kept between the tip and the screen's edge (12 px, --space-3). */
export const TIP_MARGIN = 12;
/** Room between the lit part and the tip: the 4 px ring plus the 16 px pointer. */
export const TIP_GAP = 20;
/** How close the pointer may come to the tip's side (past the rounded corner). */
export const POINTER_INSET = 24;

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), Math.max(lo, hi));

export function placeTip(target: Box, tip: { width: number; height: number }, screen: { width: number; height: number }): TipPlace {
  const below = target.top + target.height + TIP_GAP;
  const above = target.top - TIP_GAP - tip.height;
  const roomBelow = screen.height - TIP_MARGIN - below;
  const roomAbove = above - TIP_MARGIN;
  // Below if it fits, else above if it fits, else on whichever side of the lit part has more screen.
  const moreBelow = screen.height - (target.top + target.height) >= target.top;
  const side: TipPlace["side"] = roomBelow >= tip.height ? "below" : roomAbove >= 0 ? "above" : moreBelow ? "below" : "above";
  const top = clamp(side === "below" ? below : above, TIP_MARGIN, screen.height - TIP_MARGIN - tip.height);
  const centre = target.left + target.width / 2;
  const left = clamp(centre - tip.width / 2, TIP_MARGIN, screen.width - TIP_MARGIN - tip.width);
  const pointerX = clamp(centre - left, POINTER_INSET, tip.width - POINTER_INSET);
  return { top, left, side, pointerX };
}
