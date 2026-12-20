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
export const MAIN_LOOK_IDS = ["glass", "ice", "classic", "liquid", "night", "ember"] as const;
/** Optional playful skins (design direction, Dec 19): Montreal Transit, Matchday, Arcade, Downtown Skyscraper. */
export const FUN_LOOK_IDS = ["transit", "matchday", "arcade", "skyline"] as const;
export const LOOK_IDS = [...MAIN_LOOK_IDS, ...FUN_LOOK_IDS] as const;
export type LookId = (typeof LOOK_IDS)[number];
export const DEFAULT_LOOK: LookId = "glass";
export const LOOK_STORAGE_KEY = "anna-look";
/** "1" when the look follows the device's light or dark setting. */
export const DEVICE_STORAGE_KEY = "anna-look-device";

/** Each look's partner in the other mode, used when the look follows the device. */
export const LOOK_PARTNER: Record<LookId, LookId> = {
  glass: "night", night: "glass", ice: "liquid", liquid: "ice", classic: "ember", ember: "classic",
  // A fun theme is one look, so it stays as it is.
  transit: "transit", matchday: "matchday", arcade: "arcade", skyline: "skyline",
};

/** The shape style, separate from colour (design direction, Dec 19): soft layers by default, or Stack Bold's outlines and hard shadows. */
export const STYLE_IDS = ["soft", "bold"] as const;
export type StyleId = (typeof STYLE_IDS)[number];
export const DEFAULT_STYLE: StyleId = "soft";
export const STYLE_STORAGE_KEY = "anna-style";
export const isStyleId = (v: unknown): v is StyleId => typeof v === "string" && (STYLE_IDS as readonly string[]).includes(v);

export const isLookId = (v: unknown): v is LookId => typeof v === "string" && (LOOK_IDS as readonly string[]).includes(v);

export interface LookTokens {
  dark: boolean;
  /** Page background colour (solid, under any gradient) and the text colour on buttons. */
  base: string;
  /** Optional gradient laid over the page. */
  pageBg?: string;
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
}

