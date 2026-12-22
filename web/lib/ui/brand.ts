/**
 * Anna's logo (design hand-off, Dec 21, 2026: /mnt/project-files/anna-design/handoff/logo).
 *
 * - The name logo is the stacked A followed by the rest of the name ("nna") in Manrope 800, drawn as
 *   one SVG (logo/name-lockup.svg, step 4) so the A's bottom bars sit on the letters' baseline.
 * - The block is the standalone mark (app icon, browser tab, loading).
 * - On scroll the stacked A turns into the block through the hand-off's four
 *   frames (morph-0 to morph-3), following the scroll and reversing on the way up.
 *
 * Logo colours are fixed in every look; only the top bar (and the "nna") turns
 * white where the top bar of the page is dark, as the hand-off's on-dark files do.
 * The geometry below is copied from the hand-off SVGs (rounded to 0.01).
 */

/** The product's name, written once. Dictionary copy uses the {anna} token for it. */
export const BRAND_NAME = "Anna";

/** Layer colours, bottom to top. The fifth (the top bar) is the logo ink. */
export const LOGO_COLOURS = ["#8E7BF0", "#3FB8C4", "#A9CC4A", "#F59C70"] as const;
export const LOGO_INK = "#17171A";
export const LOGO_INK_ON_DARK = "#FFFFFF";

/** Which top-bar colour the logo uses on a given top-bar background: the dark ink, or white where the ink would not stand out. */
export function logoInkFor(contrastWith: (fg: string, bg: string) => number, headerBg: string): string {
  return contrastWith(LOGO_INK, headerBg) >= contrastWith(LOGO_INK_ON_DARK, headerBg) ? LOGO_INK : LOGO_INK_ON_DARK;
}

/** A face of a layer: 0 the top, 1 the left side, 2 the right side (drawn at 82% opacity, as in the hand-off). */
export type Face = 0 | 1 | 2;
export interface LogoFrame {
  viewBox: string;
  /** The stacked A's bars: x, y, width, height, layer (radius 7.5). */
  rects: [number, number, number, number, number][];
  /** Side colours for the four fixed layers in this frame. */
  sides: string[];
  /** How much darker the top bar's sides are in this frame. */
  topShade: number;
  faces: [string, number, Face][];
}

