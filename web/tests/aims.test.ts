import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { en, fr } from "../lib/i18n/dictionaries";
import { EMPTY_STACKS, KIND_FIRST, orderForKind, type StackPrefs } from "../lib/dashboard/stacks";
import type { Goal, GoalKind } from "../lib/goals/schema";
import { EMPTY_AIMS, aimDate, aimQuestions, finishAims, parseAims, pickKind, type Aims } from "../lib/profile/aims";
import { EMPTY_PROFILE, parseProfile } from "../lib/profile/schema";
import { EMPTY_SETUP, withInvestments } from "../lib/profile/setup";

// Setup part 2 (Dimitri, Dec 21, 2026; design hand-off step 4, item 4): four quick questions after
// the person is in. The answers live in the shared profile, set the budget's goal lines and decide
// which home stacks come first. The internal profile they pick is never stored or shown.

const TODAY = "2026-12-22";
let n = 0;
const make = (kind: GoalKind): Goal => ({ id: `g${++n}`, name: kind, kind, target: 0, saved: 0, date: "2027-12", pace: "around" });
const goal = (kind: GoalKind, extra: Partial<Goal> = {}): Goal => ({ ...make(kind), target: 6000, ...extra });
const aims = (a: Partial<Aims>): Aims => ({ ...EMPTY_AIMS, ...a });
const stacks = (order: StackPrefs["order"], extra: Partial<StackPrefs> = {}): StackPrefs => ({ ...EMPTY_STACKS, order, custom: true, ...extra });

describe("reading the answers", () => {
  it("reads anything unknown as not answered", () => {
    expect(parseAims(null)).toEqual(EMPTY_AIMS);
    expect(parseAims({ state: "maybe", want: "rich", horizon: 3, next: "boat", pace: "fast" })).toEqual(EMPTY_AIMS);
    expect(parseAims({ state: "done", want: "grow", horizon: "10", next: "home", pace: "aggressive" })).toEqual({ state: "done", want: "grow", horizon: "10", next: "home", pace: "aggressive" });
  });

  it("keeps them in the one profile, and profiles saved before part 2 load with nothing answered", () => {
    expect(EMPTY_PROFILE.aims).toEqual(EMPTY_AIMS);
    expect(parseProfile({ income: 50000 }).aims).toEqual(EMPTY_AIMS);
    expect(parseProfile({ aims: { state: "dismissed", want: "basics" } }).aims).toEqual({ ...EMPTY_AIMS, state: "dismissed", want: "basics" });
  });

  it("asks the pace only when there's a goal to pace", () => {
    expect(aimQuestions(EMPTY_AIMS, 0)).toEqual(["want", "horizon", "next"]);
    expect(aimQuestions(aims({ next: "none" }), 0)).toEqual(["want", "horizon", "next"]);
    expect(aimQuestions(aims({ next: "trip" }), 0)).toEqual(["want", "horizon", "next", "pace"]);
    expect(aimQuestions(EMPTY_AIMS, 2)).toEqual(["want", "horizon", "next", "pace"]);
  });
});

describe("picking the internal profile", () => {
  it("what the person wants from Anna counts most", () => {
    expect(pickKind(aims({ want: "basics", horizon: "10" }))).toBe("starter");
    expect(pickKind(aims({ want: "picture", horizon: "1" }))).toBe("builder");
    expect(pickKind(aims({ want: "grow", horizon: "1" }))).toBe("optimizer");
  });

  it("the horizon, what's next and the setup answers tip the rest", () => {
    expect(pickKind(aims({ horizon: "1", next: "emergency" }))).toBe("starter");
    expect(pickKind(aims({ horizon: "10", next: "retire" }))).toBe("optimizer");
    expect(pickKind(aims({ next: "home" }))).toBe("builder");
    expect(pickKind(EMPTY_AIMS, { ...EMPTY_SETUP, invest: "both" })).toBe("optimizer");
    expect(pickKind(aims({ want: "basics" }), { ...EMPTY_SETUP, family: "kids", invest: "investments" })).toBe("starter");
  });

  it("nothing answered, or a tie, goes to the core user", () => {
    expect(pickKind(EMPTY_AIMS)).toBe("builder");
    expect(pickKind(aims({ horizon: "1", next: "retire" }))).toBe("optimizer");
    expect(pickKind(aims({ horizon: "5", next: "trip" }))).toBe("builder");
    expect(pickKind(aims({ horizon: "10", next: "trip" }))).toBe("starter");
  });
});

describe("ordering the home stacks", () => {
  it("puts the profile's first stacks first, only from those already shown", () => {
    const shown = ["found", "pay", "budget", "profile", "cards"] as const;
    expect(orderForKind(shown, "starter")).toEqual(["budget", "pay", "found", "profile", "cards"]);
    expect(orderForKind(shown, "optimizer")).toEqual(["found", "cards", "pay", "budget", "profile"]);
    expect(orderForKind(shown, "builder")).toEqual(["found", "budget", "pay", "profile", "cards"]);
    for (const kind of ["builder", "starter", "optimizer"] as const) expect(new Set(KIND_FIRST[kind]).size).toBe(KIND_FIRST[kind].length);
  });
});

