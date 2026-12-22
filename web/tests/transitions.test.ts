// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, click, render } from "./helpers/render";
import { en } from "../lib/i18n/dictionaries";
import { DERIVED } from "../lib/profile/source";
import { EMPTY_STACKS, moveStack, parseStacks, pinStack, removeStack, visibleStacks } from "../lib/dashboard/stacks";

// Small transitions (docs/design/transitions.md, backlog item 28), from Dimitri's Dec 21, 2026
// reel "20 high craft transitions AI won't do unless you ask". Each one runs only after a tap,
// type or hover, uses the motion tokens and turns into a fade or nothing with Reduce motion.
// These tests check the state change behind each one (what a screen reader and the CSS key on);
// the browser tests check them in a real page in every look.

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ replace: () => {}, push: () => {} }) }));

const { StateLabel } = await import("../components/StateLabel");
const { CopyButton } = await import("../components/CopyButton");
const { UndoToast, TOAST_CLOSE_MS } = await import("../components/UndoToast");
const { NavToggle } = await import("../components/NavToggle");
const { HideAmountsProvider, HideAmountsToggle } = await import("../lib/ui/HideAmounts");
const { Figure } = await import("../components/Figure");

const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");
const reduce = css.slice(css.lastIndexOf("@media (prefers-reduced-motion: reduce) {"));

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("row 2: number pop-in", () => {
  it("nothing moves on first paint; a changed figure is drawn again with data-pop", () => {
    const props = { locale: "en" as const, labels: en.figure, source: DERIVED, amount: 1200 };
    const r = render(Figure, props);
    const num = () => r.container.querySelector(".figure-num")!;
    expect(num().getAttribute("data-pop")).toBeNull();
    const first = num();
    r.rerender(Figure, { ...props, amount: 1500 });
    expect(num().getAttribute("data-pop")).toBe("true");
    expect(num()).not.toBe(first);
    expect(num().textContent).toBe("$1,500");
    r.rerender(Figure, { ...props, amount: 1500, line: undefined });
    expect(num().textContent).toBe("$1,500");
  });
});

describe("row 3 and 7: text state swaps and the success check", () => {
  it("Save, Saving, Saved: one short live line, with a check only once saved", () => {
    const labels = { idle: en.tax.save, busy: en.tax.saving, done: en.tax.savedShort };
    const r = render(StateLabel, { state: "idle" as const, ...labels });
    const live = () => r.container.querySelector(".state-label")!;
    expect(live().getAttribute("aria-live")).toBe("polite");
    expect(live().getAttribute("aria-atomic")).toBe("true");
    expect(live().textContent).toBe("Save this estimate");
    expect(r.container.querySelector(".success-check")).toBeNull();
    r.rerender(StateLabel, { state: "busy" as const, ...labels });
    expect(live().getAttribute("data-state")).toBe("busy");
    expect(live().textContent).toBe("Saving");
    r.rerender(StateLabel, { state: "done" as const, ...labels });
    expect(live().textContent).toBe("Saved");
    expect(r.container.querySelector(".success-check")).not.toBeNull();
  });

  it("Copy turns into Copied and the copy icon into a check, then back", async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const r = render(CopyButton, { text: "plan", label: "Copy", doneLabel: "Copied" });
    const button = r.container.querySelector("button")!;
    expect(button.textContent).toBe("Copy");
    await act(async () => {
      button.click();
    });
    expect(writeText).toHaveBeenCalledWith("plan");
    expect(button.getAttribute("data-state")).toBe("done");
    expect(button.textContent).toBe("Copied");
    expect(button.querySelector(".icon-swap")!.getAttribute("data-active")).toBe("true");
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(button.textContent).toBe("Copy");
    expect(button.querySelector(".icon-swap")!.getAttribute("data-active")).toBe("false");
  });
});

