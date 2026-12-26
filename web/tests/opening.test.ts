// @vitest-environment jsdom
import { readFileSync, statSync } from "node:fs";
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
import { CUT_MS, FOOTAGE_CLIPS, OPENING_FOOTAGE, PEXELS_LICENCE, cutAt, footageMayRun, loopFor, screenFor } from "../lib/opening/footage";
import { FOOTAGE_WAIT_MS, INTRO_MS, footageWanted, screenMayChange, selfMotion, type FootageState } from "../lib/opening/motion";
import { FAN_STEP, HERO_LAYERS, TURN_STEP, clampFan, fanStep, focusFromKeys, turnStep, wheelFan } from "../lib/opening/hero";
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

  it("Tab onto a layer opens the stack; a mouse press doesn't, so the layer stays under the pointer", () => {
    expect(focusFromKeys({ matches: (q: string) => q === ":focus-visible" })).toBe(true);
    expect(focusFromKeys({ matches: () => false })).toBe(false);
    expect(focusFromKeys({ matches: () => { throw new SyntaxError("unknown pseudo-class"); } })).toBe(true);
    const hero = readFileSync(join(__dirname, "../components/opening/OpeningHero.tsx"), "utf8");
    expect(hero).toMatch(/onFocus=\{\(e\) => \{\s*if \(focusFromKeys\(e\.currentTarget\)\)/);
  });

  // Button sweep, Dec 26: shut, every layer's button was the full slab tall, so the layer over it covered all but its
  // bottom 12 px and a click on the middle of Take-home, Budget, Cards or Goals reached Money check's button instead.
  it("each layer's button is only the band that shows below the layer over it; the slab and words take no clicks", () => {
    const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");
    const rule = (sel: string) => css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
    const row = rule(".hero-layer-row");
    // The band is the same step the layers are moved apart by, so the buttons meet edge to edge and never overlap.
    expect(row).toContain("--layer-step: calc(var(--hero-step) + var(--fan) * var(--hero-step-open))");
    expect(row).toContain("--band: var(--layer-step)");
    expect(row).toContain("translateY(calc(-1 * var(--k) * var(--layer-step)))");
    expect(rule(".hero-layer-row:first-child")).toContain("--band: var(--hero-slab-h)");
    const layer = rule(".hero-layer");
    expect(layer).toContain("height: var(--band)");
    expect(layer).toContain("grid-template-rows: var(--band)");
    expect(rule(".hero-layer > *")).toContain("pointer-events: none");
    // The slab and the words stay where they were: the slab's bottom on the layer's bottom, the words centred on the slab.
    expect(rule(".hero-slab-box")).toContain("margin-top: calc(var(--band) - var(--hero-slab-h))");
    expect(rule(".hero-layer-text")).toContain("translate: 0 calc((var(--band) - var(--hero-slab-h)) / 2)");
    // The first row in the markup is the top layer (Money check, --k 4), which shows whole.
    expect(HERO_LAYERS[0]).toBe("check");
  });
});

