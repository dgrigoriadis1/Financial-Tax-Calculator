import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { STORY_FOLD, STORY_LAYERS, layerSpan } from "@/components/opening/StackStory";
import { dictionaries } from "@/lib/i18n/dictionaries";

describe("design step 19, moment 1: the website's stack story", () => {
  it("folds the logo first, then lands the five layers one after another, bottom first, to the end of the scroll", () => {
    expect(STORY_LAYERS).toEqual(["check", "payday", "budget", "cards", "goals"]);
    expect(layerSpan(0)[0]).toBe(STORY_FOLD);
    for (let i = 1; i < STORY_LAYERS.length; i++) expect(layerSpan(i)[0]).toBeCloseTo(layerSpan(i - 1)[1]);
    expect(layerSpan(STORY_LAYERS.length - 1)[1]).toBeCloseTo(1);
  });

  it("has a label and a line for every layer in both languages", () => {
    for (const locale of ["en", "fr"] as const) {
      const d = dictionaries[locale];
      for (const id of STORY_LAYERS) {
        expect(d.opening.layers[id].name.length, `${locale} ${id}`).toBeGreaterThan(0);
        expect(d.home.storyLines[id].length, `${locale} ${id}`).toBeGreaterThan(0);
      }
    }
  });

  it("only pins and scrubs once the page runs, and clips the layers so nothing scrolls sideways", () => {
    const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");
    expect(css).toMatch(/\.stack-story\[data-scrub\] \.stack-story-pin \{ position: sticky; top: 0; height: 100svh; overflow: clip; \}/);
    expect(css).not.toMatch(/\.stack-story \{[^}]*height:/);
  });
});
