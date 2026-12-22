import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TAB_IDS, pillHidden, tabFor } from "../components/TabPill";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Icon } from "../components/Icon";
import { en, fr } from "../lib/i18n/dictionaries";

// The floating tab bar on phones (Dimitri, Dec 22, 2026: "This floating pill idea is pretty cool. It's not
// connected to the bottom of the screen. This is obviously only for phones"; design hand-off step 6).
const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const src = readFileSync(new URL("../components/TabPill.tsx", import.meta.url), "utf8");
const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");

describe("floating tab bar", () => {
  it("five tabs in order, each page mapped to the tab it belongs to", () => {
    expect(TAB_IDS).toEqual(["home", "budget", "check", "tools", "profile"]);
    expect(tabFor("/")).toBe("home");
    expect(tabFor("/dashboard")).toBe("home");
    expect(tabFor("/budget")).toBe("budget");
    expect(tabFor("/budget/shared")).toBe("budget");
    expect(tabFor("/check")).toBe("check");
    expect(tabFor("/tools/rate-change")).toBe("tools");
    expect(tabFor("/net-worth")).toBe("tools");
    expect(tabFor("/profile")).toBe("profile");
    expect(tabFor("/settings")).toBe("profile");
    expect(tabFor("/faq")).toBeNull();
    expect(tabFor("/budgeting")).toBeNull();
  });

  it("every tab is named in English and French, since the tabs are icons only", () => {
    expect(Object.keys(fr.tabs).sort()).toEqual(Object.keys(en.tabs).sort());
    for (const id of [...TAB_IDS, "label", "toolsList"] as const) {
      expect(en.tabs[id]).toBeTruthy();
      expect(fr.tabs[id]).toBeTruthy();
    }
    expect(src).toMatch(/aria-label=\{labels\[id\]\}/);
    expect(src).toMatch(/aria-label=\{labels\.tools\}/);
    expect(src).toMatch(/aria-current=\{on \? "page" : undefined\}/);
  });

  it("lives once, in the layout, right after the top bar", () => {
    expect(layout.indexOf("<TabPill")).toBeGreaterThan(layout.indexOf("<SiteHeader"));
    expect(layout.indexOf("<TabPill")).toBeLessThan(layout.indexOf('<main id="main"'));
  });

  it("the hand-off's measurements are tokens: 64 px pill, 52 px taps, 24 px up, 20 px in, 220 ms slide, 112 px clearance", () => {
    const tokens = css.split("/* @end-tokens")[0];
    for (const [name, value] of [
      ["pill-height", "64px"], ["pill-pad-y", "6px"], ["pill-pad-x", "8px"], ["pill-offset", "24px"], ["pill-side", "20px"],
      ["pill-tap", "52px"], ["pill-icon-size", "24px"], ["pill-clearance", "112px"], ["dur-pill", "220ms"],
      ["pill-bg", "rgba\\(255, 255, 255, 0\\.88\\)"], ["pill-edge", "rgba\\(255, 255, 255, 0\\.95\\)"], ["pill-ink", "#141414"], ["pill-icon", "#5A5A62"],
    ]) expect(tokens, name).toMatch(new RegExp(`--${name}: ${value};`));
  });

  it("phones only, floating above the bottom with room kept under the page, and it jumps under Reduce motion", () => {
    expect(css).toMatch(/\.tab-pill \{ display: none; \}/);
    // Phones, and every touch screen (an iPad too, design hand-off step 10); a mouse and keyboard keep the top menu.
    expect(css).toMatch(/@media \(max-width: 820px\), \(pointer: coarse\) \{\n {2}\.tab-pill \{ display: block; position: fixed; left: var\(--pill-side\); right: var\(--pill-side\); bottom: calc\(var\(--pill-offset\) \+ env\(safe-area-inset-bottom\)\);/);
    expect(css).toMatch(/body \{ padding-bottom: calc\(var\(--pill-clearance\) \+ env\(safe-area-inset-bottom\)\); \}/);
    expect(css).toMatch(/transition: transform var\(--dur-pill\) var\(--ease\)/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ \.tab-pill-ink, \.tab-pill-tab \{ transition: none; \} \}/);
  });

  it("no pill on setup, sign-in or joining a shared budget, or any page under them; every other page keeps it", () => {
    for (const path of ["/start", "/start/", "/sign-in", "/sign-in/check", "/auth/callback", "/budget/shared/join", "/budget/shared/join/abc"]) {
      expect(pillHidden(path), path).toBe(true);
    }
    for (const path of ["/", "/dashboard", "/budget", "/budget/shared", "/check", "/tools/rate-change", "/profile", "/faq", "/starter", "/sign-in-help"]) {
      expect(pillHidden(path), path).toBe(false);
    }
    // Hidden after every hook runs, so the hooks keep the same order on every page.
    expect(src.indexOf("if (pillHidden(pathname)) return null;")).toBeGreaterThan(src.lastIndexOf("useEffect("));
    // No room is kept under the page for a pill that isn't there.
    expect(css).toMatch(/body:not\(:has\(\.tab-pill\)\) \{ padding-bottom: env\(safe-area-inset-bottom\); \}/);
  });

  it("the Tools icon's four squares have rounded corners (rx 1.5, as on the canvas)", () => {
    const svg = renderToStaticMarkup(createElement(Icon, { name: "grid" }));
    const d = svg.match(/ d="([^"]+)"/)![1];
    const squares = d.split("M").filter(Boolean);
    expect(squares).toHaveLength(4);
    for (const sq of squares) expect(sq.match(/a1\.5 1\.5 0 0 1|A1\.5 1\.5 0 0 1/g)).toHaveLength(4);
  });
});
