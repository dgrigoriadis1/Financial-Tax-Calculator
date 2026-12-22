import { describe, expect, it } from "vitest";
import { BLOCK_FRAME, BRAND_NAME, faceFill, LOCKUP, frameWeights, LOGO_FRAMES, LOGO_INK, LOGO_INK_ON_DARK, logoInkFor, morphProgress, MORPH_DISTANCE, restOpacity, shade } from "../lib/ui/brand";
import { contrast } from "../lib/ui/looks";

describe("logo", () => {
  it("is the name, once", () => {
    expect(BRAND_NAME).toBe("Anna");
  });

  it("has the hand-off's four frames: the stacked A, two in-betweens, the block", () => {
    expect(LOGO_FRAMES).toHaveLength(4);
    expect(LOGO_FRAMES[0].rects).toHaveLength(6);
    expect(LOGO_FRAMES[0].faces).toHaveLength(0);
    expect(LOGO_FRAMES[1].faces).toHaveLength(18);
    expect(LOGO_FRAMES[2].faces).toHaveLength(18);
    expect(BLOCK_FRAME.faces).toHaveLength(15);
    // Every layer in every frame, bottom (0) to top bar (4).
    for (const f of LOGO_FRAMES) {
      const layers = new Set([...f.rects.map((r) => r[4]), ...f.faces.map((x) => x[1])]);
      expect([...layers].sort()).toEqual([0, 1, 2, 3, 4]);
    }
  });

  it("follows the scroll and comes back on the way up", () => {
    expect(morphProgress(0)).toBe(0);
    expect(morphProgress(-50)).toBe(0);
    expect(morphProgress(MORPH_DISTANCE / 2)).toBe(0.5);
    expect(morphProgress(MORPH_DISTANCE * 5)).toBe(1);
    expect(morphProgress(Number.NaN)).toBe(0);
  });

  it("crosses neighbouring frames so the weights always add up to one", () => {
    expect(frameWeights(0)).toEqual([1, 0, 0, 0]);
    expect(frameWeights(1)).toEqual([0, 0, 0, 1]);
    for (const p of [0.1, 0.25, 0.5, 0.77, 0.9]) {
      const w = frameWeights(p);
      expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
      expect(w.filter((x) => x > 0).length).toBeLessThanOrEqual(2);
    }
    expect(frameWeights(1 / 3)[1]).toBeCloseTo(1, 10);
  });

  it("fades the rest of the name over the first step, so the block stands alone", () => {
    expect(restOpacity(0)).toBe(1);
    expect(restOpacity(1 / 6)).toBeCloseTo(0.5, 10);
    expect(restOpacity(1 / 3)).toBe(0);
    expect(restOpacity(1)).toBe(0);
  });

  it("keeps the logo colours fixed and only changes the top bar", () => {
    const f = LOGO_FRAMES[3];
    expect(faceFill(f, 0, 0, LOGO_INK)).toBe("#8E7BF0");
    expect(faceFill(f, 0, 1, LOGO_INK_ON_DARK)).toBe("#6658AC");
    expect(faceFill(f, 4, 0, LOGO_INK_ON_DARK)).toBe("#FFFFFF");
    // The hand-off's on-dark block: white top bar with #B7B7B7 sides.
    expect(faceFill(f, 4, 1, LOGO_INK_ON_DARK)).toBe("#B7B7B7");
    expect(faceFill(f, 4, 2, "var(--logo-top)")).toBe("color-mix(in srgb, var(--logo-top) 72%, #000)");
    expect(shade("#8E7BF0", 0.72)).toBe("#6658AC");
    expect(shade("#17171A", 0.9)).toBe("#141417");
  });

  it("uses the dark top bar on light top bars and the white one on dark ones", () => {
    expect(logoInkFor(contrast, "#FFFFFF")).toBe(LOGO_INK);
    expect(logoInkFor(contrast, "#1B3A2D")).toBe(LOGO_INK_ON_DARK);
    expect(logoInkFor(contrast, "#2A2148")).toBe(LOGO_INK_ON_DARK);
  });

  // Dimitri, Dec 21, 2026: "the bottom of the logo should be aligned to the bottom of the letters when it spells out Anna".
  it("sits the stacked A's bottom bars on the baseline of the letters, in one drawing (hand-off name-lockup.svg)", () => {
    const [x, y, w, h] = LOCKUP.aBox;
    // Frame 0 is drawn at its own coordinates, so its bars keep the hand-off's numbers.
    expect(LOGO_FRAMES[0].viewBox).toBe(`${x} ${y} ${w} ${h}`);
    const bottoms = LOGO_FRAMES[0].rects.map(([, ry, , rh]) => ry + rh);
    expect(Math.max(...bottoms)).toBe(LOCKUP.baseline);
    // The two feet are the bottom layer and both end on the baseline.
    expect(LOGO_FRAMES[0].rects.filter(([, ry, , rh]) => ry + rh === LOCKUP.baseline).map((r) => r[4])).toEqual([0, 0]);
    // The drawing ends at the baseline (viewBox 0 18 318 97), as in the hand-off file.
    const [, vy, , vh] = LOCKUP.viewBox.split(" ").map(Number);
    expect(vy + vh).toBe(LOCKUP.baseline);
    // The letters start after the A's right foot.
    expect(LOCKUP.textX).toBeGreaterThan(Math.max(...LOGO_FRAMES[0].rects.map(([rx, , rw]) => rx + rw)));
  });
});
