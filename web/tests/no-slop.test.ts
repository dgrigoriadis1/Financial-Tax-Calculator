import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { en, fr } from "../lib/i18n/dictionaries";

// Twenty quick signs of AI slop (.claude/skills/unslop/references/signs-20.md),
// from Dimitri, Dec 19, 2026: "follow the rest of the rules and make sure
// they're built out into the backend too save it to the code base".
// These are the signs a test can catch in copy and styles; the rest are
// checked by the builder and design prep on every screen.

function strings(value: unknown, path = ""): Array<[string, string]> {
  if (typeof value === "string") return [[path, value]];
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => strings(v, path ? `${path}.${k}` : k));
  }
  return [];
}

function files(dir: string, ext: RegExp): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "node_modules" ? [] : files(p, ext);
    return ext.test(name) ? [p] : [];
  });
}

const enCopy = strings(en);
const allCopy = [...enCopy, ...strings(fr)];
const hits = (list: Array<[string, string]>, re: RegExp) => list.filter(([, s]) => re.test(s)).map(([k]) => k);

describe("copy has no AI slop signs", () => {
  it("no sparkle emoji (sign 6)", () => expect(hits(allCopy, /✨/u)).toEqual([]));
  it("no arrows in labels (sign 1)", () => expect(hits(allCopy, /→|->|⟶/u)).toEqual([]));
  it("no little dots between words (sign 2)", () => expect(hits(allCopy, / · /u)).toEqual([]));
  it('no "real" in French either (sign 16, Dec 22 purge)', () =>
    expect(hits(strings(fr), /(^|[^\p{L}])(vrai|vraie|vrais|vraies|vraiment|réel|réelle|réels|réelles)(?![\p{L}])/iu)).toEqual([]));
  it('no filler "quiet" or "real" (signs 8 and 16)', () => expect(hits(enCopy, /\b(quiet|quietly|real)\b/i)).toEqual([]));
  it("no unsourced social proof like 10,000+ users (sign 17)", () =>
    expect(hits(allCopy, /\d[\d,\s]*\+\s*(users|people|Canadians|members|utilisateurs|personnes)/iu)).toEqual([]));
});

describe("styles have no AI slop signs", () => {
  const css = files(join(__dirname, "../app"), /\.css$/).map((f) => [f, readFileSync(f, "utf8")] as const);
  const tsx = files(join(__dirname, "../app"), /\.tsx$/).map((f) => [f, readFileSync(f, "utf8")] as const);
  const inCss = (re: RegExp) => css.filter(([, s]) => re.test(s)).map(([f]) => f);

  it("no coloured left borders (sign 13)", () => expect(inCss(/border-left\s*:\s*[1-9]/)).toEqual([]));
  it("no trend serif fonts (sign 12)", () => expect(inCss(/Instrument Serif/i)).toEqual([]));
  it("no sections fading in on scroll (sign 19)", () => expect(inCss(/animation-timeline|view-timeline/)).toEqual([]));
  it("no sparkle emoji in components (sign 6)", () => expect(tsx.filter(([, s]) => /✨/u.test(s)).map(([f]) => f)).toEqual([]));
  it("no middle dots between words in components (sign 2)", () => {
    const parts = [...tsx, ...files(join(__dirname, "../components"), /\.tsx$/).map((f) => [f, readFileSync(f, "utf8")] as const)];
    expect(parts.filter(([, s]) => /·|&middot;/u.test(s)).map(([f]) => f)).toEqual([]);
  });
  it("no arrows in components (sign 1)", () => {
    const parts = [...tsx, ...files(join(__dirname, "../components"), /\.tsx$/).map((f) => [f, readFileSync(f, "utf8")] as const)];
    expect(parts.filter(([, s]) => /→|&rarr;/u.test(s)).map(([f]) => f)).toEqual([]);
  });
  it("no cream page or card colours (sign 4)", () => {
    const looks = readFileSync(join(__dirname, "../lib/ui/looks.ts"), "utf8");
    expect([...css.map(([, s]) => s), looks].filter((s) => /#f7f3ee|#fffdf9|#e2dbd1/i.test(s))).toEqual([]);
  });
  it("no eyebrow labels above headings (sign 3)", () => {
    const parts = [...tsx, ...files(join(__dirname, "../components"), /\.tsx$/).map((f) => [f, readFileSync(f, "utf8")] as const)];
    expect(parts.filter(([, s]) => /className="eyebrow/.test(s)).map(([f]) => f)).toEqual([]);
    expect(inCss(/\.eyebrow\b/)).toEqual([]);
  });
  it("no uppercase labels with wide tracking (Dec 22 purge)", () => expect(inCss(/text-transform\s*:\s*uppercase/)).toEqual([]));
  it("no italic for emphasis (sign 5)", () => expect(inCss(/font-style\s*:\s*italic/)).toEqual([]));
  it("no pulsing dots or looping glows (sign 10)", () => expect(inCss(/@keyframes\s+(pulse|ping|glow|shimmer)\b/)).toEqual([]));
  it("no row of equal tool cards on the home page (signs 7 and 14)", () => {
    const home = readFileSync(join(__dirname, "../app/page.tsx"), "utf8");
    expect(home).not.toMatch(/className="cards"/);
  });
});