export const LOOKS: Record<LookId, LookTokens> = {
  classic: {
    dark: false, base: "#f7f3ee", card: "#fffdf9", ink: "#1f2420", muted: "#5d6660", accent: "#1b3a2d", accentSoft: "#2c5442",
    line: "#e2dbd1", fieldBg: "#ffffff", fieldBorder: "#858a83", headerBg: "#1b3a2d", headerInk: "#f7f3ee", logo: "#c4634f",
    headerHover: "#c9a24d", warn: "#a84f3c", gold: "#866722", noticeBg: "#fff6e6", noticeLine: "#ecd9ae",
  },
  glass: {
    dark: false, base: "#ECEBF0", pageBg: "linear-gradient(160deg, #F2F1F6 0%, #E6E4EE 100%)", card: "#FFFFFF", ink: "#141414", muted: "#4A4A47",
    accent: "#141414", accentSoft: "#38363F", line: "#DCDAE3", fieldBg: "#FFFFFF", fieldBorder: "#7C7A86", headerBg: "#FFFFFF", headerInk: "#141414",
    logo: "#B5513C", headerHover: "#5B4BB5", warn: "#9C4330", gold: "#76591A", noticeBg: "#F7F2E6", noticeLine: "#E2D5B4",
  },
  ice: {
    dark: false, base: "#EEF4FD", pageBg: "radial-gradient(420px 380px at 85% 0%, rgba(120,190,255,0.45), transparent 65%), linear-gradient(160deg, #F3F8FF 0%, #E3EEFB 100%)",
    card: "#FFFFFF", ink: "#0B2545", muted: "#3D5675", accent: "#1F5FD1", accentSoft: "#184CA8", line: "#D2DEEE", fieldBg: "#FFFFFF", fieldBorder: "#6D84A3",
    headerBg: "#FFFFFF", headerInk: "#0B2545", logo: "#B5513C", headerHover: "#1F5FD1", warn: "#9C4330", gold: "#6E5518", noticeBg: "#FFF6E3", noticeLine: "#E9D6A8",
  },
  liquid: {
    dark: true, base: "#1A1033",
    pageBg: "radial-gradient(420px 380px at 15% 0%, rgba(255,95,160,0.35), transparent 65%), radial-gradient(420px 380px at 95% 30%, rgba(60,140,255,0.35), transparent 65%), linear-gradient(160deg, #1A1033 0%, #0B1630 100%)",
    card: "#2A2148", ink: "#FFFFFF", muted: "#E2DEF0", accent: "#FFFFFF", accentSoft: "#E2DEF0", line: "#463B6E", fieldBg: "#1F173D", fieldBorder: "#9C93C4",
    headerBg: "#2A2148", headerInk: "#FFFFFF", logo: "#FF8F7A", headerHover: "#FFBE3C", warn: "#FF9C8A", gold: "#FFD27A", noticeBg: "#3A2A3A", noticeLine: "#6A5070",
  },
  night: {
    dark: true, base: "#101014", pageBg: "radial-gradient(400px 300px at 50% 100%, rgba(150,130,255,0.20), transparent 70%), #101014",
    card: "#1C1C24", ink: "#F4F3F7", muted: "#B9B7C4", accent: "#F4F3F7", accentSoft: "#D8D6E0", line: "#34343F", fieldBg: "#14141A", fieldBorder: "#8A889A",
    headerBg: "#1C1C24", headerInk: "#F4F3F7", logo: "#FF8F7A", headerHover: "#C9BCFF", warn: "#FF9C8A", gold: "#E8C46A", noticeBg: "#2A2418", noticeLine: "#5A4A28",
  },
  ember: {
    dark: true, base: "#1C0F0A",
    pageBg: "radial-gradient(420px 380px at 20% 100%, rgba(255,110,50,0.30), transparent 65%), radial-gradient(380px 320px at 90% 10%, rgba(255,190,90,0.18), transparent 65%), linear-gradient(160deg, #1C0F0A 0%, #120A08 100%)",
    card: "#2C1A12", ink: "#FFF4EC", muted: "#E6CDBE", accent: "#FFB25A", accentSoft: "#FFC47F", line: "#4A2E20", fieldBg: "#22130D", fieldBorder: "#A07A62",
    headerBg: "#2C1A12", headerInk: "#FFF4EC", logo: "#FF8F7A", headerHover: "#FFB25A", warn: "#FF9C8A", gold: "#FFD27A", noticeBg: "#3A2416", noticeLine: "#6A4428",
  },
  // Fun themes. Original colours, no logos or club, transit or game marks.
  transit: {
    dark: false, base: "#F4F4F2",
    pageBg: "linear-gradient(90deg, #00A650 0 25%, #F58220 25% 50%, #FFD100 50% 75%, #0072BC 75%) top / 100% 6px no-repeat, #F4F4F2",
    card: "#FFFFFF", ink: "#1A1A1A", muted: "#4D4D4D", accent: "#00663A", accentSoft: "#00522E", line: "#DADAD6", fieldBg: "#FFFFFF", fieldBorder: "#767676",
    headerBg: "#1A1A1A", headerInk: "#FFFFFF", logo: "#FF8F7A", headerHover: "#FFB347", warn: "#A33A2A", gold: "#6E5200", noticeBg: "#FFF6D6", noticeLine: "#E8D9A0",
  },
  matchday: {
    dark: false, base: "#EEF5EC", pageBg: "repeating-linear-gradient(90deg, #EEF5EC 0 64px, #E5EFE2 64px 128px)",
    card: "#FFFFFF", ink: "#10240F", muted: "#3E5240", accent: "#1E6B2E", accentSoft: "#17562A", line: "#CFE0CB", fieldBg: "#FFFFFF", fieldBorder: "#6E8570",
    headerBg: "#1E6B2E", headerInk: "#FFFFFF", logo: "#FFD27A", headerHover: "#FFE08A", warn: "#9C3A20", gold: "#6B5410", noticeBg: "#FFF7DD", noticeLine: "#E6D49A",
  },
  arcade: {
    dark: true, base: "#0D0B1E",
    pageBg: "linear-gradient(rgba(92,242,214,0.06) 1px, transparent 1px) 0 0 / 24px 24px, linear-gradient(90deg, rgba(255,122,217,0.06) 1px, transparent 1px) 0 0 / 24px 24px, #0D0B1E",
    card: "#1A1733", ink: "#F5F3FF", muted: "#C9C4E8", accent: "#5CF2D6", accentSoft: "#8AF7E4", line: "#3A3566", fieldBg: "#120F28", fieldBorder: "#8C86C0",
    headerBg: "#1A1733", headerInk: "#F5F3FF", logo: "#FF7AD9", headerHover: "#FFE66D", warn: "#FF9C8A", gold: "#FFD27A", noticeBg: "#2A2440", noticeLine: "#544A80",
  },
  skyline: {
    dark: true, base: "#0E1420", pageBg: "linear-gradient(180deg, #0E1420 0%, #1B2436 100%)",
    card: "#1A2232", ink: "#F2F5FA", muted: "#B8C2D4", accent: "#FFC857", accentSoft: "#FFD98A", line: "#2F3A50", fieldBg: "#121A28", fieldBorder: "#8592AA",
    headerBg: "#1A2232", headerInk: "#F2F5FA", logo: "#FF8F7A", headerHover: "#FFC857", warn: "#FF9C8A", gold: "#FFD27A", noticeBg: "#2A2618", noticeLine: "#5A4A28",
  },
};

