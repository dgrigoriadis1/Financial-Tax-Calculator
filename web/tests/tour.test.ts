// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, click, render } from "./helpers/render";
import { en, fr } from "../lib/i18n/dictionaries";
import { parseProfile } from "../lib/profile/schema";
import { parseTour, TOUR_STEPS, tourAfterSetup, tourNext, tourShows, type TourState } from "../lib/profile/tour";
import { placeTip, POINTER_INSET, TIP_GAP, TIP_MARGIN } from "../lib/ui/tour-place";

// The quick tour after setup (Dimitri's idea 33, Dec 22, 2026: "showing a quick 30sec worth of where to tap,
// what it means"; docs/design/onboarding.md, design hand-off step 9). Shown once, stored in the one profile,
// skippable, replayable from Settings, and never in the way.

const root = join(__dirname, "..");

describe("tour state in the one profile", () => {
  it("reads only the three states; anything else is no tour", () => {
    for (const s of ["", "due", "seen"] as const) expect(parseTour(s)).toBe(s);
    for (const bad of [undefined, null, true, 1, "DUE", "shown", {}]) expect(parseTour(bad)).toBe("");
  });

  it("profiles saved before the tour load with no tour, so nobody is shown it out of the blue", () => {
    expect(parseProfile({ province: "ON", income: 70000 }).tour).toBe("");
    expect(parseProfile({ province: "ON", tour: "seen" }).tour).toBe("seen");
    expect(parseProfile({ province: "ON", tour: "nonsense" }).tour).toBe("");
  });

  it("finishing setup makes it due, unless it was already seen", () => {
    expect(tourAfterSetup("")).toBe("due");
    expect(tourAfterSetup("due")).toBe("due");
    expect(tourAfterSetup("seen")).toBe("seen");
  });

  it("shows only while due", () => {
    expect(tourShows("due")).toBe(true);
    expect(tourShows("")).toBe(false);
    expect(tourShows("seen")).toBe(false);
  });

  it("four tips in order, and Next after the last marks it seen", () => {
    expect(TOUR_STEPS).toEqual(["stacks", "nav", "arrange", "sources"]);
    expect([0, 1, 2, 3].map(tourNext)).toEqual([1, 2, 3, "seen"]);
  });
});

describe("where a tip sits", () => {
  const phone = { width: 320, height: 640 };
  const tip = { width: 296, height: 150 };

  it("below the lit part when there's room, with the pointer over its middle", () => {
    const p = placeTip({ top: 100, left: 20, width: 280, height: 200 }, tip, phone);
    expect(p.side).toBe("below");
    expect(p.top).toBe(100 + 200 + TIP_GAP);
    expect(p.left).toBe(TIP_MARGIN);
    expect(p.pointerX).toBe(160 - TIP_MARGIN);
  });

  it("above the floating pill at the bottom of a phone", () => {
    const p = placeTip({ top: 552, left: 20, width: 280, height: 64 }, tip, phone);
    expect(p.side).toBe("above");
    expect(p.top).toBe(552 - TIP_GAP - tip.height);
  });

  it("stays inside a 320 px screen, so nothing scrolls sideways, and the pointer stays off the corners", () => {
    for (const left of [-50, 0, 150, 300, 400]) {
      const p = placeTip({ top: 80, left, width: 24, height: 24 }, tip, phone);
      expect(p.left).toBeGreaterThanOrEqual(TIP_MARGIN);
      expect(p.left + tip.width).toBeLessThanOrEqual(phone.width - TIP_MARGIN);
      expect(p.pointerX).toBeGreaterThanOrEqual(POINTER_INSET);
      expect(p.pointerX).toBeLessThanOrEqual(tip.width - POINTER_INSET);
    }
  });

  it("a lit part taller than the screen keeps the tip on screen", () => {
    const p = placeTip({ top: -200, left: 0, width: 320, height: 1200 }, tip, phone);
    expect(p.top).toBeGreaterThanOrEqual(TIP_MARGIN);
    expect(p.top + tip.height).toBeLessThanOrEqual(phone.height - TIP_MARGIN);
  });
});

