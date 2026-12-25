/**
 * Anna's looks (Dimitri's Dec 19 design direction, docs/design/direction-2026-12-19.md):
 * the Stack Glass look is the default and light; dark looks are a switch people
 * turn on. Colours come from docs/design/look-tokens.json; the roles the design
 * file doesn't name (header, field, notice, warning text) were added here and
 * every text pair is checked against WCAG AA in tests/looks.test.ts.
 *
 * The page sets data-look on <html>; globals.css maps each look to the same
 * CSS variables, so every page and tool picks it up without its own styles.
 */
import { logoInkFor } from "./brand";

/** One Anna, five looks (design step 22): Glass, Ice, Liquid, Night and Ember. */
export const MAIN_LOOK_IDS = ["glass", "ice", "liquid", "night", "ember"] as const;
/**
 * Optional extras (design direction, Dec 19): the fun themes, and Classic, kept with its notices in grey
 * (Design's answers, Dec 25).
 */
export const FUN_LOOK_IDS = ["classic", "transit", "matchday", "arcade", "skyline", "hockey", "library", "spree", "cabane", "garden"] as const;
export const LOOK_IDS = [...MAIN_LOOK_IDS, ...FUN_LOOK_IDS] as const;
export type LookId = (typeof LOOK_IDS)[number];
export const DEFAULT_LOOK: LookId = "glass";
/**
 * The first screen (the home page) shows Stack Liquid until the person picks a
 * look; a picked look is always kept (design direction, Dec 19, and hand-off, Dec 21).
 */
export const FIRST_SCREEN_LOOK: LookId = "liquid";
export const FIRST_SCREEN_PATH = "/";
export const LOOK_STORAGE_KEY = "anna-look";
/** "1" when the look follows the device's light or dark setting. */
export const DEVICE_STORAGE_KEY = "anna-look-device";

/** Each look's partner in the other mode, used when the look follows the device. */
export const LOOK_PARTNER: Record<LookId, LookId> = {
  glass: "night", night: "glass", ice: "liquid", liquid: "ice",
  // Five looks, three of them dark: Ember follows a light device to Glass, which pairs back with Night.
  ember: "glass",
  // A fun theme or extra is one look, so it stays as it is.
  classic: "classic", transit: "transit", matchday: "matchday", arcade: "arcade", skyline: "skyline",
  hockey: "hockey", library: "library", spree: "spree", cabane: "cabane", garden: "garden",
};

/** The shape style, separate from colour (design direction, Dec 19): soft layers by default, or Stack Bold's outlines and hard shadows. */
export const STYLE_IDS = ["soft", "bold", "tactile"] as const;
export type StyleId = (typeof STYLE_IDS)[number];
export const DEFAULT_STYLE: StyleId = "soft";
export const STYLE_STORAGE_KEY = "anna-style";
/** Compact view (design step 17, Dec 23): smaller rows and text; "1" when on. Comfortable is the default. */
export const DENSITY_STORAGE_KEY = "anna-density";
export const isStyleId = (v: unknown): v is StyleId => typeof v === "string" && (STYLE_IDS as readonly string[]).includes(v);

export const isLookId = (v: unknown): v is LookId => typeof v === "string" && (LOOK_IDS as readonly string[]).includes(v);

