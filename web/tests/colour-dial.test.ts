// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { act, render } from "./helpers/render";
import { en, fr } from "../lib/i18n/dictionaries";
import { ColourDial } from "../components/ColourDial";
import { DEAD_ZONE, HUE_MAX, KNOB_RADIUS, angleToHue, hueAfterKey, hueName, hueToKnobPosition, normaliseHue, pointToHue } from "../lib/ui/colour-dial";

// The round colour dial (design step 17: "Colour wheel: conic dial with a white 28 px knob"; Dimitri, Dec 19:
// "ideally a colour wheel"). The geometry is pure; the CSS checks follow tests/ui-details.test.ts.

const root = join(__dirname, "..");
const css = readFileSync(join(root, "app/globals.css"), "utf8");
const reduce = css.slice(css.lastIndexOf("@media (prefers-reduced-motion: reduce) {"));
const tokens = css.split("/* @end-tokens")[0];

describe("angle to hue", () => {
  it("reads clockwise from red at the top, as conic-gradient draws it", () => {
    expect(angleToHue(0, -10)).toBe(0);
    expect(angleToHue(10, 0)).toBe(90);
    expect(angleToHue(0, 10)).toBe(180);
    expect(angleToHue(-10, 0)).toBe(270);
    expect(angleToHue(10, -10)).toBe(45);
    expect(angleToHue(-10, -10)).toBe(315);
  });
  it("never gives 360, and has no answer at the very middle", () => {
    expect(angleToHue(-0.001, -100)).toBe(0);
    expect(angleToHue(0, 0)).toBeNull();
    expect(angleToHue(Number.NaN, 1)).toBeNull();
  });
  it("reads a pointer against the dial's box, and ignores a press in its still middle", () => {
    const box = { left: 100, top: 200, width: 160, height: 160 };
    expect(pointToHue(180, 210, box)).toBe(0);
    expect(pointToHue(250, 280, box)).toBe(90);
    expect(pointToHue(180, 280 + 160 * DEAD_ZONE - 1, box)).toBeNull();
    expect(pointToHue(180, 280, { ...box, width: 0, height: 0 })).toBeNull();
  });
  it("keeps every hue whole and in range", () => {
    expect(normaliseHue(360)).toBe(0);
    expect(normaliseHue(-1)).toBe(359);
    expect(normaliseHue(725.4)).toBe(5);
  });
});

describe("hue to knob position", () => {
  const r = KNOB_RADIUS * 100;
  it("puts the knob on the ring's middle line", () => {
    expect(hueToKnobPosition(0)).toEqual({ x: 50, y: 50 - Math.round(r * 100) / 100 });
    expect(hueToKnobPosition(90)).toEqual({ x: 50 + Math.round(r * 100) / 100, y: 50 });
    expect(hueToKnobPosition(180)).toEqual({ x: 50, y: 50 + Math.round(r * 100) / 100 });
    expect(hueToKnobPosition(270)).toEqual({ x: 50 - Math.round(r * 100) / 100, y: 50 });
  });
  it("matches the 160 px dial with a 28 px ring", () => {
    expect(KNOB_RADIUS).toBeCloseTo((160 / 2 - 28 / 2) / 160);
  });
  it("round-trips: the hue under the knob is the hue it was put at", () => {
    for (let h = 0; h <= HUE_MAX; h += 7) {
      const { x, y } = hueToKnobPosition(h);
      expect(angleToHue(x - 50, y - 50)).toBe(h);
    }
  });
});

