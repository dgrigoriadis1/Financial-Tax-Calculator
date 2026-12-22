// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, click, render } from "./helpers/render";
import { buildPlan } from "../lib/budget/engine";
import { EMPTY_BUDGET } from "../lib/budget/schema";
import { takeHome } from "../lib/budget/takehome";
import type { Card } from "../lib/cards/engine";
import { cardPart, rrspPart } from "../lib/check/engine";
import { goalPlan } from "../lib/goals/engine";
import { en, fr } from "../lib/i18n/dictionaries";
import { CUT_MS, OPENING_CLIPS, footageMayRun, screenFor } from "../lib/opening/footage";
import { FAN_STEP, HERO_LAYERS, TURN_STEP, clampFan, fanStep, turnStep, wheelFan } from "../lib/opening/hero";
import { SAMPLE_PERSON, SAMPLE_PURCHASE, sampleFigures, sampleGoalDate, type SampleFigures } from "../lib/opening/sample";

// The first screen (design hand-off step 10, Dec 22, 2026): every sample figure comes from Anna's own engines
// for one made-up person, never typed in (slop sign 17; "if a number differs, the calculator wins").

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
const { OpeningHero } = await import("../components/opening/OpeningHero");

const TODAY = "2026-12-22";
// Test cards only: made-up figures, not real products.
const plain: Card = { id: "t-plain", issuer: "Test Bank", name: "Plain Card", kind: "cashback", annualFee: 0, fxFeePct: 0, earn: { other: { rate: 1 } }, perks: [], sourceUrl: "https://example.test/plain", checkedOn: "2026-12-20" };
const grocer: Card = { ...plain, id: "t-grocer", name: "Grocer Card", earn: { grocery: { rate: 4 }, other: { rate: 0.5 } }, sourceUrl: "https://example.test/grocer" };
const cards = [plain, grocer];

describe("sample figures come from the engines", () => {
  const f = sampleFigures(TODAY, []);
  const p = SAMPLE_PERSON;

  it("take-home per payday is the budget's own figure: tax engine take-home over 26 paydays", () => {
    expect(f.payday).toBe(Math.round(takeHome(p.province, p.income).net / 26));
    expect(f.payday).toBeGreaterThan(1000);
  });

  it("what's left this month is the living budget's leftover, after rent, bills, spending and the trip goal", () => {
    const goal = { ...p.goal, date: sampleGoalDate(TODAY) };
    const plan = buildPlan({ province: p.province, income: p.income, spend: p.spend, budget: { ...EMPTY_BUDGET, nextPayday: TODAY, bills: p.bills }, goals: [goal] }, TODAY, 1);
    expect(f.left).toBe(Math.round(plan.months[0].leftOver));
    expect(f.monthPay).toBe(Math.round(plan.months[0].pay));
  });

  it("the trip goal is the goals engine's plan, always ahead of the sample person", () => {
    expect(sampleGoalDate(TODAY)).toBe("2027-12");
    expect(f.goal.plan).toEqual(goalPlan({ ...p.goal, date: "2027-12" }, TODAY));
    expect([f.goal.saved, f.goal.target]).toEqual([p.goal.saved, p.goal.target]);
  });

  it("without card data the money check is the RRSP tax back alone, and the Cards layer has no pick", () => {
    expect(f.check.total).toBe(rrspPart({ province: p.province, income: p.income, rrsp: p.rrsp, spend: p.spend, currentCard: "none" }).amount);
    expect(f.check.total).toBeGreaterThan(0);
    expect(f.groceries).toBeNull();
  });

  it("with cards, the money check adds the card gap and Cards names the best card for groceries, with its source", () => {
    const g = sampleFigures(TODAY, cards);
    const gap = cardPart({ province: p.province, income: p.income, rrsp: p.rrsp, spend: p.spend, currentCard: "none", travel: "no" }, cards).amount;
    expect(g.check.total).toBe(f.check.total + gap);
    expect(g.groceries?.card).toBe("Grocer Card");
    expect(g.groceries?.sourceUrl).toBe("https://example.test/grocer");
    // 4% on groceries: $4.80 on a $120 run, and 4% of a year's groceries.
    expect(g.groceries?.perPurchase).toBe(Math.round(0.04 * SAMPLE_PURCHASE * 100) / 100);
    expect(g.groceries?.yearly).toBe(Math.round(0.04 * 12 * (p.spend.grocery ?? 0)));
  });

  it("no dollar figure is typed into the first screen's code or copy", () => {
    const root = join(__dirname, "..");
    for (const f of ["components/opening/OpeningHero.tsx", "components/opening/OpeningPhone.tsx", "app/page.tsx"]) {
      expect(readFileSync(join(root, f), "utf8"), f).not.toMatch(/\$\s?\d|\d[\d,]*\s?\$/);
    }
    const copy = JSON.stringify([en.opening, fr.opening]);
    expect(copy).not.toMatch(/\d/);
  });
});

