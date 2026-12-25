import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// Design system tokens (docs/design/system.md, backlog item 24). From Dimitri,
// Dec 21, 2026: "consistent fonting, spacing colouring based on the design
// bases and an overall professional look that gives the aura of expensive and
// easy to use, like a premium fintech app".
//
// Every size, colour, font and duration lives once, in the token block at the
// top of app/globals.css. This test fails when a rule below that block, or an
// inline style in a page or component, uses its own number instead.

const root = join(__dirname, "..");
const rel = (f: string) => relative(root, f);

function files(dir: string, ext: RegExp): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "node_modules" ? [] : files(p, ext);
    return ext.test(name) ? [p] : [];
  });
}

const END = "/* @end-tokens";
const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "");

/** The rules of a CSS file outside its token block, one declaration or selector per entry, with where it came from. */
function cssRules(file: string): Array<{ where: string; text: string }> {
  const raw = readFileSync(file, "utf8");
  const at = raw.indexOf(END);
  const offset = at === -1 ? 0 : raw.slice(0, at).split("\n").length - 1;
  const body = at === -1 ? raw : raw.slice(at);
  return stripComments(body)
    .split("\n")
    .flatMap((line, i) => line.split(/[;{}]/).map((text) => ({ where: `${rel(file)}:${offset + i + 1}`, text: text.trim() })))
    .filter((r) => r.text);
}

// The short list of what may stay as it is. Keep it short: anything else goes into a token.
const CSS_ALLOW: Array<{ why: string; test: (text: string) => boolean }> = [
  // Custom properties can't be used in media queries, so breakpoints stay as numbers.
  { why: "media query breakpoints", test: (t) => t.startsWith("@media") },
  // A hairline is the same everywhere and never scales.
  { why: "1px hairlines", test: (t) => !/(?<![\d.])(?!1px)\d*\.?\d+px/.test(t) },
];

const css = files(join(root, "app"), /\.css$/).flatMap(cssRules);
const rawPx = (t: string) => /(?<![\w.-])\d*\.?\d+px\b/.test(t) && !CSS_ALLOW.some((a) => a.test(t));
const rawColour = (t: string) => /#[0-9a-fA-F]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*[\d.]/.test(t);
const decl = (t: string, prop: string) => new RegExp(`^${prop}\\s*:`).test(t);
const valueOf = (t: string) => t.slice(t.indexOf(":") + 1).trim();