export interface LookTokens {
  dark: boolean;
  /** Page background colour (solid, under any gradient) and the text colour on buttons. */
  base: string;
  /** Optional gradient laid over the page. */
  pageBg?: string;
  /** The colour fade's top wash, which breathes slowly over the page (body::before). */
  pageWash?: string;
  card: string;
  ink: string;
  muted: string;
  /** Headings, links, buttons. */
  accent: string;
  accentSoft: string;
  line: string;
  fieldBg: string;
  fieldBorder: string;
  headerBg: string;
  headerInk: string;
  /** The red "Anna" in the logo, on the header. */
  logo: string;
  /** Nav hover on the header. */
  headerHover: string;
  /** Owed amounts and errors. */
  warn: string;
  /** Small gold labels. */
  gold: string;
  noticeBg: string;
  noticeLine: string;
  /**
   * The five stack layer colours, bottom to top, as they look on the page (the
   * design's see-through colours laid over the page colour). Every layer in a
   * stack is a different colour, never two whites (design hand-off, Dec 21).
   */
  layers: string[];
  /** The edge under each layer, bottom to top. */
  layerEdges: string[];
  /** Text on buttons. Defaults to the page colour. */
  onAccent?: string;
  /** Amounts and other numbers. Defaults to the text colour: red is kept for money owed (design check of PR 158, Dec 21, 2026). */
  num?: string;
  /** Good news (money in, on track). Defaults to the accent. */
  good?: string;
  /** Card fill as drawn, which may be see-through; `card` is the solid colour text is checked against. */
  surface?: string;
  cardBorder?: string;
  cardShadow?: string;
  /** The top bar's shadow. */
  barShadow?: string;
  /** Dialogs and sheets. Defaults to the card colour. */
  sheet?: string;
  /** The top bar's see-through fill under its blur; `headerBg` is the solid colour its text is checked against. */
  headerGlass?: string;
  /** Corner radius of cards, in pixels. */
  radius?: number;
}

// WCAG 2 contrast.
const channel = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) => {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// Colour helpers for the tokens below and the contrast checks.
const parse = (c: string): [number, number, number, number] => {
  const m = c.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
  const h = c.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error(`not a colour: ${c}`);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
};
const toHex = (rgb: number[]) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

/** A colour (hex or rgba) laid over a solid background, as the eye sees it. */
export function over(colour: string, bg: string): string {
  const [r, g, b, a] = parse(colour);
  const [R, G, B] = parse(bg);
  return toHex([r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a)]);
}

/** `a` mixed with `b`: `share` of a (0 to 1), like CSS color-mix in sRGB. */
export function mix(a: string, b: string, share: number): string {
  const x = parse(a);
  const y = parse(b);
  return toHex([0, 1, 2].map((i) => x[i] * share + y[i] * (1 - share)));
}

/**
 * Stack layers from five solid colours: see-through over the page (stronger on
 * light looks), with a darker edge. Where the text wouldn't reach 4.5:1 on a
 * layer, that layer is made a little more see-through until it does.
 */
function stackLayers(colours: string[], base: string, dark: boolean, ink: string) {
  const start = dark ? 0.34 : 0.55;
  const ok = (c: string) => contrast(ink, c) >= 4.5;
  return {
    layers: colours.map((c) => {
      for (let a = start; a > 0; a -= 0.01) if (ok(mix(c, base, a))) return mix(c, base, a);
      return base;
    }),
    layerEdges: colours.map((c) => (dark ? mix(c, base, 0.7) : mix(mix(c, "#000000", 0.8), base, 0.6))),
  };
}

/** The design team's see-through layers (tokens.json) laid over the page. */
const handoffLayers = (fills: string[], edges: string[], base: string) => ({
  layers: fills.map((c) => over(c, base)),
  layerEdges: edges.map((c) => over(c, base)),
});

/**
 * Each look's own background (Dimitri, Dec 22: the backgrounds in the app follow the design). The main looks
 * and Garden get a soft wash of their own two stack colours, from the top and from the bottom; the line patterns are
 * gone (Dimitri, Dec 23: "I really don't like the scribbly lines ... some sort of fade in, fade out that is
 * connected to the colours of the design base"). The fun looks keep their faded paintings, made with ElevenLabs on the design thread and faded in fade.py
 * (docs/CREDITS.md). Files live in public/looks/ so the look CSS stays small. Stack Liquid keeps its soft
 * coloured light (Dimitri, Dec 22: "Keep it"), the one exception to slop sign 11.
 */
