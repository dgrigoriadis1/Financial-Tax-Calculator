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

  it("builds five different stack layers, 40 degrees either side of the pick, and the logo's top bar", () => {
    for (const dark of [false, true]) {
      const l = generateLook(150, dark);
      expect(l.layers).toHaveLength(5);
      expect(new Set(l.layers).size).toBe(5);
      expect(l.layerEdges).toHaveLength(5);
      const v = lookVars(l);
      expect(v).toContain(`--layer-1:${l.layers[0]}`);
      expect(v).toContain(`--layer-5-edge:${l.layerEdges[4]}`);
      expect(v).toContain(`--logo-top:${dark ? "#FFFFFF" : "#17171A"}`);
      expect(SAFE_VARS.test(v)).toBe(true);
    }
    expect(SAFE_VARS.test("--layer-1:#000000;--x:url(y)")).toBe(false);
    expect(SAFE_VARS.test("--1x:#000000")).toBe(false);
  });
});