/** CSS for every look, as variables under [data-look]. */
export function looksCss(): string {
  return LOOK_IDS.map((id) => {
    const l = LOOKS[id];
    return `[data-look="${id}"]{color-scheme:${l.dark ? "dark" : "light"};--cream:${l.base};--page-bg:${l.pageBg ?? l.base};--card:${l.card};--ink:${l.ink};--muted:${l.muted};--forest:${l.accent};--forest-soft:${l.accentSoft};--focus:${l.accent};--line:${l.line};--field-bg:${l.fieldBg};--field-border:${l.fieldBorder};--header-bg:${l.headerBg};--header-ink:${l.headerInk};--anna-red:${l.logo};--gold:${l.headerHover};--anna-red-text:${l.warn};--gold-text:${l.gold};--notice-bg:${l.noticeBg};--notice-line:${l.noticeLine}}`;
  }).join("\n");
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

/** Every text and edge pair a look has to pass: [name, foreground, background, minimum]. */
export function lookPairs(l: LookTokens): [string, string, string, number][] {
  return [
    ["text on page", l.ink, l.base, 4.5], ["text on card", l.ink, l.card, 4.5],
    ["secondary on page", l.muted, l.base, 4.5], ["secondary on card", l.muted, l.card, 4.5],
    ["headings and links on page", l.accent, l.base, 4.5], ["headings and links on card", l.accent, l.card, 4.5],
    ["button label", l.base, l.accent, 4.5], ["button hover label", l.base, l.accentSoft, 4.5],
    ["warning on page", l.warn, l.base, 4.5], ["warning on card", l.warn, l.card, 4.5],
    ["gold label on page", l.gold, l.base, 4.5], ["gold label on card", l.gold, l.card, 4.5],
    ["header text", l.headerInk, l.headerBg, 4.5], ["header hover", l.headerHover, l.headerBg, 4.5],
    ["logo on header", l.logo, l.headerBg, 3], ["badge text", l.ink, l.line, 4.5],
    ["notice text", l.ink, l.noticeBg, 4.5], ["field text", l.ink, l.fieldBg, 4.5],
    ["field edge on field", l.fieldBorder, l.fieldBg, 3], ["field edge on card", l.fieldBorder, l.card, 3],
    ["focus ring on page", l.accent, l.base, 3],
  ];
}
