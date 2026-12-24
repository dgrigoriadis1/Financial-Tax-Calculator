/**
 * Scroll and movement (design hand-off step 19, Dimitri's Dec 24, 2026 reel): the stack is what moves, text and
 * cards stay calm. Built with CSS and the browser's own APIs, no animation package. Every moment plays once per
 * visit and is off with Reduce motion.
 */

/** Session flag: the Home stack has dropped into place once this visit (read before paint by prepaint.ts). */
export const STACK_DROP_KEY = "anna-stack-dropped";

/** How far down the page before the floating pill may tuck away, in CSS pixels. */
export const PILL_TUCK_AFTER = 120;
/** The smallest scroll step that counts as a direction, so a jittery finger doesn't flick the pill. */
export const PILL_TUCK_STEP = 6;
/** A scroll counts as the person's own only this soon after a wheel, touch or key (ms), not a page jumping to an anchor. */
export const PILL_INPUT_WINDOW = 400;

/**
 * Whether the pill should be tucked after a scroll from `last` to `y`. It tucks on a scroll down past the first
 * screen, shows again on any scroll up and near the top, and holds otherwise.
 */
export function nextTucked(tucked: boolean, last: number, y: number): boolean {
  if (y <= PILL_TUCK_AFTER) return false;
  if (y - last >= PILL_TUCK_STEP) return true;
  if (last - y >= PILL_TUCK_STEP) return false;
  return tucked;
}
