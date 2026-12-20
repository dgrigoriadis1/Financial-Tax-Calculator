import { describe, expect, it } from "vitest";
import { failingPairs, generateLook, hsl, lookVars, SAFE_VARS } from "../lib/ui/colourwheel";

describe("colour wheel", () => {
  it("converts HSL like the browser does", () => {
    expect(hsl(0, 100, 50)).toBe("#FF0000");
    expect(hsl(120, 100, 25)).toBe("#008000");
    expect(hsl(0, 0, 100)).toBe("#FFFFFF");
  });

  for (const dark of [false, true]) {
    it(`every hue passes WCAG AA in ${dark ? "dark" : "light"}`, () => {
      const fails: string[] = [];
      for (let h = 0; h < 360; h += 5) {
        const f = failingPairs(generateLook(h, dark));
        if (f.length) fails.push(`${h}: ${f.join(", ")}`);
      }
      expect(fails).toEqual([]);
    });
  }

  it("light looks have white cards, dark looks are dark", () => {
    expect(generateLook(205, false)).toMatchObject({ dark: false, card: "#FFFFFF" });
    expect(generateLook(18, true).dark).toBe(true);
  });

  it("writes only colour variables, which the page's check accepts", () => {
    const v = lookVars(generateLook(150, false));
    expect(SAFE_VARS.test(v)).toBe(true);
    expect(SAFE_VARS.test("--ink:#000000;background:url(x)")).toBe(false);
    expect(SAFE_VARS.test("--ink:red")).toBe(false);
  });
});
