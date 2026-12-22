import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { en, fr } from "../lib/i18n/dictionaries";
import { ICON_NAMES } from "../components/Icon";
import { humanDate, withHumanDates } from "../lib/ui/dates";

// The 18 checks so Anna doesn't look AI-made (docs/design/system.md, backlog item 25), from
// Dimitri's Dec 21, 2026 reel: "Design hacks that should be used let me know which ones we have
// and which ones we should add". These are the checks a test can hold in place; the browser tests
// (e2e/craft.spec.ts) cover the ones that need a real page.

const root = join(__dirname, "..");
const rel = (f: string) => relative(root, f);
function files(dir: string, ext: RegExp): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "node_modules" ? [] : files(p, ext);
    return ext.test(name) ? [p] : [];
  });
}
const tsx = [...files(join(root, "app"), /\.tsx$/), ...files(join(root, "components"), /\.tsx$/)].map((f) => ({ f: rel(f), src: readFileSync(f, "utf8") }));
const css = readFileSync(join(root, "app/globals.css"), "utf8");
const get = (o: unknown, path: string[]): unknown => path.reduce<unknown>((a, k) => (a && typeof a === "object" ? (a as Record<string, unknown>)[k] : undefined), o);

describe("check 2: one icon set", () => {
  it("no text arrows, dingbats, braille dots or emoji standing in for an icon", () => {
    const glyph = /[\u2190-\u21FF\u2700-\u27BF\u2800-\u28FF\u2600-\u26FF\u2713\u2714\u22EE\u2630\u25B2-\u25BF]|\p{Extended_Pictographic}/u;
    expect(tsx.filter((x) => glyph.test(x.src.replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, ""))).map((x) => x.f)).toEqual([]);
  });

  it("every drawn icon comes from components/Icon.tsx (the logo and the net worth chart aside)", () => {
    const own = ["components/Icon.tsx", "components/BrandMark.tsx", "app/net-worth/WorthChart.tsx"];
    expect(tsx.filter((x) => /<svg\b/.test(x.src) && !own.includes(x.f)).map((x) => x.f)).toEqual([]);
  });

  it("is one line set on one grid, and pages use it", () => {
    const icon = readFileSync(join(root, "components/Icon.tsx"), "utf8");
    expect(icon).toMatch(/viewBox="0 0 24 24"/);
    expect(icon).toMatch(/strokeWidth=\{1\.75\}/);
    expect(icon).toMatch(/fill="none"/);
    expect(ICON_NAMES.length).toBeGreaterThan(10);
    expect(tsx.filter((x) => /<Icon(Swap)?\b/.test(x.src)).length).toBeGreaterThan(4);
  });
});

describe("check 5: one-line titles", () => {
  it("every stack's title is short enough for one line on a phone (22 characters at most)", () => {
    for (const d of [en, fr]) {
      const titles = [...Object.values(d.stacks.names), d.dash.foundTitle, d.dash.payTitle, d.dash.monthTitle, d.dash.profileTitle, d.dash.goalsTitle, d.dash.roomTitle, d.worth.dashTitle, d.next.dashTitle, d.rate.dashTitle];
      const long = titles.map((s) => s.split("{anna}").join("Anna")).filter((s) => s.length > 22);
      expect(long).toEqual([]);
    }
  });

  it("stack titles stay on one line, and page titles balance their lines", () => {
    expect(css).toMatch(/\.stack > h3 \{[^}]*white-space: nowrap[^}]*text-overflow: ellipsis/);
    expect(css).toMatch(/h1 \{ text-wrap: balance; \}/);
  });
});

describe("check 6: short labels", () => {
  // Buttons whose label is one dictionary string: one to three words, not counting small words
  // like "the", "your" or "de", in English and French.
  const SMALL = new Set("the a an to your my of for in on and or with de la le les à votre vos mon ma mes du des un une et ou pour au aux en avec sur".split(" "));
  const words = (s: string) =>
    s.split("{anna}").join("Anna").replace(/\{[^}]+\}/g, "X").replace(/\b[dl]'/gi, " ").replace(/[()?.,:!]/g, " ").trim().split(/\s+/).filter((w) => w && !SMALL.has(w.toLowerCase())).length;

  const labels = tsx.flatMap(({ f, src }) => {
    const alias: Record<string, string[]> = { t: [] };
    for (const m of src.matchAll(/const (\w+) = (\w+)\.([\w.]+);/g)) if (alias[m[2]]) alias[m[1]] = [...alias[m[2]], ...m[3].split(".")];
    return [...src.matchAll(/<(button\b[^<>]*|(?:Link|a)\b[^<>]*className="[^"]*\bbtn\b[^"]*"[^<>]*)>\s*\{([\w.]+)\}\s*<\//g)].flatMap((m) => {
      const [head, ...rest] = m[2].split(".");
      return alias[head] ? [{ where: f, path: [...alias[head], ...rest] }] : [];
    });
  });

  it("finds the buttons", () => expect(labels.length).toBeGreaterThan(20));

  it("every button label is one to three words", () => {
    const long = labels.flatMap(({ where, path }) =>
      [en, fr].flatMap((d) => {
        const s = get(d, path);
        return typeof s === "string" && words(s) > 3 ? [`${where} ${path.join(".")}: ${s}`] : [];
      }),
    );
    expect(long).toEqual([]);
  });
});

describe("check 8: fewer lines", () => {
  it("rows inside a card, the Was this useful? block and row dividers use space, not lines", () => {
    expect(css).toMatch(/\.card \.list li \{ border-bottom: 0; \}/);
    expect(css).toMatch(/\.useful \{ margin-top: var\(--space-8\); \}/);
    expect(css).not.toMatch(/\.row-divider \{[^}]*border/);
  });
});

