// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, click, render } from "./helpers/render";
import { en, fr } from "../lib/i18n/dictionaries";
import { parseProfile } from "../lib/profile/schema";
import { parseTour, TOUR_STEPS, tourAfterSetup, tourNext, tourShows, tourSteps, tourWide, type TourState } from "../lib/profile/tour";
import { placeTip, POINTER_INSET, TIP_GAP, TIP_MARGIN } from "../lib/ui/tour-place";

// The quick tour after setup (Dimitri's idea 33, Dec 22, 2026: "showing a quick 30sec worth of where to tap,
// what it means"). Design hand-off step 9 is the source of truth: four tips (Your stacks, What's left, Get
// around, Your profile), "1 of 4", shown once, stored in the one profile, skippable, replayable from Settings.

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

  it("four tips in step 9's order, and Next after the last marks it seen", () => {
    expect(TOUR_STEPS).toEqual(["stacks", "budget", "nav", "profile"]);
    expect([0, 1, 2, 3].map((i) => tourNext(i, 4))).toEqual([1, 2, 3, "seen"]);
  });

  it("with no Budget stack on Home, the Budget tip is left out and there are three", () => {
    expect(tourSteps(true)).toEqual(["stacks", "budget", "nav", "profile"]);
    expect(tourSteps(false)).toEqual(["stacks", "nav", "profile"]);
    expect([0, 1, 2].map((i) => tourNext(i, 3))).toEqual([1, 2, "seen"]);
  });

  it("Get around and Your profile use the computer words when the lit part is in the top menu", () => {
    const pill = document.createElement("div");
    pill.className = "tab-pill-bar";
    const tab = document.createElement("a");
    pill.appendChild(tab);
    const menu = document.createElement("a");
    expect(tourWide("nav", pill)).toBe(false);
    expect(tourWide("profile", tab)).toBe(false);
    expect(tourWide("profile", menu)).toBe(true);
    expect(tourWide("nav", menu)).toBe(true);
    expect(tourWide("stacks", menu)).toBe(false);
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
      for (const id of ["stacks", "budget", "nav", "navWide", "profile", "profileWide"] as const) {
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
    // Step 9's words.
    expect(en.tour.count.replace("{n}", "1").replace("{total}", "4")).toBe("1 of 4");
    expect(fr.tour.count.replace("{n}", "1").replace("{total}", "4")).toBe("1 sur 4");
    expect([en.tour.steps.stacks.title, en.tour.steps.budget.title, en.tour.steps.nav.title, en.tour.steps.profile.title]).toEqual(["Your stacks", "What's left", "Get around", "Your profile"]);
    expect(en.tour.skip).toBe("Skip tour");
    expect(en.tour.next).toBe("Next");
    expect(en.tour.done).toBe("Done");
    expect(en.tour.replayHint).toBe("Replay any time in Settings");
    expect(en.settings.tourReplay).toBe("Replay the tour");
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
    const tour = '<Tour t={t} budget={shown.includes("budget")} />';
    expect(home.indexOf(tour)).toBeGreaterThan(-1);
    expect(home.indexOf(tour)).toBeLessThan(home.indexOf('<GoalsIntro t={t} locale={locale} place="home" />'));
    expect(home).toContain('data-tour="stacks"');
    expect(home).toMatch(/<Card key=\{id\} [^>]*className="stack" data-stack=\{id\}/);
    // On computers the last tip lights up the Profile link in the top menu (hidden on phones, where the pill has it).
    expect(readFileSync(join(root, "components/SiteHeader.tsx"), "utf8")).toContain('<li className="in-pill"><Link href="/profile" data-tour="profile">{t.tabs.profile}</Link></li>');
    expect(readFileSync(join(root, "components/GoalsIntro.tsx"), "utf8")).toMatch(/place === "home" && screen === null && tourShows\(profile\.tour\)/);
  });

  it("Settings has Replay the tour in the Make it yours group", () => {
    const page = readFileSync(join(root, "app/settings/page.tsx"), "utf8");
    const display = page.slice(page.indexOf('id: "display"'), page.indexOf('id: "data"'));
    expect(display).toContain('{ id: "tour", label: s.tourLabel, detail: s.tourBody, action: <TourReplay label={s.tourReplay} /> }');
    expect(readFileSync(join(root, "components/TourReplay.tsx"), "utf8")).toMatch(/update\(\{ tour: "due" \}(, \{ optimistic: true \})?\)[\s\S]*router\.push\("\/dashboard"\)/);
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
      <header class="site-header"><ul class="nav-list"><li>Menu</li><li><a href="/profile" data-tour="profile">Profile</a></li></ul></header>
      <div data-tour="stacks"><div class="stacks" tabindex="0">
        <div class="card stack" data-stack="found">Found</div><div class="card stack" data-stack="budget">What's left</div>
      </div></div>`;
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
    expect(described()).toBe(`1 of 4 ${en.tour.steps.stacks.body} ${en.tour.pointing.replace("{name}", en.tour.steps.stacks.name)}`);
    expect(document.activeElement).toBe(button(en.tour.next));
    expect(button(en.tour.skip)).not.toBeNull();
    // The lit part has its ring, and nothing over the page takes taps.
    expect(document.querySelector(".tour-ring")!.getAttribute("aria-hidden")).toBe("true");
    expect(d.dataset.side).toBe("below");
    r.unmount();
  });

  const title = () => document.getElementById(dialog()!.getAttribute("aria-labelledby")!)!.textContent!;

  it("Next walks the four tips, each lighting its part; the last says Done with the Settings hint, and Done marks it seen", () => {
    const r = render(Tour, { t: en });
    const titles: string[] = [];
    const lit: string[] = [];
    for (let i = 0; i < 4; i++) {
      titles.push(title());
      lit.push(described().split(" Lit up on the page: ")[1]);
      expect(dialog()!.querySelector(".tour-count")!.textContent).toBe(`${i + 1} of 4`);
      expect(button(en.tour.skip) === null).toBe(i === 3);
      if (i < 3) click(button(en.tour.next));
    }
    // No pill on this page (a computer), so tips 3 and 4 point at the top menu and its Profile link.
    expect(titles).toEqual(["Your stacks", "What's left", "Get around", "Your profile"]);
    expect(lit).toEqual([en.tour.steps.stacks.name, en.tour.steps.budget.name, en.tour.steps.navWide.name, en.tour.steps.profileWide.name].map((n) => `${n}.`));
    expect(button(en.tour.skip)).toBeNull();
    expect(dialog()!.textContent).toContain(en.tour.replayHint);
    click(button(en.tour.done));
    expect(update).toHaveBeenLastCalledWith({ tour: "seen" });
    r.unmount();
  });

  it("tapping the lit part moves to the next tip", () => {
    const r = render(Tour, { t: en });
    click(page.querySelector('[data-stack="found"]'));
    expect(dialog()!.querySelector(".tour-count")!.textContent).toBe("2 of 4");
    click(page.querySelector('[data-stack="budget"]'));
    expect(title()).toBe("Get around");
    r.unmount();
  });

  it("with no Budget stack on Home it skips that tip and counts 1 of 3", () => {
    page.querySelector('[data-stack="budget"]')!.remove();
    const r = render(Tour, { t: en, budget: false });
    expect(dialog()!.querySelector(".tour-count")!.textContent).toBe("1 of 3");
    click(button(en.tour.next));
    expect(title()).toBe("Get around");
    expect(dialog()!.querySelector(".tour-count")!.textContent).toBe("2 of 3");
    click(button(en.tour.next));
    expect(title()).toBe("Your profile");
    expect(button(en.tour.done)).not.toBeNull();
    r.unmount();
  });

  it("on a phone, Get around and Your profile light up the pill and its Profile tab", () => {
    page.insertAdjacentHTML("beforeend", '<nav><div class="tab-pill-bar"><a data-tab="home">Home</a><a data-tab="profile">Profile</a></div></nav>');
    for (const el of Array.from(page.querySelectorAll<HTMLElement>(".tab-pill-bar, .tab-pill-bar *"))) {
      el.getBoundingClientRect = () => ({ top: 560, left: 20, width: 280, height: 64, right: 300, bottom: 624, x: 20, y: 560, toJSON() {} }) as DOMRect;
    }
    const r = render(Tour, { t: en });
    click(button(en.tour.next));
    click(button(en.tour.next));
    expect(described()).toContain(en.tour.steps.nav.name);
    click(page.querySelector('[data-tab="home"]'));
    expect(title()).toBe("Your profile");
    expect(described()).toContain(en.tour.steps.profile.name);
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
    expect(dialog()!.querySelector(".tour-count")!.textContent).toBe("1 sur 4");
    expect(title()).toBe(fr.tour.steps.stacks.title);
    expect(button(fr.tour.skip)).not.toBeNull();
    r.unmount();
  });
});
