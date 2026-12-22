import { describe, expect, it } from "vitest";
import { bestByCategory, type Card } from "../lib/cards/engine";
import { DEFAULT_STACKS, EMPTY_STACKS, impliedSetup, relevantStacks, setupQuestions, setupStacks, stacksFor, suggestedStacks, firstRunStacks, type SetupContext } from "../lib/dashboard/stacks";
import { en, fr } from "../lib/i18n/dictionaries";
import { EMPTY_HOUSEHOLD, EMPTY_PROFILE, parseProfile } from "../lib/profile/schema";
import { EMPTY_SETUP, parseSetup } from "../lib/profile/setup";

// Design team's setup decisions, Dec 21, 2026 (anna-design/handoff/step3-setup.md section 2):
// which setup answers turn on which stacks. Uses credit cards: Cards. Rents or lives with family:
// Savings room (the FHSA). Owns: Net worth. Investments or a work pension: Gains and Pension.
// Shares costs: Shared costs. Kids or a partner (from the household, now added where it matters,
// Dimitri Dec 21, 2026): Family and Benefits. Everything else stays off, offered as a suggestion on Home.

const ctx = (over: Partial<SetupContext> = {}): SetupContext => ({ answers: [], currentCard: "none", household: EMPTY_HOUSEHOLD, inSharedBudget: false, ...over });

describe("setup answers to stacks", () => {
  it("each answer turns on the stacks the table names, and nothing else", () => {
    expect(setupStacks(EMPTY_SETUP)).toEqual([]);
    expect(setupStacks({ ...EMPTY_SETUP, cards: "yes" })).toEqual(["cards"]);
    expect(setupStacks({ ...EMPTY_SETUP, cards: "no" })).toEqual([]);
    expect(setupStacks({ ...EMPTY_SETUP, family: "kids" })).toEqual(["family", "benefits"]);
    expect(setupStacks({ ...EMPTY_SETUP, family: "partner" })).toEqual(["family", "benefits"]);
    expect(setupStacks({ ...EMPTY_SETUP, family: "alone" })).toEqual([]);
    expect(setupStacks({ ...EMPTY_SETUP, invest: "investments" })).toEqual(["gains", "pension"]);
    // A pension through work points to Pension; capital gains only follow investments.
    expect(setupStacks({ ...EMPTY_SETUP, invest: "pension" })).toEqual(["pension"]);
    expect(setupStacks({ ...EMPTY_SETUP, invest: "both" })).toEqual(["gains", "pension"]);
    expect(setupStacks({ ...EMPTY_SETUP, invest: "neither" })).toEqual([]);
    expect(setupStacks({ ...EMPTY_SETUP, shares: "yes" })).toEqual(["shared"]);
    // The home answer (design hand-off step 5, Dec 22, 2026): rent turns on Budget and Savings room (the FHSA),
    // a mortgage the rate change tool and Net worth, owning it outright Net worth, living with family Budget only.
    expect(setupStacks({ ...EMPTY_SETUP, housing: "rent" })).toEqual(["budget", "room"]);
    expect(setupStacks({ ...EMPTY_SETUP, housing: "mortgage" })).toEqual(["rate", "worth"]);
    expect(setupStacks({ ...EMPTY_SETUP, housing: "owned" })).toEqual(["worth"]);
    expect(setupStacks({ ...EMPTY_SETUP, housing: "family" })).toEqual(["budget"]);
  });

  it("the plan adds them after the four and the help answers, once each", () => {
    const setup = { cards: "yes", family: "both", housing: "rent", invest: "pension", shares: "yes" } as const;
    expect(stacksFor(["cards", "tax"], true, setup)).toEqual([...DEFAULT_STACKS, "cards", "room", "family", "benefits", "pension", "shared", "goals"]);
    expect(stacksFor([], false, { ...EMPTY_SETUP, housing: "mortgage" })).toEqual([...DEFAULT_STACKS, "rate", "worth"]);
    // Budget is always on, so living with family adds nothing new.
    expect(stacksFor([], false, { ...EMPTY_SETUP, housing: "family" })).toEqual([...DEFAULT_STACKS]);
    expect(stacksFor(["benefits"], false, { ...EMPTY_SETUP, family: "kids" })).toEqual([...DEFAULT_STACKS, "benefits", "family"]);
  });

  it("asks each question only when the profile and help answers don't already answer it", () => {
    // Four questions; who lives with you is never one of them (Dimitri, Dec 21, 2026).
    expect(setupQuestions(ctx())).toEqual(["cards", "housing", "invest", "shares"]);
    expect(setupQuestions(ctx({ answers: ["cards"] }))).toEqual(["housing", "invest", "shares"]);
    expect(setupQuestions(ctx({ currentCard: "test-card" }))).toEqual(["housing", "invest", "shares"]);
    expect(setupQuestions(ctx({ household: { ...EMPTY_HOUSEHOLD, children6to17: 2 } }))).toEqual(["cards", "housing", "invest", "shares"]);
    expect(setupQuestions(ctx({ inSharedBudget: true }))).toEqual(["cards", "housing", "invest"]);
    expect(setupQuestions(ctx({ mortgage: true }))).toEqual(["cards", "invest", "shares"]);
    expect(setupQuestions(ctx({ rentPaid: 14400 }))).toEqual(["cards", "invest", "shares"]);
    expect(impliedSetup(ctx({ rentPaid: 14400 }))).toEqual({ housing: "rent" });
    expect(impliedSetup(ctx({ rentPaid: 14400, mortgage: true }))).toEqual({ housing: "mortgage" });
    expect(impliedSetup(ctx({ answers: ["cards"], household: { ...EMPTY_HOUSEHOLD, partner: true, childrenUnder6: 1 }, inSharedBudget: true }))).toEqual({ cards: "yes", family: "both", shares: "yes" });
    expect(impliedSetup(ctx({ household: { ...EMPTY_HOUSEHOLD, partner: true } }))).toEqual({ family: "partner" });
  });

  it("a stack switched off on the plan screen stays a suggestion on Home", () => {
    const p = { ...EMPTY_PROFILE, setup: { cards: "yes", family: "kids", housing: "", invest: "investments", shares: "yes" } as const };
    expect(relevantStacks(p)).toEqual(["gains", "family", "cards", "benefits", "pension", "shared"]);
    const prefs = firstRunStacks(EMPTY_STACKS, [...DEFAULT_STACKS, "cards"]);
    expect(suggestedStacks(prefs, p)).toEqual(["gains", "family", "benefits", "pension", "shared"]);
    // Answers that point nowhere suggest nothing.
    expect(relevantStacks({ ...EMPTY_PROFILE, setup: { cards: "no", family: "alone", housing: "", invest: "neither", shares: "no" } })).toEqual([]);
    expect(relevantStacks({ ...EMPTY_PROFILE, setup: { ...EMPTY_SETUP, housing: "owned" } })).toEqual(["worth"]);
    expect(relevantStacks({ ...EMPTY_PROFILE, setup: { ...EMPTY_SETUP, housing: "mortgage" } })).toEqual(["rate", "worth"]);
  });

  it("answers save in the one profile and read back safely", () => {
    expect(parseProfile({ province: "ON" }).setup).toEqual(EMPTY_SETUP);
    // A profile saved before the home question still reads, with the home question unanswered.
    expect(parseProfile({ setup: { cards: "yes", family: "kids", invest: "both", shares: "no" } }).setup).toEqual({ cards: "yes", family: "kids", housing: "", invest: "both", shares: "no" });
    expect(parseProfile({ setup: { housing: "mortgage" } }).setup).toEqual({ ...EMPTY_SETUP, housing: "mortgage" });
    expect(parseSetup({ cards: "maybe", family: 3, housing: "castle", invest: "<b>", shares: "yes" })).toEqual({ ...EMPTY_SETUP, shares: "yes" });
    expect(parseSetup("nope")).toEqual(EMPTY_SETUP);
    // Every home answer PR 186 stored still reads the same after the Dec 22 wording change.
    for (const housing of ["rent", "mortgage", "owned", "family"] as const) expect(parseSetup({ housing }).housing).toBe(housing);
    expect(parseSetup({ housing: null, cards: ["yes"] })).toEqual(EMPTY_SETUP);
  });

  it("every new string is in English and French", () => {
    for (const k of ["cards", "benefits", "pension", "shared"] as const) {
      expect(en.stacks.names[k]).toBeTruthy();
      expect(fr.stacks.names[k]).toBeTruthy();
    }
    expect(Object.keys(fr.stacks).sort()).toEqual(Object.keys(en.stacks).sort());
    expect(Object.keys(fr.start.housing).sort()).toEqual(Object.keys(en.start.housing).sort());
    expect(Object.keys(fr.start.invest).sort()).toEqual(Object.keys(en.start.invest).sort());
  });
});

