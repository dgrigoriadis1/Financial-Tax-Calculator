import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// Screen readers read a live region out loud each time it changes. A whole results panel marked
// live is read again in full at every keystroke, which floods the person (tester pass leftover
// from PR 156). So only the one short line a result announces is live, read as a whole
// (aria-atomic), plus the few small status lines listed below.

const root = join(__dirname, "..");
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "node_modules" ? [] : files(p);
    return name.endsWith(".tsx") ? [p] : [];
  });
}

const tags = ["app", "components"].flatMap((d) => files(join(root, d))).flatMap((f) => {
  const src = readFileSync(f, "utf8");
  return [...src.matchAll(/<(\w+)\b[^<>]*aria-live[^<>]*>/g)].map((m) => ({
    where: `${relative(root, f)}:${src.slice(0, m.index).split("\n").length}`,
    tag: m[1],
    text: m[0],
  }));
});

/** Small status lines that are live without aria-atomic: a toast and the loading line. */
const SMALL = [/className="toast"/, /load-line/];

describe("live regions stay short", () => {
  it("finds the live regions", () => {
    expect(tags.length).toBeGreaterThan(5);
  });

  it("never marks a whole section or form as live", () => {
    expect(tags.filter((t) => ["section", "form", "fieldset", "main", "ul", "ol", "table"].includes(t.tag)).map((t) => t.where)).toEqual([]);
  });

  it("reads each result line as a whole (aria-atomic), apart from the small status lines", () => {
    expect(tags.filter((t) => !/aria-atomic/.test(t.text) && !SMALL.some((re) => re.test(t.text))).map((t) => `${t.where} ${t.text}`)).toEqual([]);
  });
});
