import { describe, expect, it } from "vitest";
import { en, fr } from "../lib/i18n/dictionaries";
import { PROVINCES } from "../lib/tax/provinces";

const flatten = (o: object, prefix = ""): Record<string, string> =>
  Object.entries(o).reduce<Record<string, string>>((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") acc[key] = v;
    else Object.assign(acc, flatten(v, key));
    return acc;
  }, {});

describe("bilingual copy", () => {
  const E = flatten(en);
  const F = flatten(fr);

  it("has every key in both English and French", () => {
    expect(Object.keys(F).sort()).toEqual(Object.keys(E).sort());
  });

  it("has no empty strings", () => {
    for (const [k, v] of Object.entries({ ...E, ...F })) expect(v.trim(), k).not.toBe("");
  });

  it("writes the brand as the {anna} token outside page titles, so it always renders red", () => {
    for (const [k, v] of Object.entries({ ...E, ...F })) {
      if (k.startsWith("meta.")) continue; // browser tab titles cannot be coloured
      expect(v, k).not.toMatch(/\bAnna\b/);
    }
  });

  it("never says 'Anna Finance'", () => {
    for (const v of Object.values({ ...E, ...F })) expect(v).not.toMatch(/Anna Finance/i);
  });

  it("has a label for every province-specific credit", () => {
    for (const p of Object.values(PROVINCES)) {
      for (const id of p.provCredits) {
        expect(E[`fields.${id}`], id).toBeTruthy();
        expect(F[`fields.${id}`], id).toBeTruthy();
      }
    }
  });
});