describe("tour copy", () => {
  it("every tip has a short title and one line, in English and French, and says what the part does without recommending", () => {
    for (const d of [en, fr]) {
      for (const id of ["stacks", "nav", "navWide", "arrange", "sources"] as const) {
        const s = d.tour.steps[id];
        expect(s.title.length, id).toBeLessThanOrEqual(30);
        expect(s.body.split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length, id).toBe(1);
        expect(s.body, id).not.toMatch(/\b(should|recommend|devriez|recommand)/i);
        expect(s.name, id).toBeTruthy();
      }
      expect(d.tour.count).toContain("{n}");
      expect(d.tour.count).toContain("{total}");
      expect(d.tour.pointing).toContain("{name}");
    }
    expect(en.tour.count.replace("{n}", "1").replace("{total}", "4")).toBe("Tip 1 of 4");
    expect(en.tour.skip).toBe("Skip tour");
    expect(en.settings.tourReplay).toBe("Show the tour again");
  });
});

describe("wired in", () => {
  it("setup marks the tour due, and its Home link opens Home, where the tour is", () => {
    const run = readFileSync(join(root, "app/start/FirstRun.tsx"), "utf8");
    expect(run).toMatch(/tour: tourAfterSetup\(profile\.tour\)/);
    expect(run).toContain('<Link href="/dashboard">{s.resultHome}</Link>');
  });

  it("Home shows the tour before the goal questions, and lights up real parts", () => {
    const home = readFileSync(join(root, "app/dashboard/DashboardView.tsx"), "utf8");
    expect(home.indexOf("<Tour t={t} />")).toBeGreaterThan(-1);
    expect(home.indexOf("<Tour t={t} />")).toBeLessThan(home.indexOf('<GoalsIntro t={t} locale={locale} place="home" />'));
    expect(home).toContain('data-tour="stacks"');
    expect(home).toContain('data-tour="arrange"');
    expect(readFileSync(join(root, "components/GoalsIntro.tsx"), "utf8")).toMatch(/place === "home" && screen === null && tourShows\(profile\.tour\)/);
  });

  it("Settings has Show the tour again in the Make it yours group", () => {
    const page = readFileSync(join(root, "app/settings/page.tsx"), "utf8");
    const display = page.slice(page.indexOf('id: "display"'), page.indexOf('id: "data"'));
    expect(display).toContain('{ id: "tour", label: s.tourLabel, detail: s.tourBody, action: <TourReplay label={s.tourReplay} /> }');
    expect(readFileSync(join(root, "components/TourReplay.tsx"), "utf8")).toMatch(/update\(\{ tour: "due" \}\)[\s\S]*router\.push\("\/dashboard"\)/);
  });

  it("no new package: the tour is Anna's own code", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    for (const name of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) expect(name).not.toMatch(/tour|joyride|shepherd|intro|driver/i);
  });
});

// The component itself, with the profile mocked: what a tap, Next, Escape and Tab do.
const store: { tour: TourState } = { tour: "due" };
const update = vi.fn((change: { tour?: TourState }) => Object.assign(store, change));
vi.mock("../lib/profile/ProfileProvider", () => ({ useProfile: () => ({ profile: { tour: store.tour }, ready: true, update }) }));
const { Tour } = await import("../components/Tour");

