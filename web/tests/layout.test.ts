import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MEDIA, layoutFor, openingFor, pillShows } from "../lib/ui/layout";
import { contrast } from "../lib/ui/looks";

// Which layout a screen gets (design hand-off step 10, Dec 22, 2026): "pill + two columns from 1024 px wide with
// touch; a mouse and keyboard at that width gets the computer layout"; "iPad upright uses the phone layout with
// wider margins".

const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");
const tokens = css.split("/* @end-tokens")[0];
const token = (name: string) => tokens.match(new RegExp(`--${name}: ([^;]+);`))?.[1];
/** The body of the first @media block with this query that contains `needle`. */
const block = (query: string, needle: string) => {
  let at = css.indexOf(`@media ${query} {`);
  while (at >= 0) {
    const end = css.indexOf("\n}", at);
    const body = css.slice(at, end < 0 ? undefined : end);
    if (body.includes(needle)) return body;
    at = css.indexOf(`@media ${query} {`, at + 1);
  }
  return "";
};

describe("layout choice", () => {
  it("phones, an iPad upright, an iPad sideways and a computer each get their layout", () => {
    expect(layoutFor(320, true)).toBe("phone");
    expect(layoutFor(390, true)).toBe("phone");
    expect(layoutFor(820, false)).toBe("phone");
    expect(layoutFor(820, true)).toBe("phone");
    expect(layoutFor(834, true)).toBe("tablet"); // iPad upright
    expect(layoutFor(1023, true)).toBe("tablet");
    expect(layoutFor(1024, true)).toBe("wide-touch");
    expect(layoutFor(1180, true)).toBe("wide-touch"); // iPad held sideways
    expect(layoutFor(1366, true)).toBe("wide-touch");
    expect(layoutFor(1024, false)).toBe("computer"); // a mouse and keyboard at that width
    expect(layoutFor(834, false)).toBe("computer");
    expect(layoutFor(1920, false)).toBe("computer");
    expect(layoutFor(Number.NaN, false)).toBe("phone");
  });

  it("the pill shows everywhere but on a computer, and the phone opening on phones and an iPad upright", () => {
    expect(["phone", "tablet", "wide-touch", "computer"].map((l) => pillShows(l as never))).toEqual([true, true, true, false]);
    expect(["phone", "tablet", "wide-touch", "computer"].map((l) => openingFor(l as never))).toEqual(["phone", "phone", "hero", "hero"]);
  });

  it("the CSS uses the same media queries, word for word", () => {
    expect(block(MEDIA.pill, ".tab-pill { display: block;")).not.toBe("");
    expect(block(MEDIA.pill, ".toast {")).not.toBe("");
    expect(block(MEDIA.phoneLike, ".site-header { position: static; }")).not.toBe("");
    expect(block(MEDIA.phoneLike, ".opening {")).not.toBe("");
    expect(block(MEDIA.wideTouch, ".stacks-index")).not.toBe("");
    expect(block(MEDIA.tablet, ".wrap {")).not.toBe("");
    expect(block(MEDIA.hero, "body:has(main .opening) .site-header {")).not.toBe("");
    // No rule still folds the top menu or shows the pill at 820 px alone.
    expect(css).not.toMatch(/@media \(max-width: 820px\) \{\n {2}\.(site-header|tab-pill)/);
  });

  it("the website hero's top bar is a slim glass pill: the logo, at most four links, Sign in, like the tab bar (backlog 37)", () => {
    // MEDIA.hero is exactly where the computer hero shows: everything but the phone layout.
    for (const [w, coarse] of [[1280, false], [900, false], [1180, true], [834, true], [390, true], [700, false]] as const) {
      const fine = !coarse;
      const matches = w >= 1024 || (w >= 821 && fine);
      expect(matches, `${w} ${coarse}`).toBe(openingFor(layoutFor(w, coarse)) === "hero");
    }
    const bar = block(MEDIA.hero, "body:has(main .opening) .site-header {");
    for (const part of ["background: var(--pill-bg)", "border: 1px solid var(--pill-edge)", "box-shadow: var(--pill-shadow)", "border-radius: var(--radius-pill)", "backdrop-filter: blur(var(--blur))"]) {
      expect(bar, part).toContain(part);
    }
    expect(bar).toContain(".site-nav .nav-list > li:not(.hero-bar) { display: none; }");
    const header = readFileSync(join(__dirname, "../components/SiteHeader.tsx"), "utf8");
    const kept = [...header.matchAll(/<li className="[^"]*hero-bar[^"]*">\s*(<Link href="([^"]+)"|<PageSearch|<form action=\{(\w+)\})/g)];
    const links = kept.filter((m) => m[2]).map((m) => m[2]);
    expect(links.filter((h) => h !== "/sign-in")).toHaveLength(4);
    expect(links).toContain("/sign-in");
    expect(kept.filter((m) => m[3]).map((m) => m[3]).sort()).toEqual(["setLocale", "signOut"]);
  });

  it("iPad sideways: the pill centred, 420 px wide, 24 px up; the stacks listed in a 360 px column, the tapped one open", () => {
    expect(token("pill-wide")).toBe("420px");
    expect(token("rail")).toBe("360px");
    expect(token("pill-offset")).toBe("24px");
    const wide = block(MEDIA.wideTouch, ".stacks-index");
    expect(wide).toContain(".tab-pill { left: calc(50% - var(--pill-wide) / 2); right: auto; width: var(--pill-wide); }");
    expect(wide).toContain("grid-template-columns: var(--rail) minmax(0, 1fr)");
    expect(wide).toContain(".stacks-area .stacks > .stack:not([data-open]) { display: none; }");
    const home = readFileSync(join(__dirname, "../app/dashboard/DashboardView.tsx"), "utf8");
    expect(home).toMatch(/aria-pressed=\{id === openId\} aria-controls=\{`stack-\$\{id\}`\}/);
    expect(home).toMatch(/data-open=\{id === openId \? "true" : undefined\}/);
  });

  it("iPad upright: the phone layout with wider margins", () => {
    expect(block(MEDIA.tablet, ".wrap {")).toContain(".wrap { padding: 0 var(--space-8); }");
  });
});

describe("the first screen's colours", () => {
  it("white words, the lightened Anna red and the phone screen all keep 4.5:1", () => {
    const bg = token("opening-bg")!;
    expect(contrast(token("opening-ink")!, bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("opening-anna")!, bg)).toBeGreaterThanOrEqual(4.5);
    // The still's lightest stop, behind the words.
    expect(contrast(token("opening-ink")!, "#2b2a2e")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("opening-anna")!, "#2b2a2e")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("opening-screen-ink")!, token("opening-screen-bg")!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("opening-screen-muted")!, token("opening-screen-bg")!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("opening-screen-anna")!, token("opening-screen-bg")!)).toBeGreaterThanOrEqual(4.5);
  });

  it("the hero's quiet text keeps 4.5:1 on the dark opening too", () => {
    expect(contrast(token("opening-muted")!, token("opening-bg")!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("opening-muted")!, "#2b2a2e")).toBeGreaterThanOrEqual(4.5);
  });

  it("the logo is about 60% of a phone's width, and the wash sits on the footage only, never over the phone", () => {
    // Dimitri, Dec 22, 9:41 AM: "Bigger logo"; capped by height so everything still fits one screen.
    expect(token("opening-logo-w")).toBe("min(60vw, 300px, 28svh)");
    expect(css).toMatch(/\.opening-logo-svg \{[^}]*width: var\(--opening-logo-w\)/);
    expect(css).toMatch(/\.opening-wash \{ background: var\(--opening-wash\); \}/);
    const stage = readFileSync(join(__dirname, "../components/opening/OpeningStage.tsx"), "utf8");
    // The wash is the backdrop's last layer, inside the backdrop; the section's content comes after the backdrop, on top.
    expect(stage.indexOf('className="opening-wash"')).toBeGreaterThan(stage.indexOf('className="opening-clip"'));
    expect(stage.indexOf("<OpeningBackdrop")).toBeLessThan(stage.indexOf("{children}"));
    expect(css).not.toMatch(/\.opening-(device|screen)[^{]*\{[^}]*(backdrop-filter|filter: blur)/);
  });

  it("the footage is faded more: a stronger wash (at least 60% dark everywhere) and the footage itself at 60%", () => {
    const wash = token("opening-wash")!;
    const linear = wash.slice(wash.indexOf("linear-gradient"));
    const alphas = [...linear.matchAll(/rgba\([^)]*,\s*([\d.]+)\)/g)].map((m) => Number(m[1]));
    expect(alphas.length).toBe(3);
    for (const a of alphas) expect(a).toBeGreaterThanOrEqual(0.6);
    expect(wash).toContain("radial-gradient");
    expect(token("opening-footage-opacity")).toBe("0.6");
    expect(css).toMatch(/\.opening-poster, \.opening-clip \{[^}]*opacity: var\(--opening-footage-opacity\)/);
  });
});
