// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, click, render as mountOnce, type Rendered } from "./helpers/render";
import { en, fr } from "../lib/i18n/dictionaries";

// 20 small UI details (docs/design/ui-details.md, backlog 36), from Dimitri's Dec 22, 2026 reel "20 UI tips to
// send to Claude for better design". Smallest first: the shortcut hint (row 4), hit slop on small icons (row 13),
// Back closes an open sheet (row 12), swipe down to close (row 10), interruptible motion (row 11) and the stacks
// growing into their pages (row 9). The browser tests (e2e/ui-details.spec.ts) check them in a real page.

const nav = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard", useRouter: () => nav }));

const { PageSearch, isApple } = await import("../components/PageSearch");
const { NavToggle } = await import("../components/NavToggle");
const { TabPill } = await import("../components/TabPill");
const { HideAmountsToggle } = await import("../lib/ui/HideAmounts");
const { SWIPE_CLOSE_PX, atScrollTop, dragOffset, plainLinkTarget, swipeShouldClose } = await import("../lib/ui/sheet");
const { useStackTransition, viewTransitionsOn } = await import("../lib/ui/view-transition");

const root = join(__dirname, "..");
const read = (f: string) => readFileSync(join(root, f), "utf8");
const css = read("app/globals.css");
const reduce = css.slice(css.lastIndexOf("@media (prefers-reduced-motion: reduce) {"));

// Every render is unmounted after its test, so no sheet stays open (and holds a history entry) into the next.
const mounted: Rendered[] = [];
const render: typeof mountOnce = (type, props) => {
  const r = mountOnce(type, props);
  const unmount = r.unmount;
  let gone = false;
  r.unmount = () => {
    if (gone) return;
    gone = true;
    unmount();
  };
  mounted.push(r);
  return r;
};

afterEach(async () => {
  for (const r of mounted.splice(0)) r.unmount();
  if (vi.isFakeTimers()) act(() => {
    vi.runAllTimers();
  });
  vi.useRealTimers();
  await new Promise((res) => setTimeout(res, 5));
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  nav.replace.mockClear();
  nav.push.mockClear();
});

