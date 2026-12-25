import { describe, expect, it } from "vitest";
import { generateLook, lookVars, renameOldVars } from "../lib/ui/colourwheel";
import { FIRST_SCREEN_LOOK, FUN_LOOK_IDS, MAIN_LOOK_IDS, LOOK_PARTNER, LOOKS, type LookId } from "../lib/ui/looks";
import { prePaintScript } from "../lib/ui/prepaint";

/** Runs the real script against a stand-in page and returns what it set. */
function run(store: Record<string, string>, prefersDark: boolean, pathname = "/profile") {
  const attrs: Record<string, string> = {};
  const listeners: (() => void)[] = [];
  const media = { matches: prefersDark, addEventListener: (_: string, f: () => void) => listeners.push(f) };
  const win: Record<string, unknown> = { matchMedia: () => media, location: { pathname } };
  const doc = {
    documentElement: {
      setAttribute: (k: string, v: string) => { attrs[k] = v; },
      removeAttribute: (k: string) => { delete attrs[k]; },
    },
  };
  const ls = { getItem: (k: string) => (k in store ? store[k] : null) };
  new Function("window", "document", "localStorage", prePaintScript())(win, doc, ls);
  return { attrs, listeners, media, win };
}

describe("look before paint", () => {
  it("uses Stack Glass when nothing is saved, even on a dark device", () => {
    expect(run({}, true).attrs["data-look"]).toBe("glass");
  });

  it("keeps the picked look when Match my device is off", () => {
    expect(run({ "anna-look": "ice" }, true).attrs["data-look"]).toBe("ice");
    expect(run({ "anna-look": "night" }, false).attrs["data-look"]).toBe("night");
  });

  it("swaps to the partner when the device mode differs", () => {
    for (const id of MAIN_LOOK_IDS) {
      const want = LOOKS[id].dark ? id : LOOK_PARTNER[id];
      expect(run({ "anna-look": id, "anna-look-device": "1" }, true).attrs["data-look"]).toBe(want);
      expect(LOOKS[want].dark).toBe(true);
      const light = run({ "anna-look": id, "anna-look-device": "1" }, false).attrs["data-look"] as LookId;
      expect(LOOKS[light].dark).toBe(false);
    }
  });

  it("every look's partner is in the other mode and points back", () => {
    for (const id of MAIN_LOOK_IDS) {
      expect(LOOKS[LOOK_PARTNER[id]].dark).toBe(!LOOKS[id].dark);
      // Five looks, three dark: Ember goes to Glass, which pairs back with Night.
      if (id !== "ember") expect(LOOK_PARTNER[LOOK_PARTNER[id]]).toBe(id);
    }
    expect(LOOK_PARTNER.ember).toBe("glass");
  });

  it("a fun theme stays itself when it follows the device", () => {
    for (const id of FUN_LOOK_IDS) {
      expect(run({ "anna-look": id, "anna-look-device": "1" }, true).attrs["data-look"]).toBe(id);
      expect(run({ "anna-look": id, "anna-look-device": "1" }, false).attrs["data-look"]).toBe(id);
    }
  });

  it("switches a colour-wheel look to its other version, and follows a change on the device", () => {
    const vars = lookVars(generateLook(18, false));
    const alt = lookVars(generateLook(18, true));
    const custom = JSON.stringify({ hue: 18, dark: false, vars, alt });
    const r = run({ "anna-look": "custom", "anna-look-custom": custom, "anna-look-device": "1" }, true);
    expect(r.attrs.style).toBe(alt);
    r.media.matches = false;
    r.listeners.forEach((f) => f());
    expect(r.attrs.style).toBe(vars);
    expect(typeof r.win.annaApplyLook).toBe("function");
  });

  it("still loads a colour-wheel look saved with the old colour names (before Dec 21, 2026)", () => {
    // How lookVars wrote it before the colour roles were renamed.
    const oldVars = "--cream:#F0F4F1;--page-bg:#F0F4F1;--card:#FFFFFF;--ink:#0F2A1A;--forest:#2B6B45;--forest-soft:#235A39;--gold:#2B6B45;--anna-red-text:#A33A2A;--gold-text:#6B5210;color-scheme:light";
    const r = run({ "anna-look": "custom", "anna-look-custom": JSON.stringify({ hue: 140, dark: false, vars: oldVars }) }, false);
    expect(r.attrs["data-look"]).toBe("custom");
    expect(r.attrs.style).toBe("--page:#F0F4F1;--page-bg:#F0F4F1;--card:#FFFFFF;--ink:#0F2A1A;--accent:#2B6B45;--accent-soft:#235A39;--header-hover:#2B6B45;--anna-red-text:#A33A2A;--label-ink:#6B5210;color-scheme:light");
    expect(renameOldVars(oldVars)).toBe(r.attrs.style);
    // A look saved with the new names is left as it is.
    const vars = lookVars(generateLook(140, false));
    expect(renameOldVars(vars)).toBe(vars);
    expect(vars).not.toMatch(/--(cream|forest|gold)/);
  });

  it("ignores a saved colour look that isn't plain colour values", () => {
    const bad = JSON.stringify({ dark: false, vars: "background:url(https://example.com/x)" });
    const r = run({ "anna-look": "custom", "anna-look-custom": bad }, false);
    expect(r.attrs["data-look"]).toBe("glass");
    expect(r.attrs.style).toBeUndefined();
  });
});