describe("finishing part 2", () => {
  const base = { goals: [] as Goal[], stacks: stacks(["found", "pay", "budget", "profile"]) };

  it("adds the goal on the person's mind at its cost, the horizon out, and turns on Goals", () => {
    const r = finishAims(base, aims({ want: "basics", horizon: "5", next: "trip", pace: "aggressive" }), TODAY, make, 6000);
    expect(r.aims.state).toBe("done");
    expect(r.goals).toHaveLength(1);
    expect(r.goals[0]).toMatchObject({ kind: "trip", target: 6000, date: aimDate(TODAY, "5"), pace: "aggressive" });
    expect(aimDate(TODAY, "5")).toBe("2031-12");
    expect(aimDate(TODAY, "")).toBe("2027-12");
    expect(r.stacks.order).toEqual(["budget", "pay", "goals", "found", "profile"]);
    expect(r.stacks.custom).toBe(true);
  });

  it("keeps a goal the person already has, sets the chosen pace on every goal, and adds nothing for Nothing big", () => {
    const had = [goal("trip", { pace: "around" }), goal("home", { pace: "around" })];
    const r = finishAims({ ...base, goals: had }, aims({ next: "trip", pace: "aggressive" }), TODAY, make, 999);
    expect(r.goals.map((g) => [g.kind, g.target, g.pace])).toEqual([["trip", 6000, "aggressive"], ["home", 6000, "aggressive"]]);
    expect(finishAims(base, aims({ next: "none" }), TODAY, make).goals).toEqual([]);
    expect(finishAims(base, EMPTY_AIMS, TODAY, make).goals).toEqual([]);
  });

  it("keeps the person's pin first and never brings back a stack they turned off", () => {
    const pinned = finishAims({ ...base, stacks: stacks(["profile", "found", "pay", "budget"], { pinned: "profile" }) }, aims({ want: "basics", next: "car" }), TODAY, make);
    expect(pinned.stacks.order[0]).toBe("profile");
    expect(pinned.stacks.pinned).toBe("profile");
    const off = finishAims({ ...base, stacks: stacks(["found", "pay"], { hidden: ["goals"] }) }, aims({ next: "car" }), TODAY, make);
    expect(off.stacks.order).not.toContain("goals");
    expect(off.goals).toHaveLength(1);
  });

  it("never keeps the internal profile: the saved answers are only what the person picked", () => {
    const r = finishAims(base, aims({ want: "grow", horizon: "10" }), TODAY, make);
    expect(Object.keys(r.aims).sort()).toEqual(["horizon", "next", "pace", "state", "want"]);
    expect(JSON.stringify(parseProfile({ aims: r.aims }).aims)).not.toMatch(/builder|starter|optimizer/i);
  });
});

describe("what the person sees", () => {
  const flat = (o: object): string[] => Object.values(o).flatMap((v) => (typeof v === "string" ? [v] : flat(v)));
  it("never names the internal profiles, in English or French", () => {
    for (const d of [en, fr]) {
      expect(flat(d).filter((s) => /\b(builder|starter|archetypes?|archétypes?)\b/i.test(s))).toEqual([]);
      expect(flat({ aims: d.aims, quick: d.quick }).filter((s) => /optimi[sz]er|optimiseur/i.test(s))).toEqual([]);
    }
  });

  it("an investments answer keeps a work pension", () => {
    expect(withInvestments({ ...EMPTY_SETUP, invest: "" }).invest).toBe("investments");
    expect(withInvestments({ ...EMPTY_SETUP, invest: "neither" }).invest).toBe("investments");
    expect(withInvestments({ ...EMPTY_SETUP, invest: "pension" }).invest).toBe("both");
  });

  it("every answer on the four questions has a small hint under it, in English and French (Dimitri, Dec 21, 2026)", () => {
    const src = readFileSync(new URL("../components/GoalsIntro.tsx", import.meta.url), "utf8");
    const rows = src.split("<ChoiceRow").slice(1);
    expect(rows.length).toBeGreaterThanOrEqual(5);
    expect(rows.every((row) => /hint=\{/.test(row))).toBe(true);
    expect(src).not.toMatch(/className="choice"/);
    for (const d of [en, fr]) {
      expect(Object.keys(d.aims.horizonsHelp).sort()).toEqual(Object.keys(d.aims.horizons).sort());
      expect(Object.keys(d.aims.wantHelp).sort()).toEqual(Object.keys(d.aims.wants).sort());
      expect(Object.keys(d.goals.kindsHelp).sort()).toEqual(Object.keys(d.goals.kinds).sort());
      expect(d.aims.nextNoneHelp).toBeTruthy();
    }
  });
});