describe("row 4: the search button shows its shortcut", () => {
  const props = { pages: [{ href: "/budget", label: "Budget" }], label: en.nav.search, placeholder: "", empty: "", close: en.nav.close, shortcut: { apple: en.nav.shortcutApple, other: en.nav.shortcutOther } };

  it("names ⌘ on Apple devices and Ctrl elsewhere", () => {
    expect(isApple("MacIntel", "")).toBe(true);
    expect(isApple("iPhone", "")).toBe(true);
    expect(isApple("", "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)")).toBe(true);
    expect(isApple("macOS", "")).toBe(true);
    expect(isApple("Win32", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe(false);
    expect(isApple("Linux x86_64", "Mozilla/5.0 (X11; Linux x86_64)")).toBe(false);
    expect(isApple("Linux armv8l", "Mozilla/5.0 (Linux; Android 15)")).toBe(false);
    expect(en.nav.shortcutApple).toBe("⌘K");
    expect(en.nav.shortcutOther).toBe("Ctrl K");
    expect(fr.nav.shortcutOther).toBe("Ctrl K");
  });

  it("a key label with the shortcut, hidden from screen readers, which get aria-keyshortcuts instead", () => {
    const other = render(PageSearch, props);
    const button = other.container.querySelector("button")!;
    expect(button.querySelector("kbd.key-hint")!.textContent).toBe("Ctrl K");
    expect(button.querySelector("kbd")!.getAttribute("aria-hidden")).toBe("true");
    expect(button.getAttribute("aria-keyshortcuts")).toBe("Control+K");
    other.unmount();

    vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
    const mac = render(PageSearch, props);
    const macButton = mac.container.querySelector("button")!;
    expect(macButton.querySelector("kbd")!.textContent).toBe("⌘K");
    expect(macButton.getAttribute("aria-keyshortcuts")).toBe("Meta+K");
  });

  it("shows only with a mouse or trackpad, never on touch-only phones", () => {
    expect(css).toMatch(/\.key-hint \{ display: none;/);
    expect(css).toMatch(/@media \(any-hover: hover\) and \(any-pointer: fine\) \{ \.key-hint \{ display: inline-block; \} \}/);
  });
});

describe("row 13: every small icon has a 44 by 44 px tap area", () => {
  it("small buttons and icons get an invisible tap area at least var(--tap) square, centred on them", () => {
    expect(css).toMatch(/\.tap-area, \.btn-small, \.link-button, \.drag-handle \{ position: relative; \}/);
    expect(css).toMatch(/\.tap-area::after, \.btn-small::after, \.link-button::after, \.drag-handle::after \{ content: ""; position: absolute; left: 50%; top: 50%; width: max\(100%, var\(--tap\)\); height: max\(100%, var\(--tap\)\); transform: translate\(-50%, -50%\); \}/);
    expect(css).toMatch(/--tap: 44px;/);
  });

  it("the main icon buttons use it, or are 44 px or more themselves", () => {
    // Search and Hide amounts in the top bar.
    const search = render(PageSearch, { pages: [], label: "Search", placeholder: "", empty: "", close: "Close", shortcut: { apple: "⌘K", other: "Ctrl K" } });
    expect(search.container.querySelector("button")!.className).toMatch(/\btap-area\b/);
    const hide = render(HideAmountsToggle, { hideLabel: "Hide", showLabel: "Show" });
    expect(hide.container.querySelector("button")!.className).toMatch(/\blink-button\b/);
    // The stacks' arrows, the add-a-stack button and the drag handle on Home.
    const home = read("app/dashboard/DashboardView.tsx");
    expect(home).toMatch(/className="btn secondary btn-small" onClick=\{\(\) => slide\(-1\)\}/);
    expect(home).toMatch(/className="btn secondary btn-small" onClick=\{\(\) => slide\(1\)\}/);
    expect(home).toMatch(/<summary className="btn secondary btn-small btn-icon">/);
    expect(home).toMatch(/className="drag-handle"/);
    // Already big enough: the pin, the tab bar's tabs (52 px), the menu button and every full button.
    expect(css).toMatch(/\.pin-button \{[^}]*width: var\(--tap\); height: var\(--tap\);/);
    expect(css).toMatch(/\.tab-pill-tab \{\n\s*display: inline-grid; place-items: center; width: var\(--pill-tap\); height: var\(--pill-tap\);/);
    expect(css).toMatch(/--pill-tap: 52px;/);
    expect(css).toMatch(/\.nav-toggle \{[^}]*min-height: var\(--tap\)/);
    expect(css).toMatch(/\.btn \{[^}]*min-height: var\(--tap\)/);
  });
});

describe("row 12: Back closes an open sheet first", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/dashboard");
  });

  it("opening the phone menu adds one history entry on the same address; Back closes the menu and stays", async () => {
    vi.useFakeTimers();
    const before = window.history.length;
    const r = render(NavToggle, { label: en.nav.menu, children: createElement("ul", { id: "site-nav-list" }) });
    const toggle = r.container.querySelector("button")!;
    click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(window.history.length).toBe(before + 1);
    expect((window.history.state as { annaSheet?: boolean }).annaSheet).toBe(true);
    expect(window.location.pathname).toBe("/dashboard");
    // The back gesture: the browser moves off the sheet's entry and fires popstate.
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
    });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    const back = vi.spyOn(window.history, "back");
    act(() => {
      vi.runAllTimers();
    });
    // Back already took the entry off, so nothing more to undo.
    expect(back).not.toHaveBeenCalled();
  });

  it("closing it with its own button takes the entry back off, so Back leaves the page next time", () => {
    vi.useFakeTimers();
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const r = render(NavToggle, { label: en.nav.menu, children: createElement("ul", { id: "site-nav-list" }) });
    const toggle = r.container.querySelector("button")!;
    click(toggle);
    click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    act(() => {
      vi.runAllTimers();
    });
    expect(back).toHaveBeenCalledTimes(1);
  });

  it("a link followed with a sheet open replaces the sheet's entry, so history looks as it would without it", () => {
    vi.useFakeTimers();
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const r = render(NavToggle, { label: en.nav.menu, children: createElement("a", { href: "/budget#goals" }, "Budget") });
    const toggle = r.container.querySelector("button")!;
    click(toggle);
    const link = r.container.querySelector("a")!;
    const e = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    act(() => {
      link.dispatchEvent(e);
    });
    expect(e.defaultPrevented).toBe(true);
    expect(nav.replace).toHaveBeenCalledWith("/budget#goals");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    act(() => {
      vi.runAllTimers();
    });
    expect(back).not.toHaveBeenCalled();
  });

  it("two sheets open at once share one entry; Back closes the one opened last", () => {
    vi.useFakeTimers();
    const before = window.history.length;
    const menu = render(NavToggle, { label: en.nav.menu, children: createElement("ul") });
    const tools = render(TabPill, { labels: en.tabs, tools: [{ href: "/tools/benefits", label: "Benefits" }] });
    const menuButton = menu.container.querySelector("button")!;
    const toolsButton = tools.container.querySelector<HTMLButtonElement>('button[data-tab="tools"]')!;
    click(menuButton);
    click(toolsButton);
    expect(toolsButton.getAttribute("aria-expanded")).toBe("true");
    expect(window.history.length).toBe(before + 1);
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
    });
    expect(toolsButton.getAttribute("aria-expanded")).toBe("false");
    expect(menuButton.getAttribute("aria-expanded")).toBe("true");
    // The entry goes back on for the menu still open.
    expect((window.history.state as { annaSheet?: boolean }).annaSheet).toBe(true);
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
    });
    expect(menuButton.getAttribute("aria-expanded")).toBe("false");
  });

  it("is on the page search, the Tools list, the phone menu and the add-a-stack menu", () => {
    for (const f of ["components/PageSearch.tsx", "components/TabPill.tsx", "components/NavToggle.tsx", "app/dashboard/DashboardView.tsx"]) {
      expect(read(f), f).toMatch(/useBackClose\(/);
    }
  });
});