describe("keys and names", () => {
  it("arrows step 1, Page keys 10, Home and End go to the ends, and other keys do nothing", () => {
    expect(hueAfterKey(200, "ArrowRight")).toBe(201);
    expect(hueAfterKey(200, "ArrowUp")).toBe(201);
    expect(hueAfterKey(200, "ArrowLeft")).toBe(199);
    expect(hueAfterKey(200, "ArrowDown")).toBe(199);
    expect(hueAfterKey(200, "PageUp")).toBe(210);
    expect(hueAfterKey(200, "PageDown")).toBe(190);
    expect(hueAfterKey(355, "PageUp")).toBe(359);
    expect(hueAfterKey(4, "PageDown")).toBe(0);
    expect(hueAfterKey(200, "Home")).toBe(0);
    expect(hueAfterKey(200, "End")).toBe(359);
    expect(hueAfterKey(200, "Tab")).toBeNull();
  });
  it("names each hue in plain words, in English and French", () => {
    expect([0, 30, 60, 120, 180, 220, 275, 320, 359].map(hueName)).toEqual(["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "red"]);
    for (const d of [en, fr]) for (const k of ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"] as const) expect(d.looks.hueNames[k]).toBeTruthy();
  });
});

describe("the dial", () => {
  it("keeps the range input as the named slider, with its value read out as a colour", () => {
    const onChange = vi.fn();
    const r = render(ColourDial, { t: en, hue: 205, onChange });
    const input = r.container.querySelector<HTMLInputElement>('input[type="range"].hue-slider')!;
    expect(input).toBeTruthy();
    expect(input.min).toBe("0");
    expect(input.max).toBe("359");
    expect(input.value).toBe("205");
    expect(input.getAttribute("aria-valuetext")).toBe("Blue, 205 degrees");
    const label = r.container.querySelector("label");
    expect(label?.htmlFor).toBe(input.id);
    expect(label?.textContent).toBe(en.looks.colour);
    act(() => { input.dispatchEvent(new KeyboardEvent("keydown", { key: "PageUp", bubbles: true })); });
    expect(onChange).toHaveBeenLastCalledWith(215);
    act(() => { input.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true })); });
    expect(onChange).toHaveBeenLastCalledWith(0);
    r.unmount();
  });
  it("puts the knob where the hue is, and draws the ring and knob out of the reading order", () => {
    const r = render(ColourDial, { t: fr, hue: 60, onChange: () => undefined });
    const dial = r.container.querySelector<HTMLElement>(".colour-dial")!;
    expect(dial.style.getPropertyValue("--knob-x")).toBe(`${hueToKnobPosition(60).x}%`);
    expect(dial.style.getPropertyValue("--knob-y")).toBe(`${hueToKnobPosition(60).y}%`);
    for (const s of [".colour-dial-ring", ".colour-dial-knob"]) expect(r.container.querySelector(s)?.getAttribute("aria-hidden")).toBe("true");
    expect(r.container.querySelector("input")?.getAttribute("aria-valuetext")).toBe("Jaune, 60 degrés");
    r.unmount();
  });
});

describe("the dial's CSS", () => {
  it("is 160 px with a 28 px ring, in the tokens", () => {
    expect(tokens).toMatch(/--dial-size: 160px;/);
    expect(tokens).toMatch(/--dial-ring: 28px;/);
    expect(css).toMatch(/\.colour-dial \{[^}]*width: var\(--dial-size\); max-width: 100%; aspect-ratio: 1; touch-action: none;/);
  });
  it("has a white 28 px knob in every style, from the Tactile knob tokens", () => {
    expect(css).toMatch(/\.colour-dial-knob \{[^}]*width: var\(--tactile-knob\); height: var\(--tactile-knob\);[^}]*background: var\(--tactile-knob-bg\); box-shadow: var\(--tactile-knob-shadow\);/);
    expect(css).not.toMatch(/\[data-style="tactile"\] \.hue-slider/);
    expect(css).toMatch(/\[data-style="bold"\] \.colour-dial-knob \{ border: var\(--line-bold\) solid var\(--ink\); box-shadow: none; \}/);
  });
  it("keeps the range input over the dial, unseen, so pointer presses reach the dial", () => {
    expect(css).toMatch(/\.hue-slider \{ position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; padding: 0; opacity: 0; pointer-events: none; \}/);
  });
  it("shows the focus ring on the knob when the slider has keyboard focus", () => {
    expect(css).toMatch(/\.colour-dial:has\(\.hue-slider:focus-visible\) \.colour-dial-knob \{ outline: var\(--focus-width\) solid var\(--focus\); outline-offset: var\(--focus-offset\); \}/);
  });
  it("eases the knob on a tap or key, follows a drag at once, and jumps under Reduce Motion", () => {
    expect(css).toMatch(/\.colour-dial-knob \{[^}]*transition: left var\(--dur-press\) var\(--ease\), top var\(--dur-press\) var\(--ease\);/);
    expect(css).toMatch(/\.colour-dial\[data-dragging\] \.colour-dial-knob \{ transition: none; \}/);
    expect(reduce).toMatch(/\.colour-dial-knob \{ transition: none; \}/);
  });
  it("draws only the ring's hues itself; the ring is cut from a disc with a mask, no lines", () => {
    const rule = css.slice(css.indexOf(".colour-dial-ring {"), css.indexOf("}", css.indexOf(".colour-dial-ring {")));
    expect(rule).toMatch(/mask: radial-gradient\(closest-side, transparent calc\(100% - var\(--dial-ring\)\)/);
    expect(rule).not.toMatch(/#[0-9a-f]{3,8}\b|hsl\(/i);
    expect(readFileSync(join(root, "components/ColourDial.tsx"), "utf8")).toMatch(/conic-gradient\(from 0deg/);
  });
});
