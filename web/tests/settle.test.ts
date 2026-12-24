import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SETTLE_RANGE, settleAngle } from "@/lib/ui/settle";

describe("design step 20: the opening phone and stack settle flat as you scroll", () => {
  it("starts at its tilt, settles in step with the scroll, and is flat past the range", () => {
    expect(settleAngle(3, 0)).toBe(3);
    expect(settleAngle(6, SETTLE_RANGE / 2)).toBeCloseTo(3);
    expect(settleAngle(3, SETTLE_RANGE)).toBe(0);
    expect(settleAngle(3, SETTLE_RANGE * 3)).toBe(0);
  });

  it("draws the starting tilt in CSS, so the first paint never jumps, and none with Reduce motion", () => {
    const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");
    expect(css).toMatch(/--tilt-phone: 3;/);
    expect(css).toMatch(/--tilt-stack: 6;/);
    expect(css).toMatch(/\.opening-device \{ rotate: calc\(var\(--settle, var\(--tilt-phone\)\) \* 1deg\); \}/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ \.opening-device, \.hero-stack \{ rotate: none; \} \}/);
  });
});
