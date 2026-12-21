import { describe, expect, it } from "vitest";
import { addStack, applyPreset, DEFAULT_STACKS, moveStack, snoozeStack, STACK_IDS, parseStacks, relevantStacks, removeStack, resetStacks, suggestedStacks, visibleStacks } from "../lib/dashboard/stacks";
import { EMPTY_PROFILE, parseProfile } from "../lib/profile/schema";

const prefs = parseStacks(undefined);

describe("dashboard stacks", () => {
  it("starts new people with the four always on: money check, take-home, budget, profile (design, Dec 21)", () => {
    expect(DEFAULT_STACKS).toEqual(["found", "pay", "budget", "profile"]);
    expect(visibleStacks(prefs, EMPTY_PROFILE)).toEqual(DEFAULT_STACKS);
    expect(suggestedStacks(prefs, EMPTY_PROFILE)).toEqual([]);
  });

  it("suggests relevant stacks and never adds one without a tap", () => {
    const p = { ...EMPTY_PROFILE, variableDebt: 200000, studentLoanPayment: 250 };
    expect(relevantStacks(p)).toEqual(["rate", "loan"]);
    expect(visibleStacks(prefs, p)).toEqual(DEFAULT_STACKS);
    expect(suggestedStacks(prefs, p)).toEqual(["rate", "loan"]);
  });

  it("after a change, shows exactly the person's list and suggests what's missing", () => {
    const p = { ...EMPTY_PROFILE, studentLoanPayment: 250 };
    const shown = visibleStacks(prefs, EMPTY_PROFILE);
    const moved = moveStack(prefs, shown, "budget", -1);
    expect(moved.order).toEqual(["found", "budget", "pay", "profile"]);
    expect(visibleStacks(moved, p)).toEqual(moved.order);
    expect(suggestedStacks(moved, p)).toEqual(["loan"]);
  });

  it("a removed stack isn't suggested again; adding it back brings it to the end", () => {
    const p = { ...EMPTY_PROFILE, studentLoanPayment: 250 };
    const shown = visibleStacks(addStack(prefs, visibleStacks(prefs, p), "loan"), p);
    const off = removeStack(prefs, shown, "loan");
    expect(visibleStacks(off, p)).not.toContain("loan");
    expect(suggestedStacks(off, p)).toEqual([]);
    const on = addStack(off, visibleStacks(off, p), "loan");
    expect(on.order.at(-1)).toBe("loan");
    expect(on.hidden).not.toContain("loan");
  });

  it("can't move past either end", () => {
    const shown = visibleStacks(prefs, EMPTY_PROFILE);
    expect(moveStack(prefs, shown, "found", -1)).toBe(prefs);
    expect(moveStack(prefs, shown, "profile", 1)).toBe(prefs);
  });

  it("reads stored choices safely", () => {
    expect(parseStacks({ custom: true, order: ["worth", "nope", "worth", "gains"], hidden: ["gains", 3] })).toEqual({ order: ["worth"], hidden: ["gains"], custom: true, snoozed: {} });
    expect(parseStacks({ order: ["worth"] }).order).toEqual(DEFAULT_STACKS);
    expect(parseProfile({ stacks: "x" }).stacks).toEqual(resetStacks());
  });

  it("Not now keeps a suggestion away for 30 days", () => {
    const p = { ...EMPTY_PROFILE, studentLoanPayment: 250 };
    const custom = moveStack(prefs, visibleStacks(prefs, EMPTY_PROFILE), "budget", -1);
    const later = snoozeStack(custom, "loan", "2026-12-19");
    expect(later.snoozed.loan).toBe("2027-01-18");
    expect(suggestedStacks(later, p, "2026-12-20")).toEqual([]);
    expect(suggestedStacks(later, p, "2027-01-18")).toEqual(["loan"]);
    expect(parseStacks({ ...later, snoozed: { loan: "2027-01-18", nope: "2027-01-01", worth: "soon" } }).snoozed).toEqual({ loan: "2027-01-18" });
  });

  it("suggests Goals once there's a goal, and Savings room once there's room or an RRSP plan", () => {
    const goal = { id: "g1", name: "Trip", kind: "trip" as const, target: 3000, saved: 0, date: "2028-06", pace: "around" as const };
    expect(relevantStacks({ ...EMPTY_PROFILE, goals: [goal] })).toEqual(["goals"]);
    expect(relevantStacks({ ...EMPTY_PROFILE, tfsaRoom: 7000 })).toEqual(["room"]);
    expect(suggestedStacks(prefs, { ...EMPTY_PROFILE, rrsp: 3000 })).toEqual(["room"]);
  });

  it("presets: just budgeting, or everything", () => {
    expect(applyPreset(prefs, "budgeting")).toMatchObject({ order: ["pay", "budget", "goals"], custom: true });
    expect(visibleStacks(applyPreset(prefs, "everything"), EMPTY_PROFILE)).toEqual([...STACK_IDS]);
    // Stacks a preset leaves out can still be suggested.
    expect(suggestedStacks(applyPreset(prefs, "budgeting"), { ...EMPTY_PROFILE, studentLoanPayment: 250 })).toEqual(["loan"]);
  });
});

describe("drag to reorder", () => {
  it("puts a stack at the place it's dropped", async () => {
    const { moveStackTo, EMPTY_STACKS } = await import("../lib/dashboard/stacks");
    const shown = ["found", "pay", "room", "worth"] as const;
    expect(moveStackTo(EMPTY_STACKS, [...shown], "worth", 0).order).toEqual(["worth", "found", "pay", "room"]);
    expect(moveStackTo(EMPTY_STACKS, [...shown], "found", 2).order).toEqual(["pay", "room", "found", "worth"]);
    expect(moveStackTo(EMPTY_STACKS, [...shown], "found", 9)).toBe(EMPTY_STACKS);
  });
});
