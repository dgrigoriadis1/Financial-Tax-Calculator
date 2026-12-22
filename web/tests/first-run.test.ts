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
    for (const step of ["help", "province", "pay", "freq", "rrsp", "cards", "housing", "invest", "shares", "plan", "result"]) {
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
    expect(en.start.housingHeading).toBe("Where do you live?");
    expect(fr.start.housingHeading).toBe("Où habitez-vous?");
    // The province screen comes earlier in the same run, so its heading names the province, and no two screens share a heading.
    expect(en.start.provinceHeading).toBe("Which province do you live in?");
    const headings = Object.entries(en.start).filter(([k]) => k.endsWith("Heading")).map(([, v]) => v);
    expect(new Set(headings).size).toBe(headings.length);
    const frHeadings = Object.entries(fr.start).filter(([k]) => k.endsWith("Heading")).map(([, v]) => v);
    expect(new Set(frHeadings).size).toBe(frHeadings.length);
    // Design hand-off step 5 (Dec 22, 2026): the four options and their helper lines, word for word.
    expect(en.start.housing).toEqual({ rent: "I rent", mortgage: "I own, with a mortgage", owned: "I own it outright", family: "I live with family" });
    expect(en.start.housingHelp).toEqual({
      rent: "Rent goes in your budget, and {anna} tracks your FHSA room.",
      mortgage: "{anna} shows what a rate change would cost you.",
      owned: "Your home counts toward your net worth.",
      family: "Anything you pay toward the home can go in your budget.",
    });
    expect(en.start.cardsHelp).toEqual({ yes: "{anna} checks which card pays you the most for what you buy.", no: "You can add a card any time." });
    expect(en.start.investHelp).toEqual({ investments: "Stocks, ETFs or funds, in a TFSA, RRSP or regular account.", pension: "A plan your employer pays into.", both: "{anna} tracks the two together.", neither: "You can add them later." });
    expect(en.start.sharesHelp).toEqual({ yes: "Rent or bills with a partner, family or roommates. Each of you sees your own part.", no: "You can set up a shared budget later." });
  });

  it("every answer in a list has a small hint under it, in English and French, tied to its control", () => {
    // Each list of answers is a ChoiceRow with a hint; province and the plan's stacks are names that say enough.
    const rows = src.split("<ChoiceRow").slice(1);
    // help, pay frequency and the four setup questions (goal screens moved to part 2, design hand-off step 7).
    expect(rows.length).toBeGreaterThanOrEqual(6);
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
    // 13 px (the caption step), weight 500, muted, line-height 1.4, 4 px under the answer (hand-off step 5).
    expect(css).toMatch(/\.choice-hint \{ margin-top: var\(--space-1\); font-size: var\(--text-sm\); font-weight: var\(--weight-medium\); line-height: var\(--leading-caption\); color: var\(--muted\); \}/);
    expect(css).toMatch(/--leading-caption: 1\.4;/);
  });

  it("asks no goal questions: part 1 is the same for everyone, goals come after in part 2 (design hand-off step 7, Dec 22, 2026)", () => {
    for (const step of ["goalKind", "goalCost", "goalSaved", "goalDate", "goalPace", "goals"]) expect(src, step).not.toContain(`"${step}"`);
    expect(src).not.toMatch(/GoalNoteInput|newGoal|GOAL_KINDS|update\(\{ goals: /);
    for (const key of ["goalKindHeading", "goalCostHeading", "goalSavedHeading", "goalDateHeading", "paceHeading", "goalsHeading", "planGoals", "planTotal"]) {
      expect(Object.keys(en.start), key).not.toContain(key);
    }
    // The order part 1 runs in: help, province, pay, how often, RRSP if asked, the setup questions, plan, result.
    expect(src).toMatch(/"help",\s+"province",\s+"pay",\s+"freq",\s+\.\.\.\(answers\.includes\("tax"\) \? \(\["rrsp"\] as const\) : \[\]\),\s+\.\.\.questions,\s+"plan",\s+"result",/);
    // Goals already in the profile aren't touched, and keep the Goals stack on in the plan.
    expect(src).toMatch(/const hasGoals = profile\.goals\.length > 0;/);
    expect(src).toMatch(/stacksFor\(answers, hasGoals, setup\)/);
  });

  it("the goal's write-in (idea 29) is where a goal is added in part 2, and stays in Your goals", () => {
    const intro = readFileSync(new URL("../components/GoalsIntro.tsx", import.meta.url), "utf8");
    const editor = readFileSync(new URL("../components/GoalsEditor.tsx", import.meta.url), "utf8");
    expect(intro).toMatch(/<GoalNoteInput id="aims-note"/);
    // It sits with the cost, which shows only when a new goal is being added.
    expect(intro.indexOf('id="aims-note"')).toBeGreaterThan(intro.indexOf('id="aims-cost"'));
    expect(intro).toMatch(/note\.trim\(\) \? \{ note \} : \{\}/);
    expect(editor).toMatch(/<GoalNoteInput id=\{`goal-note-\$\{goal\.id\}`\}/);
  });

  it("Skip and Back on every question screen", () => {
    expect(src).toMatch(/onClick=\{skip\}>\{s\.skip\}/);
    expect(src).toMatch(/onClick=\{back\}>\{s\.back\}/);
  });

  it("every first-run string is in English and French", () => {
    expect(Object.keys(fr.start).sort()).toEqual(Object.keys(en.start).sort());
  });
});
