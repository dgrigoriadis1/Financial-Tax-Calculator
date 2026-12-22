import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// One table style (tester pass leftover from PR 156): figures sit right-aligned in the number
// font, so columns of amounts line up. The style is in app/globals.css (td.num, th.num); this
// test fails when a table cell that shows an amount or a rate leaves the class off.

const root = join(__dirname, "..");
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "node_modules" ? [] : files(p);
    return name.endsWith(".tsx") ? [p] : [];
  });
}

const cells = ["app", "components"].flatMap((d) => files(join(root, d))).flatMap((f) => {
  const src = readFileSync(f, "utf8");
  return [...src.matchAll(/<td\b([^>]*)>\s*\{(?:[^{}]*\?\s*(?:""|<strong>)\s*:\s*)?\{?(money|signed|pct|units)\(/g)].map((m) => ({
    where: `${relative(root, f)}:${src.slice(0, m.index).split("\n").length}`,
    attrs: m[1],
  }));
});

describe("table figures", () => {
  it("finds the figure cells", () => {
    expect(cells.length).toBeGreaterThan(15);
  });
  it("every cell with an amount, rate or count of units is right-aligned with tabular digits (className num)", () => {
    expect(cells.filter((c) => !/num/.test(c.attrs)).map((c) => c.where)).toEqual([]);
  });
  it("the shared table rule sets header weight, 1px row lines and the number cell style", () => {
    const css = readFileSync(join(root, "app/globals.css"), "utf8");
    expect(css).toMatch(/thead th \{[^}]*font-weight: var\(--weight-semibold\)/);
    expect(css).toMatch(/th, td \{[^}]*border-bottom: 1px solid var\(--line\)/);
    expect(css).toMatch(/td\.num, th\.num \{[^}]*text-align: right;[^}]*font-family: var\(--font-num\)/);
  });
});