describe("first screen", () => {
  it("the home page shows Stack Liquid until a look is picked (design hand-off, Dec 21)", () => {
    expect(FIRST_SCREEN_LOOK).toBe("liquid");
    expect(run({}, false, "/").attrs["data-look"]).toBe("liquid");
    expect(run({}, true, "/").attrs["data-look"]).toBe("liquid");
  });

  it("every other page starts on Stack Glass", () => {
    expect(run({}, false, "/dashboard").attrs["data-look"]).toBe("glass");
    expect(run({}, false, "/tools/benefits").attrs["data-look"]).toBe("glass");
  });

  it("a picked look wins on the home page too", () => {
    expect(run({ "anna-look": "glass" }, false, "/").attrs["data-look"]).toBe("glass");
    expect(run({ "anna-look": "ember" }, false, "/").attrs["data-look"]).toBe("ember");
    const vars = lookVars(generateLook(200, false));
    const r = run({ "anna-look": "custom", "anna-look-custom": JSON.stringify({ dark: false, vars }) }, false, "/");
    expect(r.attrs["data-look"]).toBe("custom");
  });

  it("Match my device wins on the home page", () => {
    expect(run({ "anna-look-device": "1" }, false, "/").attrs["data-look"]).toBe("glass");
    expect(run({ "anna-look-device": "1" }, true, "/").attrs["data-look"]).toBe("night");
  });

  it("still works where the page's address can't be read", () => {
    const attrs: Record<string, string> = {};
    const doc = { documentElement: { setAttribute: (k: string, v: string) => { attrs[k] = v; }, removeAttribute: () => {} } };
    new Function("window", "document", "localStorage", prePaintScript())({}, doc, { getItem: () => null });
    expect(attrs["data-look"]).toBe("glass");
  });
});

describe("style before paint", () => {
  it("is soft unless Stack Bold was picked", () => {
    expect(run({}, false).attrs["data-style"]).toBe("soft");
    expect(run({ "anna-style": "bold" }, false).attrs["data-style"]).toBe("bold");
    expect(run({ "anna-style": "<script>" }, false).attrs["data-style"]).toBe("soft");
  });
});

describe("script-safe JSON", () => {
  it("can't end the script tag or break a line, and still reads back the same", async () => {
    const { scriptJson } = await import("../lib/ui/prepaint");
    const v = "</script><b>&\u2028/x/";
    const out = scriptJson(v);
    expect(out).not.toMatch(/[<>&\u2028]/);
    expect(JSON.parse(out)).toBe(v);
    expect(prePaintScript()).not.toContain("</");
  });
});

// Design system check 13: the phone's status bar follows the look.
describe("status bar colour", () => {
  function runWithBar(store: Record<string, string>, headerBg: (look: string) => string, existing: boolean) {
    const attrs: Record<string, string> = {};
    const metas: Array<{ attrs: Record<string, string> }> = [];
    const meta = () => {
      const m = { attrs: {} as Record<string, string>, setAttribute(k: string, v: string) { this.attrs[k] = v; } };
      metas.push(m);
      return m;
    };
    const found = existing ? meta() : null;
    const doc = {
      documentElement: { setAttribute: (k: string, v: string) => { attrs[k] = v; }, removeAttribute: (k: string) => { delete attrs[k]; } },
      querySelector: (sel: string) => (sel === 'meta[name="theme-color"]' ? found ?? metas.find((m) => m.attrs.name === "theme-color") ?? null : null),
      createElement: () => meta(),
      head: { appendChild: () => {} },
    };
    const win: Record<string, unknown> = {
      matchMedia: () => ({ matches: false, addEventListener: () => {} }),
      location: { pathname: "/profile" },
      getComputedStyle: () => ({ getPropertyValue: (name: string) => (name === "--header-bg" ? ` ${headerBg(attrs["data-look"])} ` : "") }),
    };
    const ls = { getItem: (k: string) => (k in store ? store[k] : null) };
    new Function("window", "document", "localStorage", prePaintScript())(win, doc, ls);
    return { attrs, metas, win };
  }
  const colour = (look: string) => LOOKS[look as LookId].headerBg;

  it("sets the theme-color to the look's top bar colour, adding the tag if the page has none", () => {
    for (const id of ["glass", "night", "ember"] as LookId[]) {
      const { metas } = runWithBar({ "anna-look": id }, colour, false);
      expect(metas).toHaveLength(1);
      expect(metas[0].attrs).toEqual({ name: "theme-color", content: LOOKS[id].headerBg });
    }
  });

  it("updates the existing tag when the look changes", () => {
    const store: Record<string, string> = { "anna-look": "glass" };
    const { metas, win } = runWithBar(store, colour, true);
    expect(metas[0].attrs.content).toBe(LOOKS.glass.headerBg);
    store["anna-look"] = "night";
    (win.annaApplyLook as () => void)();
    expect(metas).toHaveLength(1);
    expect(metas[0].attrs.content).toBe(LOOKS.night.headerBg);
  });
});
