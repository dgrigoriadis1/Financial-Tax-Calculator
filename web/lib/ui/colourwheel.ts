/**
 * Colour wheel (Dimitri's Dec 19 direction: "pick one colour, Anna builds the
 * whole look"). From one hue and light or dark, this builds every colour a
 * look needs, then moves each text and edge colour lighter or darker until it
 * passes WCAG AA against what it sits on. The rule follows the design team's
 * board "Pick a colour, get a whole look" (docs/design/colourwheel-samples.json):
 * HSL, a tinted background, white cards in light, and an accent darkened (or,
 * in dark, lightened) until its label passes.
 */
import { logoInkFor } from "./brand";
import { contrast, lookPairs, nameOnLayers, type LookTokens } from "./looks";

export const CUSTOM_LOOK = "custom";
export const CUSTOM_STORAGE_KEY = "anna-look-custom";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function hsl(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = clamp(s, 0, 100) / 100;
  const ll = clamp(l, 0, 100) / 100;
  const k = (n: number) => (n + hh / 30) % 12;
  const a = ss * Math.min(ll, 1 - ll);
  const f = (n: number) => ll - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const hex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${hex(f(0))}${hex(f(8))}${hex(f(4))}`.toUpperCase();
}

/** Moves a colour's lightness away from the background until the pair reaches `min`. */
function fit(h: number, s: number, l: number, against: string[], min: number, darker: boolean): string {
  let light = l;
  for (let i = 0; i < 101; i++) {
    const c = hsl(h, s, light);
    if (against.every((b) => contrast(c, b) >= min)) return c;
    light += darker ? -1 : 1;
    if (light < 0 || light > 100) break;
  }
  return darker ? "#000000" : "#FFFFFF";
}

/** The five stack layers: hues from 40 degrees below to 40 above the picked one (design board "Pick a colour, get a whole look"). */
const LAYER_STEPS = [-40, -20, 0, 20, 40];

export function generateLook(hue: number, dark: boolean): LookTokens {
  const h = ((Math.round(hue) % 360) + 360) % 360;
  const layers = LAYER_STEPS.map((d) => (dark ? hsl(h + d, 40, 24) : hsl(h + d, 55, 85)));
  const layerEdges = LAYER_STEPS.map((d) => (dark ? hsl(h + d, 55, 48) : hsl(h + d, 45, 68)));
  if (!dark) {
    const base = hsl(h, 30, 94);
    const card = "#FFFFFF";
    const accent = fit(h, 55, 40, [base, card], 4.5, true);
    const accentSoft = fit(h, 45, 32, [base], 4.5, true);
    const headerBg = card;
    return {
      dark: false, base, card,
      ink: fit(h, 35, 12, [base, card, hsl(h, 25, 86), ...layers], 4.5, true),
      muted: fit(h, 15, 32, [base, card], 4.5, true),
      accent, accentSoft,
      line: hsl(h, 25, 86),
      fieldBg: card,
      fieldBorder: fit(h, 10, 52, [card], 3, true),
      headerBg, headerInk: fit(h, 35, 12, [headerBg], 4.5, true),
      logo: fit(10, 55, 50, [headerBg], 3, true),
      headerHover: fit(h, 55, 40, [headerBg], 4.5, true),
      warn: fit(10, 55, 40, [base, card], 4.5, true),
      gold: fit(42, 60, 32, [base, card], 4.5, true),
      noticeBg: hsl(42, 70, 95), noticeLine: hsl(42, 45, 80),
      layers, layerEdges,
    };
  }
  const base = hsl(h, 30, 7);
  const card = hsl(h, 25, 13);
  const accent = fit(h, 80, 65, [base, card], 4.5, false);
  return {
    dark: true, base, card,
    ink: fit(h, 40, 96, [base, card, hsl(h, 20, 24), ...layers], 4.5, false),
    muted: fit(h, 25, 80, [base, card], 4.5, false),
    accent, accentSoft: fit(h, 70, 75, [base], 4.5, false),
    line: hsl(h, 20, 24),
    fieldBg: hsl(h, 30, 9),
    fieldBorder: fit(h, 15, 55, [hsl(h, 30, 9), card], 3, false),
    headerBg: card, headerInk: fit(h, 40, 96, [card], 4.5, false),
    logo: fit(10, 100, 72, [card], 3, false),
    headerHover: fit(h, 80, 70, [card], 4.5, false),
    warn: fit(10, 100, 77, [base, card], 4.5, false),
    gold: fit(42, 100, 72, [base, card], 4.5, false),
    noticeBg: hsl(42, 30, 14), noticeLine: hsl(42, 30, 30),
    layers, layerEdges,
  };
}

/** The CSS variables for a generated look, set on <html> as an inline style. */
export function lookVars(l: LookTokens): string {
  const v: Record<string, string> = {
    "--page": l.base, "--page-bg": l.base, "--card": l.card, "--ink": l.ink, "--muted": l.muted, "--accent": l.accent,
    "--accent-soft": l.accentSoft, "--focus": l.accent, "--line": l.line, "--field-bg": l.fieldBg, "--field-border": l.fieldBorder,
    "--header-bg": l.headerBg, "--header-ink": l.headerInk, "--anna-red": l.logo, "--header-hover": l.headerHover, "--anna-red-text": l.warn,
    "--owed": l.warn, "--label-ink": l.gold, "--notice-bg": l.noticeBg, "--notice-line": l.noticeLine, "--logo-top": logoInkFor(contrast, l.headerBg), "--name-on-layer": nameOnLayers(l),
    "color-scheme": l.dark ? "dark" : "light",
  };
  l.layers.forEach((c, i) => { v[`--layer-${i + 1}`] = c; });
  l.layerEdges.forEach((c, i) => { v[`--layer-${i + 1}-edge`] = c; });
  return Object.entries(v).map(([k, x]) => `${k}:${x}`).join(";");
}

/** Only colours and the two colour schemes: anything else in stored text is refused. Names may hold digits (--layer-1). */
export const SAFE_VARS = /^(?:(?:--[a-z][a-z0-9-]*:#[0-9A-Fa-f]{6}|color-scheme:(?:light|dark));?)+$/;

/**
 * Colour-wheel looks saved before the colour roles were renamed (Dec 21, 2026) still use the old names. These
 * map each old name to its role so a saved look keeps loading; the script that runs before paint applies them.
 */
export const OLD_VAR_NAMES: Record<string, string> = {
  cream: "page", forest: "accent", "forest-soft": "accent-soft", gold: "header-hover", "gold-text": "label-ink",
};
export const OLD_VAR_RE = /(^|;)--(cream|forest-soft|forest|gold-text|gold):/g;
export const renameOldVars = (vars: string): string => vars.replace(OLD_VAR_RE, (_, pre: string, name: string) => `${pre}--${OLD_VAR_NAMES[name]}:`);

export const failingPairs = (l: LookTokens) => lookPairs(l).filter(([, f, b, min]) => contrast(f, b) < min).map(([n]) => n);
