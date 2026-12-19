import { describe, expect, it } from "vitest";
import { addStack, DEFAULT_STACKS, moveStack, parseStacks, relevantStacks, removeStack, resetStacks, suggestedStacks, visibleStacks } from "../lib/dashboard/stacks";
import { EMPTY_PROFILE, parseProfile } from "../lib/profile/schema";

const prefs = parseStacks(undefined);

describe("dashboard stacks", () => {
  it("starts with the usual stacks", () => {
    expect(visibleStacks(prefs, EMPTY_PROFILE)).toEqual(DEFAULT_STACKS);
    expect(suggestedStacks(prefs, EMPTY_PROFILE)).toEqual([]);
  });

  it("adds relevant stacks on its own until the person customises", () => {
    const p = { ...EMPTY_PROFILE, variableDebt: 200000, studentLoanPayment: 250 };
    expect(relevantStacks(p)).toEqual(["rate", "loan"]);
    expect(visibleStacks(prefs, p)).toEqual([...DEFAULT_STACKS, "rate", "loan"]);
  });

  it("after a change, shows exactly the person's list and suggests what's missing", () => {
    const p = { ...EMPTY_PROFILE, studentLoanPayment: 250 };
    const shown = visibleStacks(prefs, EMPTY_PROFILE);
    const moved = moveStack(prefs, shown, "worth", -1);
    expect(moved.order.slice(2, 4)).toEqual(["worth", "room"]);
    expect(visibleStacks(moved, p)).toEqual(moved.order);
    expect(suggestedStacks(moved, p)).toEqual(["loan"]);
  });

  it("a removed stack isn't suggested again; adding it back brings it to the end", () => {
    const p = { ...EMPTY_PROFILE, studentLoanPayment: 250 };
    const shown = visibleStacks(prefs, p);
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
    expect(moveStack(prefs, shown, "next", 1)).toBe(prefs);
  });

  it("reads stored choices safely", () => {
    expect(parseStacks({ custom: true, order: ["worth", "nope", "worth", "gains"], hidden: ["gains", 3] })).toEqual({ order: ["worth"], hidden: ["gains"], custom: true });
    expect(parseStacks({ order: ["worth"] }).order).toEqual(DEFAULT_STACKS);
    expect(parseProfile({ stacks: "x" }).stacks).toEqual(resetStacks());
  });
});