describe("row 12: which clicks count as following a link", () => {
  const origin = "http://localhost:3000";
  const clickOn = (attrs: Record<string, string>, init: MouseEventInit = {}) => {
    const a = document.createElement("a");
    for (const [k, v] of Object.entries(attrs)) a.setAttribute(k, v);
    const span = document.createElement("span");
    a.append(span);
    document.body.append(a);
    const e = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0, ...init });
    let found: URL | null = null;
    // Read it while the click is under way, then stop jsdom following the link.
    a.addEventListener("click", (ev) => {
      found = plainLinkTarget(ev, origin);
      ev.preventDefault();
    });
    span.dispatchEvent(e);
    return found as URL | null;
  };
  it("a plain click on a link to a page of this site, from anything inside the link", () => {
    expect(clickOn({ href: "/budget" })?.pathname).toBe("/budget");
    expect(clickOn({ href: "/tools/benefits#loan-heading" })?.hash).toBe("#loan-heading");
  });
  it("not with a modifier key, another button, a new tab, a download or another site", () => {
    expect(clickOn({ href: "/budget" }, { metaKey: true })).toBeNull();
    expect(clickOn({ href: "/budget" }, { ctrlKey: true })).toBeNull();
    expect(clickOn({ href: "/budget" }, { shiftKey: true })).toBeNull();
    expect(clickOn({ href: "/budget" }, { button: 1 })).toBeNull();
    expect(clickOn({ href: "/budget", target: "_blank" })).toBeNull();
    expect(clickOn({ href: "/data.csv", download: "" })).toBeNull();
    expect(clickOn({ href: "https://www.canada.ca/" })).toBeNull();
  });
});

