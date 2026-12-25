/**
 * The round colour dial (design step 17: "Colour wheel: conic dial with a white 28 px knob"; Dimitri, Dec 19:
 * "ideally a colour wheel"). Pure geometry, no React: the ring runs clockwise from red at the top, the same way
 * CSS draws conic-gradient(from 0deg), so a point on the ring and the hue under it always agree.
 */

export const HUE_MIN = 0;
export const HUE_MAX = 359;
/** Page Up and Page Down move the knob this far; the arrows move it one degree. */
export const HUE_PAGE_STEP = 10;
/** The knob's centre sits this far out from the middle, as a share of the dial's width: (160 / 2 - 28 / 2) / 160. */
export const KNOB_RADIUS = 66 / 160;
/** A press nearer the middle than this share of the dial's width is ignored: the angle there jumps about. */
export const DEAD_ZONE = 0.12;

/** Any number of degrees as a whole hue from 0 to 359. */
export function normaliseHue(deg: number): number {
  if (!Number.isFinite(deg)) return HUE_MIN;
  const h = Math.round(deg) % 360;
  return h < 0 ? h + 360 : h + 0; // + 0 turns -0 into 0
}

/**
 * The hue under a point, from its offset to the dial's middle in screen terms (x to the right, y downwards).
 * Straight up is 0, right is 90, down is 180 and left is 270. Null at the very middle, where there is no angle.
 */
export function angleToHue(dx: number, dy: number): number | null {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || (dx === 0 && dy === 0)) return null;
  const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
  return normaliseHue(deg);
}

/**
 * The hue under a pointer at (x, y) on a dial whose box starts at (left, top) and is `size` wide, or null when the
 * press lands in the dial's still middle.
 */
export function pointToHue(x: number, y: number, box: { left: number; top: number; width: number; height: number }): number | null {
  const size = Math.min(box.width, box.height);
  if (!(size > 0)) return null;
  const dx = x - (box.left + box.width / 2);
  const dy = y - (box.top + box.height / 2);
  if (Math.hypot(dx, dy) < size * DEAD_ZONE) return null;
  return angleToHue(dx, dy);
}

/** Where the knob's centre sits for a hue, as percentages of the dial's box from its top-left corner. */
export function hueToKnobPosition(hue: number, radius = KNOB_RADIUS): { x: number; y: number } {
  const rad = (normaliseHue(hue) * Math.PI) / 180;
  const round = (v: number) => Math.round(v * 100) / 100;
  return { x: round(50 + radius * 100 * Math.sin(rad)), y: round(50 - radius * 100 * Math.cos(rad)) };
}

/** The key a hue is read out as. Wide bands, so the name matches what most people would call the colour. */
export type HueName = "red" | "orange" | "yellow" | "green" | "teal" | "blue" | "purple" | "pink";

const BANDS: Array<[number, HueName]> = [
  [15, "red"], [45, "orange"], [70, "yellow"], [160, "green"], [195, "teal"], [255, "blue"], [290, "purple"], [345, "pink"], [360, "red"],
];

export function hueName(hue: number): HueName {
  const h = normaliseHue(hue);
  return BANDS.find(([end]) => h < end)![1];
}

/** The hue after a key press, or null for a key the dial doesn't use. Arrows step 1, Page keys 10, Home and End go to the ends. */
export function hueAfterKey(hue: number, key: string): number | null {
  const h = normaliseHue(hue);
  switch (key) {
    case "ArrowRight": case "ArrowUp": return Math.min(HUE_MAX, h + 1);
    case "ArrowLeft": case "ArrowDown": return Math.max(HUE_MIN, h - 1);
    case "PageUp": return Math.min(HUE_MAX, h + HUE_PAGE_STEP);
    case "PageDown": return Math.max(HUE_MIN, h - HUE_PAGE_STEP);
    case "Home": return HUE_MIN;
    case "End": return HUE_MAX;
    default: return null;
  }
}
