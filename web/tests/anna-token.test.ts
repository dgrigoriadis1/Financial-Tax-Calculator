import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "../lib/i18n/dictionaries";

/**
 * Copy with the {anna} token must go through <RichText>, which turns it into
 * the app's name. Shown raw, the page reads "What {anna} found" (Dec 18).
 * This scans every page and component for a dictionary string that holds the
 * token and is rendered on a line without RichText.
 */
const root = new URL("..", import.meta.url).pathname;

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "node_modules" ? [] : tsxFiles(p);
    return p.endsWith(".tsx") ? [p] : [];
  });
}

const withToken: [string, string][] = [];
for (const [section, value] of Object.entries(en)) {
  if (value && typeof value === "object") {
    for (const [key, text] of Object.entries(value as Record<string, unknown>)) {
      if (typeof text === "string" && text.includes("{anna}")) withToken.push([section, key]);
    }
  }
}

describe("the {anna} token", () => {
  it("is in some strings (so this test checks something)", () => {
    expect(withToken.length).toBeGreaterThan(10);
  });

  it("is never shown raw on a page", () => {
    const problems: string[] = [];
    for (const file of [...tsxFiles(join(root, "app")), ...tsxFiles(join(root, "components"))]) {
      const src = readFileSync(file, "utf8");
      const aliases = [...src.matchAll(/const (\w+) = t\.(\w+);/g)].map((m) => [m[1], m[2]] as const);
      src.split("\n").forEach((line, i) => {
        // RichText renders the token; setError stores text that the error line renders through RichText;
        // <Figure line=...> renders its sentence through RichText (components/Figure.tsx).
        if (/RichText|text=|setError\(|<Figure /.test(line)) return;
        for (const [section, key] of withToken) {
          const names = [`t\\.${section}`, ...aliases.filter(([, s]) => s === section).map(([a]) => a)];
          if (names.some((n) => new RegExp(`\\b${n}\\.${key}\\b`).test(line))) {
            problems.push(`${file.replace(root, "")}:${i + 1} ${section}.${key}`);
          }
        }
      });
    }
    expect(problems).toEqual([]);
  });
});
