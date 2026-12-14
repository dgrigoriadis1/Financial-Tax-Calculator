import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// WCAG 2.1 AA: 4.5:1 for normal text, 3:1 for large text (the logo) and for
// form field edges and focus outlines. Checked on the colour tokens, since the
// page scan (scripts/a11y.mjs) can't measure colour without a browser.
const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const token = (name: string) => {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`token --${name} not found`);
  return m[1];
};
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("colour contrast", () => {
  const backgrounds = ["cream", "card"].map(token);
  it.each(["ink", "muted", "forest", "anna-red-text", "gold-text"])("%s text is readable on cream and cards", (name) => {
    for (const bg of backgrounds) expect(ratio(token(name), bg)).toBeGreaterThanOrEqual(4.5);
  });
  it("header text and the logo are readable on forest", () => {
    expect(ratio(token("cream"), token("forest"))).toBeGreaterThanOrEqual(4.5);
    expect(ratio(token("gold"), token("forest"))).toBeGreaterThanOrEqual(4.5);
    expect(ratio(token("anna-red"), token("forest"))).toBeGreaterThanOrEqual(3);
  });
  it("form fields and focus outlines stand out", () => {
    expect(ratio(token("field-border"), "#ffffff")).toBeGreaterThanOrEqual(3);
    for (const bg of [...backgrounds, "#ffffff"]) expect(ratio(token("focus"), bg)).toBeGreaterThanOrEqual(3);
  });
  it("small text never uses the lighter brand shades", () => {
    expect(css).toMatch(/\.anna \{ color: var\(--anna-red-text\)/);
    expect(css).toMatch(/\.error \{ color: var\(--anna-red-text\)/);
    expect(css).not.toMatch(/\.eyebrow[^}]*var\(--gold\)/);
  });
});