// Test cards only: made-up figures, not real products.
const base = { kind: "cashback" as const, annualFee: 0, fxFeePct: 2.5, perks: [], sourceUrl: "https://example.test/", checkedOn: "2026-12-14" };
const grocer: Card = { ...base, id: "a", issuer: "Test Bank", name: "Grocer", earn: { grocery: { rate: 4 }, other: { rate: 1 } } };
const diner: Card = { ...base, id: "b", issuer: "Test Bank", name: "Diner", earn: { dining: { rate: 3 }, other: { rate: 1 } }, checkedOn: "2026-12-10" };
const traveller: Card = { ...base, id: "c", issuer: "Test Bank", name: "Traveller", fxFeePct: 0, earn: { other: { rate: 1 } }, incomePersonal: 80000 };
const stale: Card = { ...base, id: "d", issuer: "Test Bank", name: "Old", earn: { grocery: { rate: 10 } }, stale: true };

describe("best card for each spend (Cards stack)", () => {
  it("picks the card that earns most on each kind of spending, biggest spending first", () => {
    const best = bestByCategory([grocer, diner, stale], { grocery: 500, dining: 300, other: 100 });
    expect(best.map((b) => [b.category, b.card.id, Math.round(b.annualValue)])).toEqual([
      ["grocery", "a", 240],
      ["dining", "b", 108],
      ["other", "a", 12],
    ]);
  });

  it("counts a card's foreign fee against foreign spending, and leaves out cards above the income", () => {
    expect(bestByCategory([grocer, traveller], { foreign: 100 }).map((b) => b.card.id)).toEqual(["c"]);
    expect(bestByCategory([grocer, traveller], { foreign: 100 }, { income: 50000 })).toEqual([]);
    expect(bestByCategory([grocer], {})).toEqual([]);
  });
});