describe("app CSS uses the design tokens", () => {
  it("has the token block, with the design team's scales (hand-off tokens.css, Dec 21, 2026; radius and motion from tokens-v2, Dec 25)", () => {
    const tokens = readFileSync(join(root, "app/globals.css"), "utf8").split(END)[0];
    expect(tokens).not.toBe(readFileSync(join(root, "app/globals.css"), "utf8"));
    for (const [name, value] of [
      // Spacing: 4, 8, 12, 16, 24, 32, 48, 64.
      ["space-1", "4px"], ["space-2", "8px"], ["space-3", "12px"], ["space-4", "16px"],
      ["space-6", "24px"], ["space-8", "32px"], ["space-12", "48px"], ["space-16", "64px"],
      // Type: 12, 13, 15, 17, 20, 28, 40, 56, 72 px, in rem.
      ["text-xs", "0.75rem"], ["text-sm", "0.8125rem"], ["text-md", "0.9375rem"], ["text-lg", "1.0625rem"],
      ["text-h3", "1.25rem"], ["text-h2", "1.75rem"], ["text-h1", "2.5rem"], ["text-display", "3.5rem"], ["text-display-xl", "4.5rem"],
      ["radius-sm", "12px"], ["radius-md", "18px"], ["radius-lg", "28px"],
      ["dur-press", "120ms"], ["dur-move", "240ms"], ["dur-sheet", "250ms"], ["tap", "44px"],
    ]) expect(tokens, `--${name}`).toMatch(new RegExp(`--${name}:\\s*${value.replace(".", "\\.")};`));
    for (const w of ["regular", "medium", "semibold", "bold", "heavy"]) expect(tokens).toMatch(new RegExp(`--weight-${w}:`));
  });

  it("only the design team's steps: no spacing or type size off the scale", () => {
    const tokens = readFileSync(join(root, "app/globals.css"), "utf8").split(END)[0];
    const px = (rem: string) => Math.round(parseFloat(rem) * 16);
    const sizes = [...tokens.matchAll(/--text-[a-z0-9-]+:\s*([\d.]+)rem;/g)].map((m) => px(m[1]));
    expect(sizes.sort((a, b) => a - b)).toEqual([12, 13, 15, 17, 20, 28, 40, 56, 72]);
    const spaces = [...tokens.matchAll(/--space-\d+:\s*(\d+)px;/g)].map((m) => Number(m[1]));
    expect(spaces.sort((a, b) => a - b)).toEqual([4, 8, 12, 16, 24, 32, 48, 64]);
  });

  it("type sizes are never set with a viewport unit, so every size stays on the scale", () => {
    const bad = css.filter((r) => decl(r.text, "font-size") && /clamp\(|vw|vh/.test(valueOf(r.text)));
    expect(bad.map((r) => `${r.where}  ${r.text}`)).toEqual([]);
  });

  it("no raw px sizes outside the tokens (1px hairlines and breakpoints aside)", () => {
    expect(css.filter((r) => rawPx(r.text)).map((r) => `${r.where}  ${r.text}`)).toEqual([]);
  });

  it("no raw colours outside the tokens", () => {
    expect(css.filter((r) => rawColour(r.text)).map((r) => `${r.where}  ${r.text}`)).toEqual([]);
  });

  it("fonts only from the three font tokens", () => {
    const bad = css.filter((r) => decl(r.text, "font-family") && !/^var\(--font-(head|sans|num)\)$/.test(valueOf(r.text)));
    expect(bad.map((r) => `${r.where}  ${r.text}`)).toEqual([]);
  });

  // Dimitri, Dec 21, 2026: "all the words possible have the same font, and i like the one that is used for glass
  // in the design canvas, but this ALSO needs to be applied for the numbers the people and input and the numbers
  // that are shown throughout the platform, SAME FONT" (design hand-off step 4).
  it("one font for words and numbers: Manrope, loaded once by next/font, and the three font tokens are the same family", () => {
    const tokens = readFileSync(join(root, "app/globals.css"), "utf8").split(END)[0];
    expect(tokens).toMatch(/--font-sans:\s*var\(--font-manrope\)/);
    expect(tokens).toMatch(/--font-head:\s*var\(--font-sans\);/);
    expect(tokens).toMatch(/--font-num:\s*var\(--font-sans\);/);
    const layout = readFileSync(join(root, "app/layout.tsx"), "utf8");
    expect(layout).toMatch(/import \{ Manrope \} from "next\/font\/google";/);
    expect(layout).toMatch(/Manrope\(\{ subsets: \["latin", "latin-ext"\], variable: "--font-manrope"/);
    const everything = [readFileSync(join(root, "app/globals.css"), "utf8"), ...tsx.map((f) => readFileSync(f, "utf8"))].join("\n");
    expect(everything).not.toMatch(/Unbounded|Inter_Tight|Inter Tight|JetBrains|monospace/);
  });

  it("form controls take the page font, and every figure lines its digits up", () => {
    const all = readFileSync(join(root, "app/globals.css"), "utf8");
    expect(all).toMatch(/input, select, textarea \{[^}]*font: inherit/);
    for (const sel of ["\\.num, ", "\\.card-sm \\.value \\{", "td\\.num, th\\.num \\{", "\\.stat-value \\{", "\\.figure-num \\{"]) {
      expect(all, sel).toMatch(new RegExp(`${sel}[^}]*font-variant-numeric: tabular-nums`));
    }
  });

  it("type sizes and weights only from the type scale", () => {
    const size = css.filter((r) => decl(r.text, "font-size") && !/var\(--(text|logo-text)/.test(r.text) && valueOf(r.text) !== "inherit");
    const weight = css.filter((r) => decl(r.text, "font-weight") && !/^var\(--weight-[a-z]+\)( !important)?$/.test(valueOf(r.text)));
    expect([...size, ...weight].map((r) => `${r.where}  ${r.text}`)).toEqual([]);
  });

  it("corners only from the radius scale", () => {
    const bad = css.filter((r) => decl(r.text, "border-radius") && !/^var\(--radius(-[a-z]+)?\)$/.test(valueOf(r.text)) && valueOf(r.text) !== "50%");
    expect(bad.map((r) => `${r.where}  ${r.text}`)).toEqual([]);
  });

  it("motion only from the motion tokens", () => {
    const bad = css.filter((r) => /^(transition|animation)(-duration|-delay)?\s*:/.test(r.text) && /(?<![\w-])\d*\.?\d+m?s\b/.test(valueOf(r.text)));
    expect(bad.map((r) => `${r.where}  ${r.text}`)).toEqual([]);
  });
});

// Inline styles in pages and components: dynamic values (a look's own swatch,
// a layer's width) are fine; fixed sizes, colours and fonts belong in a class.
const tsx = [...files(join(root, "app"), /\.tsx$/), ...files(join(root, "components"), /\.tsx$/)];
const styles = tsx.flatMap((f) => {
  const src = readFileSync(f, "utf8");
  return [...src.matchAll(/style=\{\{([\s\S]*?)\}\}/g)].map((m) => ({
    where: `${rel(f)}:${src.slice(0, m.index).split("\n").length}`,
    text: m[1].replace(/\s+/g, " ").trim(),
  }));
});
const LENGTH_PROPS = /\b(margin|padding|gap|rowGap|columnGap|width|height|minWidth|maxWidth|minHeight|maxHeight|top|right|bottom|left|inset|borderRadius|fontSize|lineHeight|letterSpacing)\w*\s*:\s*-?\d/;

describe("inline styles in pages and components use the design tokens", () => {
  it("no fixed sizes (numbers React would read as px, or px strings)", () => {
    expect(styles.filter((s) => LENGTH_PROPS.test(s.text) || /\d\s*px\b/.test(s.text)).map((s) => `${s.where}  ${s.text}`)).toEqual([]);
  });
  it("no raw colours", () => {
    expect(styles.filter((s) => rawColour(s.text)).map((s) => `${s.where}  ${s.text}`)).toEqual([]);
  });
  it("no fonts, font sizes or weights", () => {
    expect(styles.filter((s) => /\b(fontFamily|fontSize|fontWeight|font)\s*:/.test(s.text)).map((s) => `${s.where}  ${s.text}`)).toEqual([]);
  });
  // Cross-device check, Dec 22, 2026: SVG text scales with its drawing, so a fixed size in a chart reads as 7 px on a
  // phone and 14 px on a laptop. Words and figures in a drawing are HTML text on the type scale (the logo's lockup aside).
  it("no fixed font sizes or weights on SVG text", () => {
    const bad = tsx.flatMap((f) => {
      const src = readFileSync(f, "utf8");
      return [...src.matchAll(/\bfont(Size|Weight)=\{\s*\d/g)].map((m) => `${rel(f)}:${src.slice(0, m.index).split("\n").length}`);
    });
    expect(bad).toEqual([]);
  });
  it("no fixed durations", () => {
    expect(styles.filter((s) => /\d\s*m?s\b|\}m?s\b/.test(s.text)).map((s) => `${s.where}  ${s.text}`)).toEqual([]);
  });
});

describe("the test catches what it should", () => {
  it("flags px, colours and durations, and lets hairlines and breakpoints through", () => {
    expect(rawPx("padding: 18px")).toBe(true);
    expect(rawPx("margin: 0 0 0.5px")).toBe(true);
    expect(rawPx("border: 1px solid var(--line)")).toBe(false);
    expect(rawPx("@media (max-width: 720px)")).toBe(false);
    expect(rawPx("padding: var(--space-4)")).toBe(false);
    expect(rawColour("color: #fff")).toBe(true);
    expect(rawColour("background: rgb(0 0 0 / 0.3)")).toBe(true);
    expect(rawColour("color: var(--ink)")).toBe(false);
    expect(LENGTH_PROPS.test("marginBottom: 18")).toBe(true);
    expect(LENGTH_PROPS.test("width: `${w}%`")).toBe(false);
  });
});