export const LOGO_FRAMES: LogoFrame[] = [
  {
    viewBox: "0 0 110 125",
    rects: [[5, 100, 36, 15, 0], [69, 100, 36, 15, 0], [14, 80, 82, 15, 1], [23, 60, 64, 15, 2], [32, 40, 46, 15, 3], [41, 20, 28, 15, 4]],
    sides: [], topShade: 1, faces: [],
  },
  {
    viewBox: "0 11.4 120 117.6",
    rects: [],
    sides: ["#806FD9", "#39A6B1", "#99B943", "#DE8D65"], topShade: 0.9,
    faces: [
      ["M10 100 l20.31 3.75 v13.68 l-20.31 -3.75 Z", 0, 1],
      ["M30.31 103.75 l20.31 -3.75 v13.68 l-20.31 3.75 Z", 0, 2],
      ["M10 100 l20.31 -3.75 l20.31 3.75 l-20.31 3.75 Z", 0, 0],
      ["M69.38 100 l20.31 3.75 v13.68 l-20.31 -3.75 Z", 0, 1],
      ["M89.69 103.75 l20.31 -3.75 v13.68 l-20.31 3.75 Z", 0, 2],
      ["M69.38 100 l20.31 -3.75 l20.31 3.75 l-20.31 3.75 Z", 0, 0],
      ["M16.03 81.65 l43.97 8.13 v13.68 l-43.97 -8.13 Z", 1, 1],
      ["M60 89.78 l43.97 -8.13 v13.68 l-43.97 8.13 Z", 1, 2],
      ["M16.03 81.65 l43.97 -8.13 l43.97 8.13 l-43.97 8.13 Z", 1, 0],
      ["M22.06 63.3 l37.94 7.01 v13.68 l-37.94 -7.01 Z", 2, 1],
      ["M60 70.31 l37.94 -7.01 v13.68 l-37.94 7.01 Z", 2, 2],
      ["M22.06 63.3 l37.94 -7.01 l37.94 7.01 l-37.94 7.01 Z", 2, 0],
      ["M28.09 44.95 l31.91 5.9 v13.68 l-31.91 -5.9 Z", 3, 1],
      ["M60 50.85 l31.91 -5.9 v13.68 l-31.91 5.9 Z", 3, 2],
      ["M28.09 44.95 l31.91 -5.9 l31.91 5.9 l-31.91 5.9 Z", 3, 0],
      ["M34.12 26.6 l25.88 4.78 v13.68 l-25.88 -4.78 Z", 4, 1],
      ["M60 31.38 l25.88 -4.78 v13.68 l-25.88 4.78 Z", 4, 2],
      ["M34.12 26.6 l25.88 -4.78 l25.88 4.78 l-25.88 4.78 Z", 4, 0],
    ],
  },
  {
    viewBox: "0 8.7 120 128.1",
    rects: [],
    sides: ["#7364C3", "#33959F", "#89A63C", "#C77F5B"], topShade: 0.81,
    faces: [
      ["M10 100 l22.62 8.36 v12.36 l-22.62 -8.36 Z", 0, 1],
      ["M32.62 108.36 l22.62 -8.36 v12.36 l-22.62 8.36 Z", 0, 2],
      ["M10 100 l22.62 -8.36 l22.62 8.36 l-22.62 8.36 Z", 0, 0],
      ["M64.76 100 l22.62 8.36 v12.36 l-22.62 -8.36 Z", 0, 1],
      ["M87.38 108.36 l22.62 -8.36 v12.36 l-22.62 8.36 Z", 0, 2],
      ["M64.76 100 l22.62 -8.36 l22.62 8.36 l-22.62 8.36 Z", 0, 0],
      ["M13.06 83.3 l46.94 17.35 v12.36 l-46.94 -17.35 Z", 1, 1],
      ["M60 100.65 l46.94 -17.35 v12.36 l-46.94 17.35 Z", 1, 2],
      ["M13.06 83.3 l46.94 -17.35 l46.94 17.35 l-46.94 17.35 Z", 1, 0],
      ["M16.12 66.6 l43.88 16.22 v12.36 l-43.88 -16.22 Z", 2, 1],
      ["M60 82.82 l43.88 -16.22 v12.36 l-43.88 16.22 Z", 2, 2],
      ["M16.12 66.6 l43.88 -16.22 l43.88 16.22 l-43.88 16.22 Z", 2, 0],
      ["M19.18 49.9 l40.82 15.09 v12.36 l-40.82 -15.09 Z", 3, 1],
      ["M60 64.99 l40.82 -15.09 v12.36 l-40.82 15.09 Z", 3, 2],
      ["M19.18 49.9 l40.82 -15.09 l40.82 15.09 l-40.82 15.09 Z", 3, 0],
      ["M22.24 33.2 l37.76 13.96 v12.36 l-37.76 -13.96 Z", 4, 1],
      ["M60 47.16 l37.76 -13.96 v12.36 l-37.76 13.96 Z", 4, 2],
      ["M22.24 33.2 l37.76 -13.96 l37.76 13.96 l-37.76 13.96 Z", 4, 0],
    ],
  },
  {
    viewBox: "0 18 120 135",
    rects: [],
    sides: ["#6658AC", "#2D848D", "#799235", "#B07050"], topShade: 0.72,
    faces: [
      ["M10 110 l50 28 v11 l-50 -28 Z", 0, 1],
      ["M60 138 l50 -28 v11 l-50 28 Z", 0, 2],
      ["M10 110 l50 -28 l50 28 l-50 28 Z", 0, 0],
      ["M10 95 l50 28 v11 l-50 -28 Z", 1, 1],
      ["M60 123 l50 -28 v11 l-50 28 Z", 1, 2],
      ["M10 95 l50 -28 l50 28 l-50 28 Z", 1, 0],
      ["M10 80 l50 28 v11 l-50 -28 Z", 2, 1],
      ["M60 108 l50 -28 v11 l-50 28 Z", 2, 2],
      ["M10 80 l50 -28 l50 28 l-50 28 Z", 2, 0],
      ["M10 65 l50 28 v11 l-50 -28 Z", 3, 1],
      ["M60 93 l50 -28 v11 l-50 28 Z", 3, 2],
      ["M10 65 l50 -28 l50 28 l-50 28 Z", 3, 0],
      ["M10 50 l50 28 v11 l-50 -28 Z", 4, 1],
      ["M60 78 l50 -28 v11 l-50 28 Z", 4, 2],
      ["M10 50 l50 -28 l50 28 l-50 28 Z", 4, 0],
    ],
  },
];

