import { describe, expect, it } from "vitest";
import { en, fr, type Dictionary } from "../lib/i18n/dictionaries";

// Profile first, no recommendations (Dimitri, Dec 21, 2026: "all leads, new info scrapes, new
// additional notices or info needs to lead into the person having a better view of their financial
// life or ready to make the next decision, without necessarily 'recommending anything'"; design
// hand-off step 4, item 6). Finds on the dashboard, the money check and the card optimizer are
// facts about the person's own picture ("Your card earns $X a year less than the top-ranked one"),
// never a push to buy or switch ("Switch to X"). This test fails on the usual pushes, in both
// languages, in the copy those pages and the new questions use.

const flat = (o: object, prefix: string): [string, string][] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [[`${prefix}.${k}`, v] as [string, string]] : flat(v, `${prefix}.${k}`)));

const SECTIONS = ["check", "dash", "cards", "stacks", "aims", "quick"] as const;
const copy = (d: Dictionary) => SECTIONS.flatMap((s) => flat(d[s], s));

const PUSH_EN = /\bswitch(ing)? to\b|\byou should\b|\bwe recommend\b|\{anna\} recommends\b|\bbefore applying\b|\bapply for\b|\bsign up for\b/i;
const PUSH_FR = /\bpass(er|ez) à\b|\bvous devriez\b|\bnous recommandons\b|\{anna\} recommande\b|avant de faire une demande|demander une carte|\binscrivez-vous\b/i;

describe("finds are facts about the person, not recommendations", () => {
  it("English copy never pushes a switch or a product", () => {
    expect(copy(en).filter(([, v]) => PUSH_EN.test(v)).map(([k, v]) => `${k}: ${v}`)).toEqual([]);
  });

  it("French copy never pushes a switch or a product", () => {
    expect(copy(fr).filter(([, v]) => PUSH_FR.test(v)).map(([k, v]) => `${k}: ${v}`)).toEqual([]);
  });

  it("the card gap is told as the person's own card against the top-ranked one", () => {
    expect(en.check.cardsLine).toMatch(/^Your card earns \{amount\} a year less than \{best\}/);
    expect(fr.check.cardsLine).toMatch(/^Votre carte rapporte \{amount\} de moins par année que \{best\}/);
  });

  it("keeps the no-affiliate line", () => {
    expect(en.check.noAffiliate).toMatch(/No affiliate links/);
    expect(fr.check.noAffiliate).toBeTruthy();
  });
});