export const BG = {
  // Design step 15, colour fade (backgrounds.json, Dec 23): the look's second stack colour fading up from the bottom
  // (clear by 38%). The first fades down from the top in WASH, which breathes slowly.
  glass: "linear-gradient(0deg, rgba(110,215,225,0.192) 0%, transparent 38%), #ECEBF0",
  ice: "linear-gradient(0deg, rgba(180,150,255,0.192) 0%, transparent 38%), #EEF2F8",
  liquid: "linear-gradient(0deg, rgba(60,140,255,0.24) 0%, transparent 38%)",
  night: "linear-gradient(0deg, rgba(80,210,220,0.24) 0%, transparent 38%), #101014",
  ember: "linear-gradient(0deg, rgba(220,45,80,0.24) 0%, transparent 38%)",
  transit: "url('/looks/paint-transit.webp') center top / max(100%, 1000px) auto no-repeat",
  matchday: "url('/looks/paint-matchday.webp') center top / max(100%, 1000px) auto no-repeat",
  arcade: "url('/looks/paint-arcade.webp') center top / max(100%, 1000px) auto no-repeat",
  skyline: "url('/looks/paint-skyline.webp') center bottom / max(100%, 1000px) auto no-repeat",
  hockey: "url('/looks/paint-hockey.webp') center top / max(100%, 1000px) auto no-repeat",
  library: "url('/looks/paint-library.webp') center top / max(100%, 1000px) auto no-repeat",
  spree: "url('/looks/paint-spree.webp') center top / max(100%, 1000px) auto no-repeat",
  cabane: "url('/looks/paint-cabane.webp') center top / max(100%, 1000px) auto no-repeat",
  garden: "linear-gradient(0deg, rgba(110,150,80,0.192) 0%, transparent 38%), #EEF2E6",
} as const;

/**
 * The top half of each colour fade (design step 15, backgrounds.json): the look's first stack colour fading down
 * from the top, clear by 42%. It sits in body::before and breathes from full to 70% and back over 12 seconds;
 * still with Reduce motion (globals.css).
 */
export const WASH = {
  glass: "linear-gradient(180deg, rgba(170,150,255,0.24) 0%, transparent 42%)",
  ice: "linear-gradient(180deg, rgba(120,170,255,0.24) 0%, transparent 42%)",
  liquid: "linear-gradient(180deg, rgba(255,95,160,0.3) 0%, transparent 42%)",
  night: "linear-gradient(180deg, rgba(150,130,255,0.3) 0%, transparent 42%)",
  ember: "linear-gradient(180deg, rgba(255,140,40,0.3) 0%, transparent 42%)",
  garden: "linear-gradient(180deg, rgba(95,70,50,0.24) 0%, transparent 42%)",
} as const;

/** A fun look built on Stack Glass's parts (glass cards, white top bar), with the design pack's colours (themes6.py). */
function funLook(d: { base: string; bg: string; wash?: string; ink: string; muted: string; line: string; accent: string; surface: string; colours: string[] }): LookTokens {
  return {
    dark: false, base: d.base, pageBg: d.bg, pageWash: d.wash, card: "#FFFFFF", ink: d.ink, muted: d.muted, accent: d.accent, accentSoft: d.ink, line: d.line,
    fieldBg: "#FFFFFF", fieldBorder: "#767676", headerBg: "#FFFFFF", headerInk: d.ink, logo: "#B5513C", headerHover: d.accent,
    warn: "#9C4330", gold: "#76591A", noticeBg: "#EFEEF4", noticeLine: "#D2D2D9", onAccent: "#FFFFFF", good: "#2E6B3C",
    surface: d.surface, cardBorder: "1px solid rgba(255,255,255,0.9)", cardShadow: "0 10px 30px rgba(40,30,80,0.10)",
    barShadow: "inset 0 1px 0 rgba(255,255,255,0.9), 0 12px 34px rgba(40,30,80,0.08)", sheet: "#FFFFFF", headerGlass: "rgba(255,255,255,0.88)", radius: 18,
    // The design's layer colours, made see-through over the page just enough for the text to read (as every look's stack).
    ...stackLayers(d.colours, d.base, false, d.ink),
  };
}

