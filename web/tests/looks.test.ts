import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { BG, WASH, contrast, DEFAULT_LOOK, isLookId, LOOK_IDS, lookExtraVars, lookPairs, LOOKS, looksCss, mix, nameOnLayers, over } from "../lib/ui/looks";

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

  it("Stack Glass matches the design hand-off (tokens.css, Dec 21)", () => {
    expect(LOOKS.glass).toMatchObject({
      base: "#ECEBF0", ink: "#141414", muted: "#4A4A47", line: "#D2D2D9", accent: "#141414", onAccent: "#FFFFFF",
      good: "#2E6B3C", surface: "rgba(255,255,255,0.62)", sheet: "#F6F5F9", radius: 18,
      cardBorder: "1px solid rgba(255,255,255,0.9)", cardShadow: "0 10px 30px rgba(40,30,80,0.10)",
      barShadow: "inset 0 1px 0 rgba(255,255,255,0.9), 0 12px 34px rgba(40,30,80,0.08)",
    });
    // Design step 15's colour fade: violet from the top (breathing), teal from the bottom; no lines (Dimitri, Dec 23).
    expect(LOOKS.glass.pageBg).toBe("linear-gradient(0deg, rgba(110,215,225,0.192) 0%, transparent 38%), #ECEBF0");
    expect(LOOKS.glass.pageWash).toBe("linear-gradient(180deg, rgba(170,150,255,0.24) 0%, transparent 42%)");
    // Layer 1 is rgba(170,150,255,0.55) laid over #ECEBF0.
    expect(LOOKS.glass.layers[0]).toBe(over("rgba(170,150,255,0.55)", "#ECEBF0"));
    const v = lookExtraVars(LOOKS.glass);
    expect(v).toMatchObject({ "--radius": "18px", "--num": "#141414", "--on-accent": "#FFFFFF", "--logo-top": "#17171A" });
  });

  it("Stack Liquid, the first screen, takes the hand-off's glass cards", () => {
    expect(LOOKS.liquid).toMatchObject({ surface: "rgba(255,255,255,0.13)", radius: 30, sheet: "#1D1838" });
    expect(lookExtraVars(LOOKS.liquid)["--logo-top"]).toBe("#FFFFFF");
    expect(lookExtraVars(LOOKS.liquid)["--num"]).toBe("#FFFFFF");
  });

  for (const id of LOOK_IDS) {
    it(`${id}: five stack layers, never two of the same, even past five`, () => {
      const l = LOOKS[id];
      expect(l.layers).toHaveLength(5);
      expect(l.layerEdges).toHaveLength(5);
      const all = [...l.layers, ...l.layers.map((c) => mix(c, l.card, 0.65))];
      expect(new Set(all).size).toBe(10);
    });
  }

  it("the logo's top bar is white wherever the top bar of the page is dark", () => {
    for (const id of LOOK_IDS) {
      const top = lookExtraVars(LOOKS[id])["--logo-top"];
      expect(contrast(top, LOOKS[id].headerBg)).toBeGreaterThanOrEqual(3);
    }
    expect(lookExtraVars(LOOKS.classic)["--logo-top"]).toBe("#FFFFFF");
    expect(lookExtraVars(LOOKS.ice)["--logo-top"]).toBe("#17171A");
  });

  it("the red name on a stack layer stays red-ish and reads at 4.5:1 on every layer", () => {
    for (const id of LOOK_IDS) {
      const l = LOOKS[id];
      const name = nameOnLayers(l);
      expect(lookExtraVars(l)["--name-on-layer"]).toBe(name);
      for (const c of [...l.layers, ...l.layers.map((x) => mix(x, l.card, 0.65))]) expect(contrast(name, c)).toBeGreaterThanOrEqual(4.5);
    }
    // Where the red already reads, it is left as it is.
    expect(nameOnLayers({ ...LOOKS.glass, layers: ["#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"] })).toBe(LOOKS.glass.warn.toUpperCase());
  });

  it("lays see-through colours over the page like the browser", () => {
    expect(over("rgba(255,255,255,0.5)", "#000000")).toBe("#808080");
    expect(over("#123456", "#FFFFFF")).toBe("#123456");
    expect(mix("#FFFFFF", "#000000", 0.25)).toBe("#404040");
    expect(() => over("red", "#FFFFFF")).toThrow();
  });

  it("contrast matches known values", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrast("#FFFFFF", "#FFFFFF")).toBe(1);
  });

  it("writes a CSS block per look", () => {
    const css = looksCss();
    for (const id of LOOK_IDS) expect(css).toContain(`[data-look="${id}"]`);
    expect(css).toContain("--layer-5-edge:");
    expect(css).toContain("--logo-top:");
    expect(css).not.toMatch(/[<>]/);
    expect(isLookId("ember")).toBe(true);
    expect(isLookId("matchday")).toBe(true);
    expect(isLookId("bold")).toBe(false);
  });
});

// Dimitri, Dec 22: the backgrounds in the app follow the design (motifs and the ElevenLabs paintings),
// and Stack Liquid keeps its soft coloured light, the only look that does.
describe("look backgrounds follow the design pack", () => {
  const files = readdirSync(join(__dirname, "../public/looks"));
  it("no look has a line pattern: the main looks and Garden fade from their own colours, the fun looks keep their paintings", () => {
    expect(files.filter((f) => f.endsWith(".svg"))).toEqual([]);
    for (const id of LOOK_IDS) expect(LOOKS[id].pageBg ?? "").not.toMatch(/\.svg/);
    for (const id of ["glass", "ice", "liquid", "night", "ember", "garden"] as const) {
      expect(LOOKS[id].pageBg).toContain(BG[id]);
      expect(BG[id]).toMatch(/^linear-gradient\(0deg, rgba\(.*\) 0%, transparent 38%\)/);
      expect(LOOKS[id].pageWash).toBe(WASH[id]);
      expect(WASH[id]).toMatch(/^linear-gradient\(180deg, rgba\(.*\) 0%, transparent 42%\)$/);
    }
    for (const id of ["classic", "transit", "matchday", "arcade", "skyline", "hockey", "library", "spree", "cabane"] as const) expect(LOOKS[id].pageWash).toBeUndefined();
    for (const id of ["transit", "matchday", "arcade", "skyline", "hockey", "library", "spree", "cabane"] as const) {
      expect(LOOKS[id].pageBg).toContain(BG[id]);
      expect(files).toContain(`paint-${id}.webp`);
    }
    expect(LOOKS.classic.pageBg).toBeUndefined();
  });
  it("each background carries the look's own page colour, so text contrast holds where the image fades", () => {
    for (const id of LOOK_IDS) {
      const bg = LOOKS[id].pageBg;
      if (bg) expect(bg.toUpperCase()).toContain(LOOKS[id].base.toUpperCase());
    }
  });
  it("only Stack Liquid keeps a soft coloured light (radial gradient) behind the page", () => {
    expect(LOOK_IDS.filter((id) => /radial-gradient/.test(LOOKS[id].pageBg ?? ""))).toEqual(["liquid"]);
  });
});