describe("row 6: icon swap", () => {
  it("Hide amounts closes the eye and says it is pressed", () => {
    const Wrapped = () => createElement(HideAmountsProvider, null, createElement(HideAmountsToggle, { hideLabel: en.nav.hideAmounts, showLabel: en.nav.showAmounts }));
    const r = render(Wrapped, {});
    const button = r.container.querySelector("button")!;
    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(button.querySelector(".icon-swap")!.getAttribute("data-active")).toBe("false");
    click(button);
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(button.textContent).toBe(en.nav.showAmounts);
    expect(button.querySelector(".icon-swap")!.getAttribute("data-active")).toBe("true");
    expect(button.querySelector('[data-icon="eye-off"]')).not.toBeNull();
  });
});

describe("row 16: menu morph", () => {
  it("the phone menu opens from its button: aria-expanded, the open class and menu lines turned into a close mark", () => {
    const r = render(NavToggle, { label: en.nav.menu, children: createElement("ul", { id: "site-nav-list" }) });
    const button = r.container.querySelector("button")!;
    expect(button.getAttribute("aria-expanded")).toBe("false");
    click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(r.container.querySelector("nav")!.className).toBe("site-nav open");
    expect(button.querySelector(".icon-swap")!.getAttribute("data-active")).toBe("true");
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });
});