describe("check 9: names wrap", () => {
  it("cards, their titles and list names break inside their box", () => {
    expect(css).toMatch(/\.card \{[^}]*min-width: 0;[^}]*overflow-wrap: break-word/);
    expect(css).toMatch(/\.card h2, \.card h3 \{[^}]*overflow-wrap: anywhere/);
    expect(css).toMatch(/\.list li > :first-child, [^{]*\{ overflow-wrap: anywhere; \}/);
  });
});

describe("check 11: one card", () => {
  it("no page builds a card from its own class: every card is components/Card.tsx", () => {
    const own = tsx.filter((x) => x.f !== "components/Card.tsx" && /className=\{?["`](?:card|stat)(?:\s[^"`]*)?["`]/.test(x.src));
    expect(own.map((x) => x.f)).toEqual([]);
    expect(tsx.filter((x) => /<Card\b/.test(x.src)).length).toBeGreaterThan(15);
  });

  it("one card rule in the CSS, with the small size as a variant (the old stat tile class is gone)", () => {
    expect(css).toMatch(/\n\.card \{ background: var\(--surface/);
    expect(css).toMatch(/\.card\.card-sm \{/);
    expect(css).not.toMatch(/(^|[\s,])\.stat[\s,{.]/m);
  });
});

describe("check 12: same crop", () => {
  it("pictures in a set take the card shape and crop the same way", () => {
    expect(css).toMatch(/\.card-slot-shape \{[^}]*aspect-ratio: 1\.586/);
    expect(css).toMatch(/\.card-slot img, \.card-slot-shape img \{[^}]*object-fit: cover/);
    // Any picture added later goes in a card slot, so it gets the same crop. The opening screen's poster is the
    // full-bleed background under the footage (design hand-off step 10), not a picture in a set.
    expect(tsx.filter((x) => /<(img|Image)\b/.test(x.src) && !/card-slot|opening-poster/.test(x.src)).map((x) => x.f)).toEqual([]);
  });
});

describe("check 14: keyboard-safe", () => {
  it("the page shrinks above a phone keyboard, and fields scroll into view clear of it", () => {
    expect(readFileSync(join(root, "app/layout.tsx"), "utf8")).toMatch(/interactiveWidget: "resizes-content"/);
    expect(css).toMatch(/input, select, textarea \{ scroll-margin-block:/);
  });
});

describe("check 15: grouped settings", () => {
  it("one Settings page groups your account, sign-in, notifications, display and your data", () => {
    const page = readFileSync(join(root, "app/settings/page.tsx"), "utf8");
    for (const href of ["/profile", "/profile#display", "/account", "/sign-in", "/budget#reminders", "/dashboard", "/connections", "/data"]) expect(page).toContain(`"${href}"`);
    expect(readFileSync(join(root, "components/SiteHeader.tsx"), "utf8")).toMatch(/href="\/settings"/);
    expect(readFileSync(join(root, "components/LookPicker.tsx"), "utf8")).toMatch(/<fieldset id="display">/);
    expect(existsSync(join(root, "app/settings/page.tsx"))).toBe(true);
  });
});

describe("check 16: human dates", () => {
  const today = "2026-12-22";
  it("says Today, Tomorrow and Yesterday, in both languages", () => {
    expect(humanDate("2026-12-22", "en", { today })).toBe("Today");
    expect(humanDate("2026-12-23", "en", { today })).toBe("Tomorrow");
    expect(humanDate("2026-12-21", "en", { today })).toBe("Yesterday");
    expect(humanDate("2026-12-22", "fr", { today })).toBe("Aujourd'hui");
    expect(humanDate("2026-12-23", "fr", { today, inSentence: true })).toBe("demain");
  });

  it("gives the month and day, and the year only outside this year", () => {
    expect(humanDate("2026-12-28", "en", { today })).toBe("Dec 28");
    expect(humanDate("2027-01-05", "en", { today })).toBe("Jan 5, 2027");
    expect(humanDate("2026-12-28", "fr", { today })).toMatch(/^28 déc\.?$/);
    expect(humanDate("2026-12-22", "en", { today, relative: false, withYear: true })).toBe("Dec 22, 2026");
  });

  it("turns old saved names like Ontario 2026-12-21 into human dates", () => {
    expect(withHumanDates("Ontario 2026-12-21", "en")).toBe("Ontario Dec 21, 2026");
    expect(withHumanDates("Mon plan", "fr")).toBe("Mon plan");
  });

  it("no page shows a raw ISO date or builds a saved name from one", () => {
    const raw = tsx.filter((x) => /\$\{[^}]*toISOString\(\)\.slice\(0, 10\)\}/.test(x.src) || /\{(?!t\.)[\w.]+\.(checkedOn|created_at|dueOn)\}/.test(x.src));
    expect(raw.map((x) => x.f)).toEqual([]);
  });

  it("no raw date is put into a sentence (a CHECKED_ON constant or a card's checkedOn must be formatted first)", () => {
    const raw = tsx.filter((x) => /\bdate: (?:[A-Z][A-Z0-9_]+|[\w.]+\.checkedOn)\s*[,}]/.test(x.src));
    expect(raw.map((x) => x.f)).toEqual([]);
  });

  it("day dates go through lib/ui/dates.ts (a reminder's weekday and the account page's Toronto day aside)", () => {
    const own = ["app/budget/Reminders.tsx", "app/account/page.tsx"];
    expect(tsx.filter((x) => /Intl\.DateTimeFormat\([^)]*day:/.test(x.src) && !own.includes(x.f)).map((x) => x.f)).toEqual([]);
  });
});