export const LOOKS: Record<LookId, LookTokens> = {
  classic: {
    dark: false, base: "#F4F4F6", card: "#FFFFFF", ink: "#1f2420", muted: "#5d6660", accent: "#1b3a2d", accentSoft: "#2c5442",
    line: "#E3E3E8", fieldBg: "#ffffff", fieldBorder: "#858a83", headerBg: "#1b3a2d", headerInk: "#F4F4F6", logo: "#c4634f",
    headerHover: "#c9a24d", warn: "#a84f3c", gold: "#866722", noticeBg: "#EEF0F3", noticeLine: "#D7DBE0",
    ...stackLayers(["#1B3A2D", "#C9A24D", "#C4634F", "#8FA89A", "#FFFFFF"], "#F4F4F6", false, "#1f2420"),
  },
  // Stack Glass, the in-app look: the design team's hand-off tokens (tokens.css, Dec 21, 2026).
  glass: {
    dark: false, base: "#ECEBF0", pageBg: BG.glass, pageWash: WASH.glass, card: "#FFFFFF", ink: "#141414", muted: "#4A4A47",
    accent: "#141414", accentSoft: "#38363F", line: "#D2D2D9", fieldBg: "#FFFFFF", fieldBorder: "#7C7A86", headerBg: "#FFFFFF", headerInk: "#141414",
    logo: "#B5513C", headerHover: "#5B4BB5", warn: "#9C4330", gold: "#76591A", noticeBg: "#EFEEF4", noticeLine: "#D2D2D9",
    onAccent: "#FFFFFF", good: "#2E6B3C",
    surface: "rgba(255,255,255,0.62)", cardBorder: "1px solid rgba(255,255,255,0.9)", cardShadow: "0 10px 30px rgba(40,30,80,0.10)",
    barShadow: "inset 0 1px 0 rgba(255,255,255,0.9), 0 12px 34px rgba(40,30,80,0.08)", sheet: "#F6F5F9", headerGlass: "rgba(255,255,255,0.88)", radius: 18,
    ...handoffLayers(
      ["rgba(170,150,255,0.55)", "rgba(110,215,225,0.55)", "rgba(200,235,110,0.55)", "rgba(255,180,140,0.60)", "rgba(255,255,255,0.75)"],
      ["rgba(140,120,240,0.45)", "rgba(80,190,200,0.45)", "rgba(170,205,80,0.45)", "rgba(240,150,110,0.45)", "rgba(200,200,210,0.55)"],
      "#ECEBF0",
    ),
  },
  ice: {
    dark: false, base: "#EEF2F8", pageBg: BG.ice, pageWash: WASH.ice,
    card: "#FFFFFF", ink: "#0B2545", muted: "#3D5675", accent: "#1F5FD1", accentSoft: "#184CA8", line: "#D2DEEE", fieldBg: "#FFFFFF", fieldBorder: "#6D84A3",
    headerBg: "#FFFFFF", headerInk: "#0B2545", logo: "#B5513C", headerHover: "#1F5FD1", warn: "#9C4330", gold: "#6E5518", noticeBg: "#E6EEF9", noticeLine: "#C9D7EC",
    headerGlass: "rgba(255,255,255,0.88)",
    ...stackLayers(["#BFD7FF", "#A6E3F5", "#D2E9FF", "#9CC3FF", "#FFFFFF"], "#EEF2F8", false, "#0B2545"),
  },
  liquid: {
    dark: true, base: "#1A1033",
    pageWash: WASH.liquid,
    pageBg: `${BG.liquid}, ` + "radial-gradient(420px 380px at 15% 0%, rgba(255,95,160,0.35), transparent 65%), radial-gradient(420px 380px at 95% 30%, rgba(60,140,255,0.35), transparent 65%), linear-gradient(160deg, #1A1033 0%, #0B1630 100%)",
    card: "#2A2148", ink: "#FFFFFF", muted: "#E2DEF0", accent: "#FFFFFF", accentSoft: "#E2DEF0", line: "#463B6E", fieldBg: "#1F173D", fieldBorder: "#9C93C4",
    headerBg: "#2A2148", headerInk: "#FFFFFF", logo: "#FF8F7A", headerHover: "#FFBE3C", warn: "#FF9C8A", gold: "#FFD27A", noticeBg: "#3A2A3A", noticeLine: "#6A5070",
    // The first screen (design hand-off, Dec 21, 2026: first_screen_StackLiquid). The page keeps the softer glows above:
    // the hand-off's stronger glows take secondary text under 4.5:1 near the bottom of the page.
    surface: "rgba(255,255,255,0.13)", cardBorder: "1px solid rgba(255,255,255,0.40)",
    cardShadow: "inset 0 1px 0 rgba(255,255,255,0.55), 0 14px 34px rgba(0,0,0,0.30)",
    barShadow: "inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -1px 0 rgba(255,255,255,0.10), 0 24px 60px rgba(0,0,0,0.30)",
    sheet: "#1D1838", headerGlass: "rgba(26,18,56,0.80)", radius: 30,
    ...handoffLayers(
      ["rgba(160,120,255,0.34)", "rgba(60,140,255,0.36)", "rgba(255,190,60,0.34)", "rgba(255,95,160,0.36)", "rgba(255,255,255,0.30)"],
      ["rgba(160,120,255,0.70)", "rgba(60,140,255,0.70)", "rgba(255,190,60,0.65)", "rgba(255,95,160,0.70)", "rgba(255,255,255,0.55)"],
      "#1A1033",
    ),
  },
  night: {
    dark: true, base: "#101014", pageBg: BG.night, pageWash: WASH.night,
    card: "#1C1C24", ink: "#F4F3F7", muted: "#B9B7C4", accent: "#F4F3F7", accentSoft: "#D8D6E0", line: "#34343F", fieldBg: "#14141A", fieldBorder: "#8A889A",
    headerBg: "#1C1C24", headerInk: "#F4F3F7", logo: "#FF8F7A", headerHover: "#C9BCFF", warn: "#FF9C8A", gold: "#E8C46A", noticeBg: "#2A2418", noticeLine: "#5A4A28",
    headerGlass: "rgba(22,22,28,0.86)",
    ...stackLayers(["#7A68E0", "#3FB7C2", "#A7CF4C", "#F08A5D", "#D8D6E0"], "#101014", true, "#F4F3F7"),
  },
  ember: {
    dark: true, base: "#1C0F0A",
    // Glass Ember (Dimitri, Dec 19; Design's answers, Dec 25): orange from the top, red from the bottom, on #110907.
    pageBg: `${BG.ember}, linear-gradient(160deg, #1C0F0A 0%, #110907 100%)`,
    pageWash: WASH.ember,
    card: "#2C1A12", ink: "#FFF4EC", muted: "#E6CDBE", accent: "#FFB25A", accentSoft: "#FFC47F", line: "#4A2E20", fieldBg: "#22130D", fieldBorder: "#A07A62",
    headerBg: "#2C1A12", headerInk: "#FFF4EC", logo: "#FF8F7A", headerHover: "#FFB25A", warn: "#FF9C8A", gold: "#FFD27A", noticeBg: "#3A2416", noticeLine: "#6A4428",
    headerGlass: "rgba(34,18,12,0.86)",
    ...stackLayers(["#B5482A", "#E0703A", "#FFB25A", "#FFD7A3", "#FFF4EC"], "#1C0F0A", true, "#FFF4EC"),
  },
  // Fun themes. Original colours, no logos or club, transit or game marks.
  transit: {
    dark: false, base: "#F4F5F7",
    pageBg: "linear-gradient(90deg, #00A650 0 25%, #F58220 25% 50%, #FFD100 50% 75%, #0072BC 75%) top / 100% 6px no-repeat, " + `${BG.transit}, #F4F5F7`,
    card: "#FFFFFF", ink: "#1A1A1A", muted: "#4D4D4D", accent: "#00663A", accentSoft: "#00522E", line: "#E1E2E7", fieldBg: "#FFFFFF", fieldBorder: "#767676",
    headerBg: "#1A1A1A", headerInk: "#FFFFFF", logo: "#FF8F7A", headerHover: "#FFB347", warn: "#A33A2A", gold: "#6E5200", noticeBg: "#EEF0F3", noticeLine: "#D7DAE0",
    ...stackLayers(["#00A650", "#F58220", "#FFD100", "#0072BC", "#FFFFFF"], "#F4F4F2", false, "#1A1A1A"),
  },
  // Design step 15: Matchday is the dark pitch at dusk, the painting over the mown stripes (backgrounds.json).
  matchday: {
    dark: true, base: "#0E2F22",
    // Its painting only: no stripes (Dimitri, Dec 22; Design's answers, Dec 25).
    pageBg: `${BG.matchday}, #0E2F22`,
    card: "#0F3324", ink: "#F4F1E6", muted: "#C4CDB8", accent: "#FFC233", accentSoft: "#FFD266", line: "#2E6049", fieldBg: "#0C2A1E", fieldBorder: "#8FA89A",
    headerBg: "#08140F", headerInk: "#F4F1E6", logo: "#FF8F7A", headerHover: "#FFC233", warn: "#FF9C8A", gold: "#FFD27A", noticeBg: "#1E3A2A", noticeLine: "#4A7A5E",
    onAccent: "#1A1300", good: "#9BE08A", sheet: "#154230",
    ...stackLayers(["#FFC233", "#F4F1E6", "#5FA37A", "#9CC9E8", "#FF8F7A"], "#0E2F22", true, "#F4F1E6"),
  },
  arcade: {
    dark: true, base: "#130F2A",
    pageBg: `${BG.arcade}, #130F2A`,
    card: "#1C1740", ink: "#F4F1FF", muted: "#C9C2F0", accent: "#3AF2FF", accentSoft: "#8AF7FF", line: "#3E3590", fieldBg: "#120F28", fieldBorder: "#8C86C0",
    headerBg: "#1C1740", headerInk: "#F4F1FF", logo: "#FF7AD9", headerHover: "#FFE45E", warn: "#FF9C8A", gold: "#FFE45E", noticeBg: "#2A2363", noticeLine: "#544A9A",
    onAccent: "#0A0820", sheet: "#2A2363",
    ...stackLayers(["#3AF2FF", "#FF4FD8", "#FFE45E", "#7CFF6B", "#F4F1FF"], "#130F2A", true, "#F4F1FF"),
  },
  // Design step 15: Downtown Skyscraper is a light winter sky, the painting rising from the bottom (backgrounds.json).
  skyline: funLook({ base: "#F4F5F7", bg: `${BG.skyline}, linear-gradient(180deg, #CFE3FA 0%, #E8F1FC 45%, #F4F5F7 100%)`, ink: "#0F2236", muted: "#3B4D61", line: "#C9D5E3", accent: "#0F2236", surface: "rgba(255,255,255,0.70)",
    colours: ["#3C5A82", "#5073A0", "#6E96C3", "#96BEE1", "#FFCE6E"] }),
  // Five fun looks from the design pack (themes6.py, Dimitri's ideas, Dec 20), in Manrope like every look:
  // Stack Glass's glass cards, the design's colours and layers, and their faded backgrounds.
  hockey: funLook({ base: "#F4F8FB", bg: `${BG.hockey}, linear-gradient(180deg, #F4F8FB 0%, #E9F0F6 100%)`, ink: "#0E1C2E", muted: "#3E4C5E", line: "#D3DEE8", accent: "#C8102E", surface: "rgba(255,255,255,0.78)",
    colours: ["#0E1C2E", "#184080", "#C8102E", "#96BEE1", "#FFFFFF"] }),
  library: funLook({ base: "#F1F1F4", bg: `${BG.library}, #F1F1F4`, ink: "#2A1F17", muted: "#5B4B3E", line: "#DCDCE2", accent: "#2F4A3A", surface: "rgba(255,255,255,0.82)",
    colours: ["#7A2E2A", "#2F4A3A", "#24345C", "#C4963C", "#E6C878"] }),
  spree: funLook({ base: "#FBF0EE", bg: `${BG.spree}, #FBF0EE`, ink: "#231A1E", muted: "#5A4A50", line: "#EBD9D9", accent: "#231A1E", surface: "rgba(255,255,255,0.80)",
    colours: ["#231A1E", "#F096AA", "#96D2BE", "#BEAAEB", "#FAE18C"] }),
  cabane: funLook({ base: "#F4F4F6", bg: `${BG.cabane}, #F4F4F6`, ink: "#2B1A10", muted: "#5E4636", line: "#DCDCE2", accent: "#A4441C", surface: "rgba(255,255,255,0.84)",
    colours: ["#965F32", "#BE8246", "#D7A55F", "#EBC37D", "#C86E1E"] }),
  garden: funLook({ base: "#EEF2E6", bg: BG.garden, wash: WASH.garden, ink: "#1E2A1C", muted: "#4A5746", line: "#D6DFCB", accent: "#2F5A27", surface: "rgba(255,255,250,0.80)",
    colours: ["#5F4632", "#826446", "#6E9650", "#96C364", "#F0C85A"] }),
};