describe("the footage loops", () => {
  const root = join(__dirname, "..");

  it("cut every 2.8 s, three clips to an 8.4 s loop, the phone showing Payday then Money check", () => {
    expect(CUT_MS).toBe(2800);
    for (const loop of Object.values(OPENING_FOOTAGE)) expect(loop.durationMs).toBe(3 * CUT_MS);
    expect([0, 1, 2.79, 2.8, 5.6, 8.39, 9, -1, Number.NaN].map((t) => cutAt(t))).toEqual([0, 0, 0, 1, 2, 2, 2, 0, 0]);
    expect([0, 1, 2, 3].map(screenFor)).toEqual(["payday", "check", "payday", "check"]);
  });

  it("upright on phones and an iPad upright, wide on the computer hero: each file, its size and its still are in public/", () => {
    expect(loopFor(true)).toBe(OPENING_FOOTAGE.phone);
    expect(loopFor(false)).toBe(OPENING_FOOTAGE.wide);
    expect(OPENING_FOOTAGE.phone).toMatchObject({ src: "/opening/opening-loop-phone-portrait-720x1280.mp4", width: 720, height: 1280, type: "video/mp4" });
    expect(OPENING_FOOTAGE.wide).toMatchObject({ src: "/opening/opening-loop-wide-1280x720.mp4", width: 1280, height: 720, type: "video/mp4" });
    for (const loop of Object.values(OPENING_FOOTAGE)) {
      // Muted loops under 2 MB (opening-screen.md: "Fast"), and the still the same shape as the clip.
      expect(statSync(join(root, "public", loop.src)).size).toBeLessThan(2 * 1024 * 1024);
      expect(statSync(join(root, "public", loop.poster.src)).size).toBeLessThan(200 * 1024);
      expect(loop.poster.width / loop.poster.height).toBeCloseTo(loop.width / loop.height);
      expect(loop.poster.blur).toMatch(/^data:image\/jpeg;base64,/);
      expect(loop.poster.blur.length).toBeLessThan(1000);
    }
  });

  it("every clip carries its Pexels page and the licence page, checked Dec 22, 2026, and docs/CREDITS.md lists each", () => {
    expect(FOOTAGE_CLIPS.map((c) => c.id)).toEqual(["8421355", "8345809", "7645744"]);
    const credits = readFileSync(join(root, "../docs/CREDITS.md"), "utf8");
    expect(credits).toContain(PEXELS_LICENCE);
    expect(readFileSync(join(root, "../docs/SOURCES.md"), "utf8")).toContain("docs/CREDITS.md");
    for (const loop of Object.values(OPENING_FOOTAGE)) expect(loop.clips).toBe(FOOTAGE_CLIPS);
    for (const c of FOOTAGE_CLIPS) {
      expect(c.source).toBe(`https://www.pexels.com/video/${c.id}/`);
      expect(c.licence).toBe("https://www.pexels.com/license/");
      expect(c.checkedOn).toBe("2026-12-22");
      expect(credits).toContain(c.source);
    }
  });

  it("the footer credits Pexels in English and French, and says the people shown aren't connected to Anna", () => {
    for (const d of [en, fr]) {
      expect(d.footer.footageLink).toBe("Pexels");
      expect(d.footer.footage.length).toBeGreaterThan(0);
      expect(d.footer.footageNote).toContain("{anna}");
    }
    expect(en.footer.footageNote).toMatch(/not connected/);
    expect(fr.footer.footageNote).toMatch(/aucun lien/);
    const footer = readFileSync(join(root, "components/SiteFooter.tsx"), "utf8");
    expect(footer).toContain("href={PEXELS_LICENCE}");
    expect(footer).toContain("t.footer.footageNote");
  });

  it("Reduce motion, data saver or a slow connection keeps one still", () => {
    expect(footageMayRun({ reduceMotion: false, saveData: false })).toBe(true);
    expect(footageMayRun({ reduceMotion: true, saveData: false })).toBe(false);
    expect(footageMayRun({ reduceMotion: false, saveData: true })).toBe(false);
    expect(footageMayRun({ reduceMotion: false, saveData: false, slow: true })).toBe(false);
  });
});

