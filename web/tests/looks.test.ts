import { describe, expect, it } from "vitest";
import { contrast, DEFAULT_LOOK, isLookId, LOOK_IDS, lookPairs, LOOKS, looksCss } from "../lib/ui/looks";

describe("looks", () => {
  it("Stack Glass is the default and it's light (Dimitri, Dec 19)", () => {
    expect(DEFAULT_LOOK).toBe("glass");
    expect(LOOKS[DEFAULT_LOOK].dark).toBe(false);
  });

  it("matches the design team's colours for the Stack looks", () => {
    expect(LOOKS.glass).toMatchObject({ base: "#ECEBF0", card: "#FFFFFF", ink: "#141414", muted: "#4A4A47" });
    expect(LOOKS.ember).toMatchObject({ base: "#1C0F0A", card: "#2C1A12", ink: "#FFF4EC", accent: "#FFB25A" });
    expect(LOOKS.liquid).toMatchObject({ base: "#1A1033", card: "#2A2148", ink: "#FFFFFF" });
  });

  for (const id of LOOK_IDS) {
    it(`${id}: every text and edge pair passes WCAG AA`, () => {
      const fails = lookPairs(LOOKS[id]).filter(([, f, b, min]) => contrast(f, b) < min).map(([n]) => n);
      expect(fails).toEqual([]);
    });
  }

  it("contrast matches known values", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrast("#FFFFFF", "#FFFFFF")).toBe(1);
  });

  it("writes a CSS block per look", () => {
    const css = looksCss();
    for (const id of LOOK_IDS) expect(css).toContain(`[data-look="${id}"]`);
    expect(css).not.toMatch(/[<>]/);
    expect(isLookId("ember")).toBe(true);
    expect(isLookId("matchday")).toBe(true);
    expect(isLookId("bold")).toBe(false);
  });
});