/**
 * The red name (the word Anna) where it sits on a stack layer: the look's red,
 * darkened on light looks or lightened on dark ones just enough to reach 4.5:1
 * on every layer, the lighter second round included.
 */
export function nameOnLayers(l: LookTokens): string {
  const under = [...l.layers, ...l.layers.map((c) => mix(c, l.card, 0.65))];
  const toward = l.dark ? "#FFFFFF" : "#000000";
  for (let step = 0; step <= 50; step++) {
    const c = mix(l.warn, toward, 1 - step / 50);
    if (under.every((b) => contrast(c, b) >= 4.5)) return c;
  }
  return l.ink;
}

/** The see-through and shape tokens, with their fallbacks for looks that don't set them. */
export function lookExtraVars(l: LookTokens): Record<string, string> {
  const v: Record<string, string> = {
    "--surface": l.surface ?? l.card,
    "--card-border": l.cardBorder ?? `1px solid ${l.line}`,
    "--card-shadow": l.cardShadow ?? "none",
    "--bar-shadow": l.barShadow ?? "none",
    "--sheet": l.sheet ?? l.card,
    "--header-glass": l.headerGlass ?? l.headerBg,
    "--radius": `${l.radius ?? 14}px`,
    "--num": l.num ?? l.ink,
    "--good": l.good ?? l.accent,
    "--on-accent": l.onAccent ?? l.base,
    "--logo-top": logoInkFor(contrast, l.headerBg),
    "--name-on-layer": nameOnLayers(l),
  };
  l.layers.forEach((c, i) => { v[`--layer-${i + 1}`] = c; });
  l.layerEdges.forEach((c, i) => { v[`--layer-${i + 1}-edge`] = c; });
  return v;
}