describe("the motion budget: one thing moves on its own at a time", () => {
  const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");
  const token = (name: string) => css.match(new RegExp(`--${name}: ([^;]+);`))?.[1].trim();
  const base = { still: false, introDone: true, stopped: false, footage: "playing" as FootageState, phone: true };

  it("intro first, then the footage; a tap stops everything; Reduce motion or data saver, nothing", () => {
    expect(selfMotion({ ...base, introDone: false })).toBe("intro");
    expect(selfMotion(base)).toBe("footage");
    expect(selfMotion({ ...base, stopped: true })).toBe("none");
    expect(selfMotion({ ...base, still: true })).toBe("none");
    expect(selfMotion({ ...base, still: true, introDone: false })).toBe("none");
    expect(footageWanted({ still: false, introDone: false, stopped: false })).toBe(false);
    expect(footageWanted({ still: false, introDone: true, stopped: false })).toBe(true);
    expect(footageWanted({ still: true, introDone: true, stopped: false })).toBe(false);
    expect(footageWanted({ still: false, introDone: true, stopped: true })).toBe(false);
  });

  it("the phone hovers only where the footage can't play, never beside it; the computer hero has no phone, so nothing", () => {
    expect(selfMotion({ ...base, footage: "loading" })).toBe("none");
    expect(selfMotion({ ...base, footage: "failed" })).toBe("hover");
    expect(selfMotion({ ...base, footage: "failed", phone: false })).toBe("none");
    expect(selfMotion({ ...base, footage: "off" })).toBe("none");
    expect(FOOTAGE_WAIT_MS).toBeGreaterThan(INTRO_MS);
  });

  it("the phone screen changes only on the footage's cuts", () => {
    expect((["none", "intro", "footage", "hover"] as const).filter(screenMayChange)).toEqual(["footage"]);
  });

  it("the intro's length matches the CSS: the hero's name step-aside, with the phone's fold and the stack's entrance inside it", () => {
    const ms = (name: string) => Number(token(name)!.replace("ms", ""));
    expect(ms("hero-intro")).toBe(INTRO_MS);
    expect(ms("logo-fold")).toBeLessThanOrEqual(INTRO_MS);
    expect(ms("hero-intro-late") + ms("dur-sheet")).toBeLessThanOrEqual(INTRO_MS);
  });

  it("the hover runs only when the section names it, a few px over 3 s, and Reduce motion stops it", () => {
    const rules = [...css.matchAll(/([^{}]+)\{[^{}]*animation: device-hover/g)].map((m) => m[1].replace(/\/\*[\s\S]*?\*\//g, "").trim());
    expect(rules).toEqual(['.opening[data-motion="hover"] .opening-device']);
    expect(token("opening-hover")).toBe("6px");
    expect(token("opening-hover-dur")).toBe("3s");
    const reduce = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce) {\n  .opening-screen-page"));
    expect(reduce.slice(0, reduce.indexOf("\n}\n"))).toContain(".opening-device { animation: none; }");
  });

  it("nothing in the hero turns by itself: the stack's turn comes only from drag, scroll or arrow keys", () => {
    const hero = readFileSync(join(__dirname, "../components/opening/OpeningHero.tsx"), "utf8");
    expect(hero).not.toMatch(/setInterval|requestAnimationFrame\(\s*(?:spin|turn)|setTimeout\([^)]*setTurn/);
    expect(css).not.toMatch(/\.hero-(stack|slab|layer)[^{]*\{[^}]*animation:[^}]*infinite/);
    expect(css).not.toMatch(/animation:[^;]*(spin|rotate)[^;]*infinite/);
  });

  it("the wash follows the Video README: 50 to 80% of #080814, darker top and bottom, the footage at saturate(.8)", () => {
    const wash = token("opening-wash")!;
    const linear = wash.slice(wash.indexOf("linear-gradient"));
    const alphas = [...linear.matchAll(/rgba\(8, 8, 20, ([\d.]+)\)/g)].map((m) => Number(m[1]));
    expect(alphas).toHaveLength(3);
    for (const a of alphas) expect(a >= 0.5 && a <= 0.8).toBe(true);
    expect(alphas[0]).toBeGreaterThan(alphas[1]);
    expect(alphas[2]).toBeGreaterThan(alphas[1]);
    expect(token("opening-footage-filter")).toBe("saturate(0.8)");
    expect(css).toMatch(/\.opening-poster, \.opening-clip \{[^}]*filter: var\(--opening-footage-filter\)/);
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
    expect(page).toContain("<OpeningStage footage={OPENING_FOOTAGE}");
    expect(page.indexOf("<OpeningStage")).toBeLessThan(page.indexOf("<OpeningPhone"));
    expect(page.indexOf("<OpeningHero")).toBeLessThan(page.indexOf("</OpeningStage>"));
    for (const f of ["components/opening/OpeningPhone.tsx", "components/opening/OpeningHero.tsx"]) {
      const src = readFileSync(join(root, f), "utf8");
      expect(src, f).not.toMatch(/opening-backdrop|<video|OPENING_FOOTAGE/);
    }
  });
});

describe("the stage in a page", () => {
  const play = vi.fn(() => Promise.resolve());
  afterEach(() => {
    document.body.innerHTML = "";
    vi.useRealTimers();
    play.mockClear();
  });

  async function mount({ reduce = false, phone = true, saveData = false } = {}) {
    vi.useFakeTimers();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: (q: string) => ({ matches: q.includes("reduced-motion") ? reduce : q.includes("max-width: 820px") ? phone : false, media: q, addEventListener() {}, removeEventListener() {} }),
    });
    Object.defineProperty(navigator, "connection", { configurable: true, value: { saveData } });
    Object.defineProperty(HTMLMediaElement.prototype, "play", { configurable: true, value: play });
    const { OpeningStage } = await import("../components/opening/OpeningStage");
    const r = render(OpeningStage, { footage: OPENING_FOOTAGE, labelledBy: "x", children: null });
    await act(async () => {});
    return r;
  }
  const section = (r: { container: HTMLElement }) => r.container.querySelector(".opening")!;
  const video = (r: { container: HTMLElement }) => r.container.querySelector("video");

  it("shows the still first, with no video, under one wash; the poster picks upright or wide by screen, with width and height", async () => {
    const r = await mount();
    expect(r.container.querySelectorAll(".opening > .opening-backdrop")).toHaveLength(1);
    expect(r.container.querySelector(".opening-backdrop > .opening-wash:last-child")).not.toBeNull();
    expect(video(r)).toBeNull();
    expect(section(r).getAttribute("data-motion")).toBe("intro");
    const source = r.container.querySelector("picture > source")!;
    expect(source.getAttribute("media")).toBe("(max-width: 820px), (max-width: 1023px) and (pointer: coarse)");
    expect(source.getAttribute("srcset")).toContain("opening-poster-phone-portrait-720x1280.jpg");
    expect([source.getAttribute("width"), source.getAttribute("height")]).toEqual(["720", "1280"]);
    const img = r.container.querySelector("picture > img.opening-poster")!;
    expect(img.getAttribute("src")).toContain("opening-poster-wide-1280x720.jpg");
    expect([img.getAttribute("width"), img.getAttribute("height"), img.getAttribute("alt")]).toEqual(["1280", "720", ""]);
    expect(img.getAttribute("fetchpriority")).toBe("high");
  });

  it("after the intro: the upright loop, muted, inline, looped, with its still as poster; the phone screen moves with its cuts", async () => {
    const r = await mount();
    await act(async () => {
      vi.advanceTimersByTime(INTRO_MS);
    });
    const v = video(r)!;
    expect(v.getAttribute("src")).toBe(OPENING_FOOTAGE.phone.src);
    expect(v.muted).toBe(true);
    expect(v.hasAttribute("muted")).toBe(true);
    expect(v.hasAttribute("playsinline")).toBe(true);
    expect(v.loop).toBe(true);
    expect(v.autoplay).toBe(true);
    expect(v.getAttribute("poster")).toBe(OPENING_FOOTAGE.phone.poster.src);
    expect([v.getAttribute("width"), v.getAttribute("height")]).toEqual(["720", "1280"]);
    expect(play).toHaveBeenCalled();
    expect(section(r).getAttribute("data-motion")).toBe("none");
    await act(async () => {
      v.dispatchEvent(new Event("playing"));
    });
    expect(section(r).getAttribute("data-motion")).toBe("footage");
  });

  it("where the footage can't play in time, the phone hovers instead, and nothing else moves", async () => {
    const r = await mount();
    await act(async () => {
      vi.advanceTimersByTime(INTRO_MS);
    });
    expect(video(r)).not.toBeNull();
    await act(async () => {
      vi.advanceTimersByTime(FOOTAGE_WAIT_MS);
    });
    expect(section(r).getAttribute("data-motion")).toBe("hover");
  });

  it("the computer hero gets the wide loop, and a tap anywhere stops it on the still", async () => {
    const r = await mount({ phone: false });
    await act(async () => {
      vi.advanceTimersByTime(INTRO_MS);
    });
    expect(video(r)?.getAttribute("src")).toBe(OPENING_FOOTAGE.wide.src);
    await act(async () => {
      window.dispatchEvent(new Event("pointerdown"));
    });
    expect(video(r)).toBeNull();
    expect(section(r).getAttribute("data-motion")).toBe("none");
  });

  it("Reduce motion or data saver keeps the still: no video, nothing moving", async () => {
    for (const opts of [{ reduce: true }, { saveData: true }]) {
      const r = await mount(opts);
      await act(async () => {
        vi.advanceTimersByTime(INTRO_MS + FOOTAGE_WAIT_MS);
      });
      expect(r.container.querySelector("img.opening-poster")).not.toBeNull();
      expect(video(r)).toBeNull();
      expect(section(r).getAttribute("data-motion")).toBe("none");
      document.body.innerHTML = "";
      vi.useRealTimers();
    }
  });
});