/**
 * The name logo as one drawing (design hand-off step 4, logo/name-lockup.svg). The stacked A's box is
 * frame 0's own viewBox placed at the origin, so its bars keep the hand-off's coordinates; the bottom
 * bars end at y = 115 (100 + 15), the same y as the baseline of "nna". Dimitri, Dec 21, 2026: "the bottom
 * of the logo should be aligned to the bottom of the letters when it spells out Anna".
 */
export const LOCKUP = {
  viewBox: "0 18 318 97",
  /** Where the A's morph frames sit: x, y, width, height (frame 0's viewBox, 0 0 110 125). */
  aBox: [0, 0, 110, 125] as [number, number, number, number],
  baseline: 115,
  textX: 118,
  textSize: 105,
  textTracking: -4,
} as const;

/** The block alone: the last frame. */
export const BLOCK_FRAME = LOGO_FRAMES[LOGO_FRAMES.length - 1];

/** Pixels of scroll over which the stacked A becomes the block. */
export const MORPH_DISTANCE = 120;

/** How far the morph has gone (0 the stacked A, 1 the block) after scrolling `y` pixels. */
export function morphProgress(y: number, distance = MORPH_DISTANCE): number {
  if (!Number.isFinite(y) || y <= 0) return 0;
  return Math.min(1, y / distance);
}

/**
 * Opacity of each frame at a given progress: two neighbouring frames cross,
 * so the shape always reads as one logo. The weights always add up to 1.
 */
export function frameWeights(progress: number, frames = LOGO_FRAMES.length): number[] {
  const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0)) * (frames - 1);
  return Array.from({ length: frames }, (_, k) => Math.max(0, 1 - Math.abs(p - k)));
}

/** The rest of the name fades out over the first step, so the block stands alone (the standalone mark). */
export function restOpacity(progress: number, frames = LOGO_FRAMES.length): number {
  const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0)) * (frames - 1);
  return Math.max(0, 1 - p);
}

/** A colour scaled toward black, as the hand-off shades a layer's sides (rounded down, as its files are). */
export function shade(hex: string, factor: number): string {
  const h = hex.replace("#", "");
  return `#${[0, 2, 4].map((i) => Math.floor(parseInt(h.slice(i, i + 2), 16) * factor).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

/** Fill for one face: fixed colours for the four lower layers, the top bar follows `top` (a colour or a CSS variable). */
export function faceFill(frame: LogoFrame, layer: number, face: Face, top: string): string {
  if (layer < 4) return face === 0 ? LOGO_COLOURS[layer] : frame.sides[layer];
  if (face === 0) return top;
  const pct = Math.round(frame.topShade * 100);
  return top.startsWith("#") ? shade(top, frame.topShade) : `color-mix(in srgb, ${top} ${pct}%, #000)`;
}