describe("row 10: swipe down to close", () => {
  it("closes when pulled far enough, or flicked; otherwise settles back", () => {
    expect(SWIPE_CLOSE_PX).toBe(64);
    expect(swipeShouldClose(64, 1000)).toBe(true);
    expect(swipeShouldClose(40, 1000)).toBe(false);
    expect(swipeShouldClose(40, 50)).toBe(true);
    expect(swipeShouldClose(20, 10)).toBe(false);
    expect(swipeShouldClose(-80, 50)).toBe(false);
    expect(dragOffset(30.4)).toBe(30);
    expect(dragOffset(-10)).toBe(0);
  });

  it("only when what's under the finger is scrolled to its top, so a long list still scrolls", () => {
    const sheet = document.createElement("div");
    const list = document.createElement("ul");
    const item = document.createElement("li");
    list.append(item);
    sheet.append(list);
    expect(atScrollTop(item, sheet)).toBe(true);
    list.scrollTop = 40;
    expect(atScrollTop(item, sheet)).toBe(false);
    list.scrollTop = 0;
    sheet.scrollTop = 10;
    expect(atScrollTop(item, sheet)).toBe(false);
  });

  const touch = (el: Element, type: string, y: number | null) => {
    const e = new Event(type, { bubbles: true, cancelable: true });
    const touches = y === null ? [] : [{ clientX: 100, clientY: y, identifier: 1, target: el }];
    Object.defineProperty(e, "touches", { value: touches });
    act(() => {
      el.dispatchEvent(e);
    });
  };

  it("the Tools list follows the finger down and closes when let go", () => {
    const r = render(TabPill, { labels: en.tabs, tools: [{ href: "/tools/benefits", label: "Benefits" }] });
    const button = r.container.querySelector<HTMLButtonElement>('button[data-tab="tools"]')!;
    const sheet = r.container.querySelector<HTMLElement>("#tab-pill-tools")!;
    click(button);
    expect(sheet.hidden).toBe(false);
    touch(sheet, "touchstart", 300);
    touch(sheet, "touchmove", 340);
    expect(sheet.getAttribute("data-dragging")).toBe("true");
    expect(sheet.style.getPropertyValue("--sheet-drag")).toBe("40px");
    touch(sheet, "touchmove", 300 + SWIPE_CLOSE_PX + 10);
    touch(sheet, "touchend", null);
    expect(sheet.hidden).toBe(true);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(sheet.getAttribute("data-dragging")).toBeNull();
    expect(sheet.style.getPropertyValue("--sheet-drag")).toBe("");
  });

  it("a short pull settles back and stays open; a pull up does nothing", () => {
    const r = render(TabPill, { labels: en.tabs, tools: [{ href: "/tools/benefits", label: "Benefits" }] });
    const button = r.container.querySelector<HTMLButtonElement>('button[data-tab="tools"]')!;
    const sheet = r.container.querySelector<HTMLElement>("#tab-pill-tools")!;
    click(button);
    vi.spyOn(Event.prototype, "timeStamp", "get").mockReturnValue(0);
    touch(sheet, "touchstart", 300);
    touch(sheet, "touchmove", 210);
    expect(sheet.style.getPropertyValue("--sheet-drag")).toBe("");
    touch(sheet, "touchmove", 320);
    vi.spyOn(Event.prototype, "timeStamp", "get").mockReturnValue(1000);
    touch(sheet, "touchend", null);
    expect(sheet.hidden).toBe(false);
    expect(sheet.style.getPropertyValue("--sheet-drag")).toBe("");
  });

  it("the sheets move by --sheet-drag, with no transition while the finger is down", () => {
    expect(css).toMatch(/\.tab-pill-sheet \{ transform-origin: bottom center; transition: var\(--menu-move\); translate: 0 var\(--sheet-drag, 0\); \}/);
    expect(css).toMatch(/dialog\.page-search \{[^}]*translate: 0 var\(--sheet-drag, 0\); \}/);
    expect(css).toMatch(/dialog\.page-search\[data-dragging\], \.tab-pill-sheet\[data-dragging\] \{ transition: none; \}/);
    expect(read("components/PageSearch.tsx")).toMatch(/const swipe = useSwipeDown\(hide\);/);
  });
});