/** CSS for every look, as the colour role variables (page, card, ink, accent, owed...) under [data-look]. */
export function looksCss(): string {
  return LOOK_IDS.map((id) => {
    const l = LOOKS[id];
    const extra = Object.entries(lookExtraVars(l)).map(([k, x]) => `${k}:${x}`).join(";");
    return `[data-look="${id}"]{color-scheme:${l.dark ? "dark" : "light"};--page:${l.base};--page-bg:${l.pageBg ?? l.base};--page-wash:${l.pageWash ?? "none"};--card:${l.card};--ink:${l.ink};--muted:${l.muted};--accent:${l.accent};--accent-soft:${l.accentSoft};--focus:${l.accent};--line:${l.line};--field-bg:${l.fieldBg};--field-border:${l.fieldBorder};--header-bg:${l.headerBg};--header-ink:${l.headerInk};--anna-red:${l.logo};--header-hover:${l.headerHover};--anna-red-text:${l.warn};--owed:${l.warn};--label-ink:${l.gold};--notice-bg:${l.noticeBg};--notice-line:${l.noticeLine};${extra}}`;
  }).join("\n");
}

/** Every text and edge pair a look has to pass: [name, foreground, background, minimum]. */
export function lookPairs(l: LookTokens): [string, string, string, number][] {
  const onAccent = l.onAccent ?? l.base;
  const num = l.num ?? l.ink;
  const logoTop = logoInkFor(contrast, l.headerBg);
  const pairs: [string, string, string, number][] = [
    ["text on page", l.ink, l.base, 4.5], ["text on card", l.ink, l.card, 4.5],
    ["secondary on page", l.muted, l.base, 4.5], ["secondary on card", l.muted, l.card, 4.5],
    ["headings and links on page", l.accent, l.base, 4.5], ["headings and links on card", l.accent, l.card, 4.5],
    ["button label", onAccent, l.accent, 4.5], ["button hover label", onAccent, l.accentSoft, 4.5],
    ["warning on page", l.warn, l.base, 4.5], ["warning on card", l.warn, l.card, 4.5],
    ["gold label on page", l.gold, l.base, 4.5], ["gold label on card", l.gold, l.card, 4.5],
    ["header text", l.headerInk, l.headerBg, 4.5], ["header hover", l.headerHover, l.headerBg, 4.5],
    ["logo on header", l.logo, l.headerBg, 3], ["badge text", l.ink, l.line, 4.5],
    ["notice text", l.ink, l.noticeBg, 4.5], ["field text", l.ink, l.fieldBg, 4.5],
    ["field edge on field", l.fieldBorder, l.fieldBg, 3], ["field edge on card", l.fieldBorder, l.card, 3],
    ["focus ring on page", l.accent, l.base, 3],
    ["numbers on page", num, l.base, 4.5], ["numbers on card", num, l.card, 4.5],
    // The logo's top bar and the "nna" beside it (large text and a graphic: 3:1).
    ["logo name on header", logoTop, l.headerBg, 3],
  ];
  if (l.good) pairs.push(["good news on page", l.good, l.base, 4.5], ["good news on card", l.good, l.card, 4.5]);
  if (l.surface) {
    const s = over(l.surface, l.base);
    pairs.push(
      ["text on see-through card", l.ink, s, 4.5], ["secondary on see-through card", l.muted, s, 4.5],
      ["headings and links on see-through card", l.accent, s, 4.5], ["numbers on see-through card", num, s, 4.5],
      ["warning on see-through card", l.warn, s, 4.5], ["gold label on see-through card", l.gold, s, 4.5],
    );
  }
  if (l.sheet) pairs.push(["text on sheet", l.ink, l.sheet, 4.5], ["secondary on sheet", l.muted, l.sheet, 4.5], ["links on sheet", l.accent, l.sheet, 4.5]);
  if (l.headerGlass) {
    const bar = over(l.headerGlass, l.base);
    pairs.push(["header text on see-through bar", l.headerInk, bar, 4.5], ["header hover on see-through bar", l.headerHover, bar, 4.5], ["logo name on see-through bar", logoTop, bar, 3]);
  }
  // Stack layers: the text and the red name on each, also in the lighter second round when a stack has more than five layers.
  l.layers.forEach((c, i) => {
    const second = mix(c, l.card, 0.65);
    pairs.push(
      [`text on layer ${i + 1}`, l.ink, c, 4.5], [`text on layer ${i + 1}, second round`, l.ink, second, 4.5],
      [`the red name on layer ${i + 1}`, nameOnLayers(l), c, 4.5], [`the red name on layer ${i + 1}, second round`, nameOnLayers(l), second, 4.5],
    );
  });
  return pairs;
}