describe("row 17: toast open and close", () => {
  beforeEach(() => vi.useFakeTimers());

  it("Undo acts at once; the toast fades out and only then goes", () => {
    const onUndo = vi.fn();
    const onDone = vi.fn();
    const r = render(UndoToast, { message: "Removed Rent.", undoLabel: "Undo", onUndo, onDone });
    const toast = () => r.container.querySelector(".toast")!;
    expect(toast().getAttribute("data-state")).toBe("open");
    click(toast().querySelector("button"));
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(toast().getAttribute("data-state")).toBe("closing");
    expect(onDone).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(TOAST_CLOSE_MS);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("closes by itself after 8 seconds, with the same fade", () => {
    const onDone = vi.fn();
    const r = render(UndoToast, { message: "Removed Rent.", undoLabel: "Undo", onUndo: vi.fn(), onDone });
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(r.container.querySelector(".toast")!.getAttribute("data-state")).toBe("closing");
    act(() => {
      vi.advanceTimersByTime(TOAST_CLOSE_MS);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});

describe("row 18: pin a stack (a like, adapted)", () => {
  it("pins a stack to the front, keeps it there, and unpins it in place", () => {
    const shown = ["found", "pay", "budget", "profile"] as const;
    const prefs = { ...EMPTY_STACKS, order: [...shown] };
    const pinned = pinStack(prefs, [...shown], "budget");
    expect(pinned.pinned).toBe("budget");
    expect(visibleStacks(pinned)).toEqual(["budget", "found", "pay", "profile"]);
    // Saved and read back, the pin stays.
    expect(parseStacks(JSON.parse(JSON.stringify(pinned))).pinned).toBe("budget");
    const unpinned = pinStack(pinned, visibleStacks(pinned), "budget");
    expect(unpinned.pinned).toBeUndefined();
    expect(visibleStacks(unpinned)[0]).toBe("budget");
  });

  it("moving the pinned stack, or removing it, lets the pin go", () => {
    const shown = ["found", "pay", "budget"] as const;
    const pinned = pinStack({ ...EMPTY_STACKS, order: [...shown] }, [...shown], "pay");
    expect(moveStack(pinned, visibleStacks(pinned), "pay", 1).pinned).toBeUndefined();
    expect(removeStack(pinned, visibleStacks(pinned), "pay").pinned).toBeUndefined();
    expect(removeStack(pinned, visibleStacks(pinned), "budget").pinned).toBe("pay");
  });

  it("a stored pin for a stack that isn't shown is dropped", () => {
    expect(parseStacks({ custom: true, order: ["pay"], hidden: [], pinned: "gains" }).pinned).toBeUndefined();
    expect(parseStacks({ custom: true, order: ["pay"], hidden: [], pinned: "nope" }).pinned).toBeUndefined();
  });

  it("the dashboard's pin button says whether it is pinned, and only a new pin settles in", () => {
    const src = readFileSync(join(__dirname, "../app/dashboard/DashboardView.tsx"), "utf8");
    expect(src).toMatch(/className="pin-button"\s+aria-pressed=\{pinned\}/);
    expect(src).toMatch(/data-pop=\{pop \? "true" : undefined\}/);
  });
});

describe("the CSS behind each transition", () => {
  const rule = (selector: string) => {
    const at = css.indexOf(`${selector} {`);
    return at < 0 ? "" : css.slice(at, css.indexOf("}", at) + 1);
  };

  it("uses only the motion tokens", () => {
    for (const s of [".figure-num[data-pop]", ".add-plus", ".icon-swap > .icon", ".home-stack-layers li", '.toast[data-state="closing"]', '[aria-invalid="true"]', ".pin-button[data-pop] .icon", ".learn-more::after"]) {
      expect(rule(s), s).toMatch(/var\(--dur-(press|move|sheet)\) var\(--ease\)/);
    }
  });

  it("each one is there", () => {
    expect(rule(".add-menu[open] .add-plus")).toMatch(/rotate\(45deg\)/); // row 5
    expect(css).toMatch(/@keyframes check-draw/); // row 7
    expect(css).toMatch(/\.home-stack-layers:hover li \{ transform:/); // row 9
    expect(rule('[aria-invalid="true"]')).toMatch(/field-shake/); // row 10
    // Row 16, now a transition so it reverses mid-move (backlog 36, docs/design/ui-details.md row 11).
    expect(css).toMatch(/\.site-nav \.nav-list \{ opacity: 0; transform: var\(--menu-from\); transform-origin: top right; transition: var\(--menu-move\); \}/);
    expect(rule('.toast[data-state="closing"]')).toMatch(/toast-out/); // row 17
    expect(css).toMatch(/\.toast \{ animation: toast-in var\(--dur-move\) var\(--ease\); \}/);
    expect(css).toMatch(/summary:hover \.learn-more::after/); // row 19
    expect(rule('input[type="checkbox"]:checked::before')).toMatch(/clip-path: inset\(0 0 0 0\)/); // row 20
  });

  it("only transform and opacity move (and the tick's clip and stroke), so nothing shifts the layout", () => {
    const frames = [...css.matchAll(/@keyframes ([\w-]+) \{([\s\S]*?)\}\s*\}/g)];
    const ours = frames.filter((m) => ["fade-in", "fade-out", "num-pop", "swap-in", "check-draw", "field-shake", "toast-in", "toast-out", "pin-pop"].includes(m[1]));
    expect(ours.length).toBe(9);
    for (const m of ours) {
      const props = [...m[2].matchAll(/([a-z-]+)\s*:/g)].map((p) => p[1]);
      expect(props.every((p) => ["opacity", "transform", "stroke-dashoffset"].includes(p)), m[1]).toBe(true);
    }
  });

  it("Reduce motion turns every one into a fade or nothing", () => {
    for (const s of [".icon-swap > .icon", ".add-plus", ".learn-more::after", 'input[type="checkbox"]::before', ".home-stack-layers li", ".figure-num[data-pop]", ".state-label:not([data-state=\"idle\"]) .state-text", ".add-menu::details-content", ".site-nav.open .nav-list", "dialog.page-search[open]", ".tab-pill-sheet", ".pin-button[data-pop] .icon", '[aria-invalid="true"]', ".success-check path", ".toast"]) {
      expect(reduce.includes(s), s).toBe(true);
    }
  });

  it("the 'Show the math' summaries carry the sliding underline, and the error fields point to their message", () => {
    for (const f of ["app/check/MoneyCheck.tsx", "app/tools/next-1000/Next1000.tsx"]) {
      expect(readFileSync(join(__dirname, "..", f), "utf8")).toMatch(/<summary><span className="learn-more">\{t\.check\.showMath\}<\/span><\/summary>/);
    }
    for (const [f, id] of [["app/budget/statement/StatementUpload.tsx", "statement-error"], ["app/tools/capital-gains/GainsTracker.tsx", "gains-error"], ["app/net-worth/NetWorthView.tsx", "mix-error"]]) {
      const src = readFileSync(join(__dirname, "..", f), "utf8");
      expect(src, f).toMatch(new RegExp(`aria-invalid=\\{[^}]+\\} aria-describedby=\\{[^}]*"${id}"`));
      expect(src, f).toContain(`id="${id}"`);
    }
  });
});
