import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { en, fr } from "../lib/i18n/dictionaries";

// Backlog item 31: the first run follows Dimitri's five onboarding rules (docs/design/onboarding.md,
// Dec 21, 2026: "Very important rules for on-boarding very good and should be noted"). The browser
// flows in e2e/goals-profile.spec.ts walk every screen; these catch the rules a file can show.

const src = readFileSync(new URL("../app/start/FirstRun.tsx", import.meta.url), "utf8");
const money = readFileSync(new URL("../components/MoneyInput.tsx", import.meta.url), "utf8");

describe("first run follows the five onboarding rules", () => {
  it("never asks a name (rule 1)", () => {
    expect(src).not.toMatch(/autoComplete="(given-|family-)?name"|g\.name\b|s\.name\b/);
    expect(Object.keys(en.start).filter((k) => /name/i.test(k))).toEqual([]);
  });

  it("one question per screen: each screen has one heading, and province and pay are apart (rule 3)", () => {
    for (const step of ["help", "goalKind", "goalCost", "goalSaved", "goalDate", "goalPace", "goals", "province", "pay", "freq", "rrsp", "cards", "housing", "invest", "shares", "plan", "result"]) {
      expect(src, step).toContain(`step === "${step}"`);
    }
    expect(src).not.toContain("tasteHeading");
    // Every screen's heading is the one focus target.
    expect(src.match(/ref=\{heading\}/g)).toHaveLength(1);
  });

  it("native inputs: rows to tap for short lists, a money field with the number keypad, no spinner or dropdown for province (rule 4)", () => {
    expect(src).not.toMatch(/type="number"/);
    expect(src).toMatch(/PROVINCE_CODES\.map\(\(code\) => row\(/);
    expect(money).toMatch(/inputMode="decimal"/);
    expect(money).toMatch(/type="text"/);
  });

  it("setup questions are rows to tap, each saving into the shared profile (rule 4; one living profile)", () => {
    for (const list of ["SETUP_CARDS", "SETUP_HOUSING", "SETUP_INVEST", "SETUP_SHARES"]) expect(src).toMatch(new RegExp(`${list}\\.map\\(\\(v\\) => \\(\\s*<ChoiceRow `));
    expect(src).toMatch(/update\(\{ setup: /);
    expect(src).toMatch(/setupQuestions\(ctx\)/);
  });

  it("four setup questions, and who lives with you isn't one of them (Dimitri, Dec 21, 2026)", () => {
    expect(src).not.toMatch(/step === "family"|SETUP_FAMILY|household: \{ \.\.\.profile\.household/);
    expect(src).toMatch(/answer\(\{ housing: v \}\)/);
    expect(en.start.housingHeading).toBe("Do you rent or own your home?");
  });

  it("every answer in a list has a small hint under it, in English and French, tied to its control", () => {
    // Each list of answers is a ChoiceRow with a hint; province and the plan's stacks are names that say enough.
    const rows = src.split("<ChoiceRow").slice(1);
    expect(rows.length).toBeGreaterThanOrEqual(8);
    expect(rows.every((row) => /hint=\{/.test(row))).toBe(true);
    for (const lists of ["helpHelp", "freqHelp", "cardsHelp", "housingHelp", "investHelp", "sharesHelp"] as const) {
      expect(Object.keys(en.start[lists]).sort(), lists).toEqual(Object.keys(fr.start[lists]).sort());
      for (const text of [...Object.values(en.start[lists]), ...Object.values(fr.start[lists])]) expect(text.length, lists).toBeLessThan(110);
    }
    expect(Object.keys(en.start.housingHelp)).toEqual(Object.keys(en.start.housing));
    expect(Object.keys(fr.goals.kindsHelp).sort()).toEqual(Object.keys(en.goals.kinds).sort());
    const row = readFileSync(new URL("../components/ChoiceRow.tsx", import.meta.url), "utf8");
    expect(row).toMatch(/aria-describedby=\{hint \? `\$\{id\}-hint` : undefined\}/);
    expect(row).toMatch(/className="choice-hint"/);
    const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
    expect(css).toMatch(/\.choice-hint \{ font-size: var\(--text-sm\); color: var\(--muted\); \}/);
  });

  it("Skip and Back on every question screen", () => {
    expect(src).toMatch(/onClick=\{skip\}>\{s\.skip\}/);
    expect(src).toMatch(/onClick=\{back\}>\{s\.back\}/);
  });

  it("every first-run string is in English and French", () => {
    expect(Object.keys(fr.start).sort()).toEqual(Object.keys(en.start).sort());
  });
});
