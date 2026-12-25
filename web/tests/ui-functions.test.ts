import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { flyPath, mailtoHref, shareMode, stepCount } from "../lib/ui/functions";
import { en, fr } from "../lib/i18n/dictionaries";

// Ten UI functions (docs/design/ui-details.md, backlog 38), from Dimitri's Dec 22, 2026 reel.
const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");

describe("row 5: the plus that stretches into a counter", () => {
  it("steps by one and stays between 0 and the most allowed", () => {
    expect(stepCount(0, 1, 10)).toBe(1);
    expect(stepCount(1, -1, 10)).toBe(0);
    expect(stepCount(0, -1, 10)).toBe(0);
    expect(stepCount(10, 1, 10)).toBe(10);
    expect(stepCount(Number.NaN, 1, 10)).toBe(1);
  });
  it("names each button with what it does and to which count, in both languages", () => {
    expect(en.ui.addOne.replace("{label}", en.benefits.childrenUnder6)).toBe("One more: Children under 6");
    for (const d of [en, fr]) for (const k of ["addOne", "takeOne"] as const) expect(d.ui[k]).toContain("{label}");
  });
});

describe("row 6: a new or pinned stack shrinks toward the Home tab", () => {
  it("goes from the button's middle to the tab's middle and gets smaller, never bigger", () => {
    const from = { left: 100, top: 400, width: 160, height: 44 };
    const to = { left: 20, top: 780, width: 52, height: 52 };
    expect(flyPath(from, to)).toEqual({ dx: -134, dy: 384, scale: 0.33 });
    expect(flyPath({ left: 0, top: 0, width: 20, height: 20 }, to).scale).toBe(1);
  });
});

describe("row 7: the page pushes back under a sheet", () => {
  it("scales the page slightly and dims it, and with Reduce motion only dims", () => {
    expect(css).toMatch(/html\[data-sheet-open\] #main \{ scale: var\(--behind-scale\); border-radius: var\(--radius-behind\);/);
    // Design step 22 (Dec 25): 0.96 and an 8% dim.
    expect(css).toMatch(/--behind-scale: 0\.96;/);
    expect(css).toMatch(/--behind-scrim: rgb\(20 20 20 \/ 0\.08\);/);
    expect(css).toMatch(/html\[data-sheet-open\] body::after \{ opacity: 1;/);
    const reduce = css.slice(css.lastIndexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduce).toMatch(/html\[data-sheet-open\] #main \{ scale: none;/);
  });
});

describe("row 8: share opens into its options", () => {
  it("uses the phone's own share sheet only on a touch screen that has one", () => {
    expect(shareMode(true, true)).toBe("native");
    expect(shareMode(true, false)).toBe("inline");
    expect(shareMode(false, true)).toBe("inline");
  });
  it("fills an email with the subject, the text and the link, and nothing else", () => {
    expect(mailtoHref("Join my shared budget", "", "https://example.test/j?token=a&b")).toBe(
      "mailto:?subject=Join%20my%20shared%20budget&body=https%3A%2F%2Fexample.test%2Fj%3Ftoken%3Da%26b",
    );
    expect(mailtoHref("Plan", "Rent: $1,200\nRest: $300")).toBe("mailto:?subject=Plan&body=Rent%3A%20%241%2C200%0ARest%3A%20%24300");
  });
});
