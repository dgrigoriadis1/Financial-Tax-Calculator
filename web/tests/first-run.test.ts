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
    for (const step of ["help", "goalKind", "goalCost", "goalSaved", "goalDate", "goalPace", "goals", "province", "pay", "freq", "rrsp", "cards", "family", "invest", "shares", "plan", "result"]) {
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
    for (const list of ["SETUP_CARDS", "SETUP_FAMILY", "SETUP_INVEST", "SETUP_SHARES"]) expect(src).toMatch(new RegExp(`${list}\\.map\\(\\(v\\) =>\\s*row\\(`));
    expect(src).toMatch(/update\(\{ setup: /);
    expect(src).toMatch(/setupQuestions\(ctx\)/);
  });

  it("Skip and Back on every question screen", () => {
    expect(src).toMatch(/onClick=\{skip\}>\{s\.skip\}/);
    expect(src).toMatch(/onClick=\{back\}>\{s\.back\}/);
  });

  it("every first-run string is in English and French", () => {
    expect(Object.keys(fr.start).sort()).toEqual(Object.keys(en.start).sort());
  });
});