describe("the tour on Home", () => {
  let page: HTMLElement;
  beforeEach(() => {
    store.tour = "due";
    update.mockClear();
    window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    Element.prototype.scrollIntoView = () => {};
    // A page with the parts the tips point at, each drawn at a size.
    page = document.createElement("div");
    page.innerHTML = `
      <header class="site-header"><ul class="nav-list"><li>Menu</li></ul></header>
      <div data-tour="stacks"><div class="stacks" tabindex="0"><p class="figure-source">Entered by you</p></div></div>
      <details><summary data-tour="arrange">Change your stacks</summary></details>`;
    document.body.appendChild(page);
    for (const el of Array.from(page.querySelectorAll<HTMLElement>("*"))) {
      el.getBoundingClientRect = () => ({ top: 100, left: 20, width: 280, height: 120, right: 300, bottom: 220, x: 20, y: 100, toJSON() {} }) as DOMRect;
    }
  });
  afterEach(() => {
    document.body.innerHTML = "";
  });

  const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
  const button = (name: string) => Array.from(dialog()!.querySelectorAll("button")).find((b) => b.textContent === name) ?? null;
  const described = () => (dialog()!.getAttribute("aria-describedby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent).join(" ");

  it("shows nothing unless it's due", () => {
    for (const s of ["", "seen"] as const) {
      store.tour = s;
      const r = render(Tour, { t: en });
      expect(dialog()).toBeNull();
      expect(document.querySelector(".tour-ring")).toBeNull();
      r.unmount();
    }
  });

  it("a tip is a named dialog with its count and line, says what's lit, and focus moves to Next", () => {
    const r = render(Tour, { t: en });
    const d = dialog()!;
    expect(d.getAttribute("aria-label") ?? document.getElementById(d.getAttribute("aria-labelledby")!)?.textContent).toBe(en.tour.steps.stacks.title);
    expect(described()).toBe(`Tip 1 of 4 ${en.tour.steps.stacks.body} ${en.tour.pointing.replace("{name}", en.tour.steps.stacks.name)}`);
    expect(document.activeElement).toBe(button(en.tour.next));
    expect(button(en.tour.skip)).not.toBeNull();
    // The lit part has its ring, and nothing over the page takes taps.
    expect(document.querySelector(".tour-ring")!.getAttribute("aria-hidden")).toBe("true");
    expect(d.dataset.side).toBe("below");
    r.unmount();
  });

  it("Next walks the four tips; the last says Done with the Settings hint, and Done marks it seen", () => {
    const r = render(Tour, { t: en });
    const titles: string[] = [];
    for (let i = 0; i < 4; i++) {
      titles.push(document.getElementById(dialog()!.getAttribute("aria-labelledby")!)!.textContent!);
      expect(dialog()!.querySelector(".tour-count")!.textContent).toBe(`Tip ${i + 1} of 4`);
      if (i < 3) click(button(en.tour.next));
    }
    // No pill on this page, so tip 2 points at the top menu.
    expect(titles).toEqual([en.tour.steps.stacks.title, en.tour.steps.navWide.title, en.tour.steps.arrange.title, en.tour.steps.sources.title]);
    expect(button(en.tour.skip)).toBeNull();
    expect(dialog()!.textContent).toContain(en.tour.replayHint);
    click(button(en.tour.done));
    expect(update).toHaveBeenLastCalledWith({ tour: "seen" });
    r.unmount();
  });

  it("tapping the lit part moves to the next tip", () => {
    const r = render(Tour, { t: en });
    click(page.querySelector('[data-tour="stacks"]'));
    expect(dialog()!.querySelector(".tour-count")!.textContent).toBe("Tip 2 of 4");
    r.unmount();
  });

  it("Escape and Skip tour each end it for good", () => {
    let r = render(Tour, { t: en });
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(update).toHaveBeenLastCalledWith({ tour: "seen" });
    r.unmount();
    update.mockClear();
    store.tour = "due";
    r = render(Tour, { t: en });
    click(button(en.tour.skip));
    expect(update).toHaveBeenLastCalledWith({ tour: "seen" });
    r.unmount();
  });

  it("Tab and Shift+Tab stay inside the tip", () => {
    const r = render(Tour, { t: en });
    const next = button(en.tour.next)!;
    const skip = button(en.tour.skip)!;
    act(() => {
      next.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    });
    expect(document.activeElement).toBe(skip);
    act(() => {
      skip.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true }));
    });
    expect(document.activeElement).toBe(next);
    r.unmount();
  });

  it("in French too", () => {
    const r = render(Tour, { t: fr });
    expect(dialog()!.querySelector(".tour-count")!.textContent).toBe("Conseil 1 sur 4");
    expect(button(fr.tour.skip)).not.toBeNull();
    r.unmount();
  });
});
