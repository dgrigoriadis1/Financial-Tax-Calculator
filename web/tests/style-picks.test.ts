import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DENSITY_STORAGE_KEY, STYLE_IDS } from "../lib/ui/looks";
import { prePaintScript } from "../lib/ui/prepaint";
import { en, fr } from "../lib/i18n/dictionaries";

// Dimitri's picks from Design's style options (Dec 23; design step 17): Tactile, Editorial and Compact view.
const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");

describe("style picks", () => {
  it("Tactile is a style next to Soft layers and Stack Bold, named in both languages", () => {
    expect(STYLE_IDS).toEqual(["soft", "bold", "tactile"]);
    for (const d of [en, fr]) expect(d.looks.styles.tactile).toBeTruthy();
    expect(css).toMatch(/--tactile-edge: 4px;/);
    expect(css).toMatch(/--tactile-shadow: 0 8px 16px rgba\(20, 20, 30, 0\.10\);/);
    expect(css).toMatch(/--tactile-knob: 28px;/);
  });
  it("Compact view is set before the page paints, so nothing jumps", () => {
    expect(prePaintScript()).toContain(JSON.stringify(DENSITY_STORAGE_KEY));
    expect(prePaintScript()).toContain('"data-density","compact"');
  });
  it("Compact view uses 15 px text, keeps 44 px rows and taps, and keeps what people type at 17 px", () => {
    expect(css).toMatch(/\[data-density="compact"\] body \{ font-size: var\(--text-md\); \}/);
    expect(css).toMatch(/\[data-density="compact"\] \.list li \{ min-height: var\(--tap\);/);
    expect(css).toMatch(/\[data-density="compact"\] input, \[data-density="compact"\] select, \[data-density="compact"\] textarea \{ font-size: var\(--text-lg\); \}/);
  });
  it("Editorial long reads sit in one 680 px column", () => {
    expect(css).toMatch(/--measure-read: 680px;/);
    expect(css).toMatch(/--leading-read: 1\.65;/);
    expect(readFileSync(join(__dirname, "../app/faq/page.tsx"), "utf8")).toContain('className="faq editorial"');
  });
});