describe("the hero stack's steps", () => {
  it("five layers, top to bottom: Money check, Take-home, Budget, Cards, Goals", () => {
    expect(HERO_LAYERS).toEqual(["check", "payday", "budget", "cards", "goals"]);
    for (const id of HERO_LAYERS) {
      expect(en.opening.layers[id].name).toBeTruthy();
      expect(fr.opening.layers[id].name).toBeTruthy();
    }
  });

  it("arrow keys open it in four steps and turn it in 15 degree steps, within one turn", () => {
    let fan = 0;
    for (let i = 0; i < 4; i++) fan = fanStep(fan, 1);
    expect(fan).toBe(1);
    expect(fanStep(1, 1)).toBe(1);
    expect(fanStep(0, -1)).toBe(0);
    expect(FAN_STEP).toBe(0.25);
    expect(turnStep(0, 1)).toBe(TURN_STEP);
    expect(turnStep(0, -1)).toBe(-TURN_STEP);
    expect(turnStep(175, 1)).toBe(-170);
  });

  it("scrolling over it opens it, then lets the page scroll once it's fully open or shut", () => {
    expect(wheelFan(0, 200)).toBe(0.5);
    expect(wheelFan(1, 100)).toBe(1);
    expect(wheelFan(0, -100)).toBe(0);
    expect(wheelFan(0.5, Number.NaN)).toBe(0.5);
    expect(clampFan(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe("the phone's footage slot", () => {
  it("cuts about every 3 s, the phone showing Payday then Money check", () => {
    expect(CUT_MS).toBe(3000);
    expect([0, 1, 2, 3].map(screenFor)).toEqual(["payday", "check", "payday", "check"]);
  });

  it("Reduce motion or data saver keeps one still", () => {
    expect(footageMayRun({ reduceMotion: false, saveData: false })).toBe(true);
    expect(footageMayRun({ reduceMotion: true, saveData: false })).toBe(false);
    expect(footageMayRun({ reduceMotion: false, saveData: true })).toBe(false);
  });

  it("no clip ships without its licence: none yet, and any added later carries its source and licence pages", () => {
    for (const c of OPENING_CLIPS) {
      expect(c.licence).toMatch(/^https:\/\//);
      expect(c.source).toBeTruthy();
      expect(c.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("the hero in a page", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  // A promise React reads at once, as if the card data had already streamed in.
  const ready = (v: SampleFigures) => Object.assign(Promise.resolve(v), { status: "fulfilled", value: v });

  function mount() {
    const base = sampleFigures(TODAY, []);
    const full = ready(sampleFigures(TODAY, cards));
    const r = render(OpeningHero, { o: en.opening, locale: "en" as const, base, full });
    const stack = () => r.container.querySelector<HTMLElement>(".hero-stack")!;
    const key = (k: string) => act(() => { stack().dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })); });
    return { r, stack, key, base, full };
  }

  it("arrow keys turn it and fan the layers; each layer names its part and its sample figure", () => {
    const { r, stack, key, base } = mount();
    expect(stack().getAttribute("role")).toBe("group");
    expect(stack().getAttribute("aria-label")).toBe("Sample stack: five parts of Anna");
    expect(stack().dataset.fan).toBe("0.00");
    expect(stack().hasAttribute("data-open")).toBe(false);
    key("ArrowUp");
    key("ArrowUp");
    expect(stack().dataset.fan).toBe("0.50");
    expect(stack().getAttribute("data-open")).toBe("true");
    key("ArrowRight");
    expect(stack().dataset.turn).toBe("15");
    key("End");
    expect(stack().dataset.fan).toBe("1.00");
    const layers = [...r.container.querySelectorAll<HTMLButtonElement>(".hero-layer")];
    expect(layers.map((b) => b.dataset.layer)).toEqual([...HERO_LAYERS]);
    expect(layers[1].textContent).toBe(`Take-home $${base.payday.toLocaleString("en-CA")} each payday`);
    expect(layers[0].textContent).toContain(" a year");
  });

  it("a layer opens its sample view with Make my own and Back to the stack, and Back returns to the layer", async () => {
    const { r } = mount();
    const budget = r.container.querySelector<HTMLButtonElement>('.hero-layer[data-layer="budget"]')!;
    click(budget);
    await act(async () => {});
    const view = r.container.querySelector<HTMLElement>(".hero-view")!;
    expect(view.dataset.view).toBe("budget");
    expect(r.container.querySelector(".hero-stage")!.hasAttribute("hidden")).toBe(true);
    expect(view.querySelector("h2")!.textContent).toBe("Budget");
    expect(document.activeElement).toBe(view.querySelector("h2"));
    expect(view.querySelector('a[href="/start"]')!.textContent).toBe("Make my own");
    const back = [...view.querySelectorAll("button")].find((b) => b.textContent === "Back to the stack")!;
    click(back);
    await act(async () => {
      await new Promise((resolve) => window.requestAnimationFrame(() => resolve(null)));
    });
    expect(r.container.querySelector(".hero-view")).toBeNull();
    expect(document.activeElement).toBe(budget);
  });

  it("the Cards view names the best card for groceries and links its source", async () => {
    const { r } = mount();
    click(r.container.querySelector('.hero-layer[data-layer="cards"]'));
    await act(async () => {});
    const view = r.container.querySelector<HTMLElement>(".hero-view")!;
    expect(view.textContent).toContain("Test Bank Grocer Card earns the most on groceries");
    expect(view.querySelector<HTMLAnchorElement>('a[href="https://example.test/grocer"]')).not.toBeNull();
  });

  it("Reduce motion's still lists the five parts as links to their tools", () => {
    const { r } = mount();
    const links = [...r.container.querySelectorAll<HTMLAnchorElement>(".hero-still-list a")].map((a) => a.getAttribute("href"));
    expect(links).toEqual(["/check", "/budget", "/budget", "/tools/credit-cards", "/budget"]);
  });
});

// Dimitri, Dec 22, 2026, 9:41 AM: "have it start just w the stacks and then the full name populate and fold in as a
// fade ... the same background B roll on the website and the actual hero page of the app too".
describe("the logo folds in from the stack, on the phone and the computer hero", () => {
  const root = join(__dirname, "..");
  const css = readFileSync(join(root, "app/globals.css"), "utf8");
  const frames = (name: string) => css.match(new RegExp(`@keyframes ${name} \\{([^\\n]*)\\}\\n`))?.[1] ?? "";
  const opacityAt = (name: string, stop: string) => {
    const body = frames(name);
    const hit = [...body.matchAll(/([\d%, ]+)\{ ([^}]*)\}/g)].find((m) => m[1].split(",").map((x) => x.trim()).includes(stop));
    return Number(hit?.[2].match(/opacity: ([\d.]+)/)?.[1]);
  };

  it("starts as the five-layer stack alone, then the A and the rest of the name fade in", () => {
    // The lockup's fourth frame is the block (the last morph frame); the first is the stacked A.
    expect(opacityAt("logo-f4", "0%")).toBe(1);
    expect(opacityAt("logo-f1", "0%")).toBe(0);
    expect(opacityAt("logo-rest", "0%")).toBe(0);
    expect(opacityAt("logo-f4", "100%")).toBe(0);
    expect(opacityAt("logo-f1", "100%")).toBe(1);
    expect(opacityAt("logo-rest", "100%")).toBe(1);
    // The stack starts centred, then slides into the A's place beside "nna".
    expect(frames("logo-slide")).toContain("translateX(var(--logo-fold-centre))");
    expect(frames("logo-slide")).toMatch(/100% \{ transform: none; \}/);
  });

  it("takes 600 to 900 ms with an ease-out curve, once", () => {
    const ms = Number(css.match(/--logo-fold: (\d+)ms;/)?.[1]);
    expect(ms).toBeGreaterThanOrEqual(600);
    expect(ms).toBeLessThanOrEqual(900);
    expect(css).toMatch(/\.logo-fold-svg \{ animation: logo-slide var\(--logo-fold\) var\(--logo-fold-ease\) both; \}/);
    expect(css).not.toMatch(/logo-(slide|rest|f\d) [^;]*infinite/);
  });

  it("both logos use the fold: the phone opening's and the computer hero's", () => {
    const phone = readFileSync(join(root, "components/opening/OpeningPhone.tsx"), "utf8");
    const page = readFileSync(join(root, "app/page.tsx"), "utf8");
    expect(phone).toContain('<NameLockupSvg className="opening-logo-svg logo-fold-svg" />');
    expect(page).toContain('<NameLockupSvg className="hero-name-svg logo-fold-svg" />');
  });

  it("Reduce motion shows the full name at once, with no movement, on both", () => {
    const reduce = css.slice(css.indexOf("/* Reduce motion: one still on the phone"));
    const block = reduce.slice(0, reduce.indexOf("\n}\n"));
    expect(block).toContain(".logo-fold-svg, .logo-fold-svg .brand-rest, .logo-fold-svg .lockup-frame:nth-of-type(n) { animation: none; }");
    // The computer hero keeps the name on screen, in its own row, rather than hiding it.
    expect(block).toMatch(/\.hero-name \{ position: static;[^}]*animation: none; \}/);
    expect(block).not.toMatch(/\.hero-name[^{]*\{[^}]*display: none/);
  });

  it("the lockup's A keeps the letters' baseline: the fold moves the whole drawing, never the A against the letters", () => {
    expect(css).toMatch(/\.logo-fold-svg \.brand-rest \{[^}]*transform-origin: left bottom/);
  });
});

describe("one background behind the phone opening and the computer hero", () => {
  const root = join(__dirname, "..");

  it("the page draws one stage with the one footage list; the phone and the hero draw no backdrop of their own", () => {
    const page = readFileSync(join(root, "app/page.tsx"), "utf8");
    expect(page.match(/<OpeningStage /g)).toHaveLength(1);
    expect(page).toContain("<OpeningStage clips={OPENING_CLIPS} poster={OPENING_POSTER}");
    expect(page.indexOf("<OpeningStage")).toBeLessThan(page.indexOf("<OpeningPhone"));
    expect(page.indexOf("<OpeningHero")).toBeLessThan(page.indexOf("</OpeningStage>"));
    for (const f of ["components/opening/OpeningPhone.tsx", "components/opening/OpeningHero.tsx"]) {
      const src = readFileSync(join(root, f), "utf8");
      expect(src, f).not.toMatch(/opening-backdrop|<video|OPENING_CLIPS/);
    }
  });

  it("no video or image file ships yet: the still placeholder stands in", () => {
    expect(OPENING_CLIPS).toEqual([]);
  });
});

describe("the stage in a page", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  const clip = { src: "/opening/test.mp4", type: "video/mp4" as const, source: "test", licence: "https://example.test/licence", checkedOn: "2026-12-22" };

  async function mount(reduce: boolean) {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: (q: string) => ({ matches: q.includes("reduced-motion") ? reduce : q.includes("max-width: 820px"), media: q, addEventListener() {}, removeEventListener() {} }),
    });
    const { OpeningStage } = await import("../components/opening/OpeningStage");
    const r = render(OpeningStage, { clips: [clip], poster: null, labelledBy: "x", children: null });
    await act(async () => {});
    return r;
  }

  it("shows the still first, then the clip once the page has loaded, under one wash", async () => {
    const r = await mount(false);
    const backdrops = r.container.querySelectorAll(".opening > .opening-backdrop");
    expect(backdrops).toHaveLength(1);
    expect(r.container.querySelector(".opening-still")).not.toBeNull();
    expect(r.container.querySelector(".opening-backdrop > .opening-wash:last-child")).not.toBeNull();
    expect(r.container.querySelector("video")?.getAttribute("src")).toBe("/opening/test.mp4");
  });

  it("Reduce motion keeps the still: no clip", async () => {
    const r = await mount(true);
    expect(r.container.querySelector(".opening-still")).not.toBeNull();
    expect(r.container.querySelector("video")).toBeNull();
  });
});