describe("row 11: menus and sheets reverse mid-move", () => {
  it("they open and close with transitions (display kept until the end), not one-way animations", () => {
    const tokens = css.split("/* @end-tokens")[0];
    expect(tokens).toMatch(/--menu-move: opacity var\(--dur-move\) var\(--ease\), transform var\(--dur-move\) var\(--ease\), translate var\(--dur-move\) var\(--ease\), display var\(--dur-move\) allow-discrete, overlay var\(--dur-move\) allow-discrete;/);
    expect(css).toMatch(/\.site-nav \.nav-list \{ opacity: 0; transform: var\(--menu-from\); transform-origin: top right; transition: var\(--menu-move\); \}/);
    expect(css).toMatch(/@starting-style \{ \.site-nav\.open \.nav-list \{ opacity: 0; transform: var\(--menu-from\); \} \}/);
    expect(css).toMatch(/dialog\.page-search \{ opacity: 0; transform: var\(--menu-from\); transform-origin: top center; transition: var\(--menu-move\);/);
    expect(css).toMatch(/@starting-style \{ dialog\.page-search\[open\] \{ opacity: 0; transform: var\(--menu-from\); \} \}/);
    expect(css).toMatch(/\.tab-pill-sheet\[hidden\] \{ opacity: 0; transform: var\(--sheet-from\); pointer-events: none; \}/);
    expect(css).toMatch(/\.add-menu::details-content \{[^}]*transition: opacity var\(--dur-move\) var\(--ease\), transform var\(--dur-move\) var\(--ease\), content-visibility var\(--dur-move\) allow-discrete; \}/);
    expect(css).not.toMatch(/menu-grow/);
  });

  it("with Reduce motion they only fade", () => {
    expect(reduce).toMatch(/\.site-nav \.nav-list, \.site-nav\.open \.nav-list, dialog\.page-search, dialog\.page-search\[open\], \.tab-pill-sheet, \.tab-pill-sheet\[hidden\], \.add-menu::details-content \{ transform: none; translate: none; \}/);
  });
});

describe("row 9: stacks grow into their pages", () => {
  it("only where the browser has View Transitions and Reduce motion is off", () => {
    const has = { startViewTransition: () => {} };
    expect(viewTransitionsOn(has, false)).toBe(true);
    expect(viewTransitionsOn(has, true)).toBe(false);
    expect(viewTransitionsOn({}, false)).toBe(false);
  });

  /** Clicks a link; says whether the page's own code stopped the browser following it (then stops jsdom following it). */
  const follow = (link: Element) => {
    let stopped = false;
    const last = (ev: Event) => {
      stopped = ev.defaultPrevented;
      ev.preventDefault();
    };
    window.addEventListener("click", last);
    act(() => {
      link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    });
    window.removeEventListener("click", last);
    return stopped;
  };

  function Row() {
    const grow = useStackTransition();
    return createElement(
      "div",
      { onClickCapture: grow },
      createElement("section", { className: "stack" }, createElement("a", { href: "/budget" }, "Open the budget")),
      createElement("a", { href: "/faq" }, "Outside a stack"),
    );
  }

  it("without View Transitions the link is followed as usual", () => {
    const r = render(Row, {});
    expect(follow(r.container.querySelector(".stack a")!)).toBe(false);
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("with them, the stack is named, the page changes, and the new page's main area takes the name", async () => {
    let update: (() => Promise<void>) | undefined;
    let finish!: () => void;
    const finished = new Promise<void>((res) => (finish = res));
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: (cb: () => Promise<void>) => {
        update = cb;
        return { ready: Promise.resolve(), finished, updateCallbackDone: Promise.resolve() };
      },
    });
    try {
      const r = render(Row, {});
      const stack = r.container.querySelector(".stack")!;
      expect(follow(r.container.querySelector('a[href="/faq"]')!)).toBe(false);
      expect(follow(stack.querySelector("a")!)).toBe(true);
      expect(stack.getAttribute("data-vt")).toBe("from");
      const changed = update!();
      expect(nav.push).toHaveBeenCalledWith("/budget");
      // The dashboard giving way is the sign the new page is in.
      r.unmount();
      await changed;
      expect(document.documentElement.getAttribute("data-vt")).toBe("into");
      finish();
      await finished;
      await Promise.resolve();
      expect(document.documentElement.getAttribute("data-vt")).toBeNull();
    } finally {
      delete (document as { startViewTransition?: unknown }).startViewTransition;
    }
  });

  it("the stack and the new page share one transition name, and Home's stacks row starts it", () => {
    expect(css).toMatch(/\.stack\[data-vt="from"\], html\[data-vt="into"\] #main \{ view-transition-name: anna-stack; \}/);
    expect(css).toMatch(/::view-transition-group\(anna-stack\) \{ animation-duration: var\(--dur-move\); animation-timing-function: var\(--ease-move\); \}/);
    expect(read("app/dashboard/DashboardView.tsx")).toMatch(/onClickCapture=\{growIntoPage\}/);
    expect(read("app/layout.tsx")).toMatch(/<main id="main"/);
  });
});
