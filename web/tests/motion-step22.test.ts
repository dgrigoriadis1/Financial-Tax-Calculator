// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, type Rendered } from "./helpers/render";

// Design step 22 (Dec 25), the last three motion pieces: the way back shrinks the page into its stack on Home,
// on/off switches slide in 160 ms, and the floating label (step 16) rises above the value.

const nav = vi.hoisted(() => ({ path: "/budget", replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path, useRouter: () => nav }));

const { HOME_PATH, OPENED_KEY, forgetsOpened, readOpened, shrinksBack, useStackReturn } = await import("../lib/ui/view-transition");

const root = join(__dirname, "..");
const read = (f: string) => readFileSync(join(root, f), "utf8");
const css = read("app/globals.css");
const reduce = css.slice(css.lastIndexOf("@media (prefers-reduced-motion: reduce) {"));

function Back() {
  useStackReturn();
  return createElement(
    "div",
    null,
    createElement("a", { href: "/dashboard" }, "Home"),
    createElement("a", { href: "/faq" }, "Help"),
  );
}

/** A fake View Transitions API that hands back the update callback, so a test can run it when it likes. */
function fakeTransitions() {
  const calls: (() => Promise<void>)[] = [];
  let finish!: () => void;
  const finished = new Promise<void>((res) => (finish = res));
  Object.defineProperty(document, "startViewTransition", {
    configurable: true,
    value: (cb: () => Promise<void>) => {
      calls.push(cb);
      return { ready: Promise.resolve(), finished, updateCallbackDone: Promise.resolve() };
    },
  });
  return { calls, finish, finished };
}

const mounted: Rendered[] = [];
afterEach(() => {
  mounted.splice(0).forEach((r) => r.unmount());
  delete (document as { startViewTransition?: unknown }).startViewTransition;
  sessionStorage.clear();
  document.documentElement.removeAttribute("data-vt");
  document.querySelectorAll(".stack").forEach((el) => el.remove());
  nav.path = "/budget";
  nav.push.mockReset();
  nav.replace.mockReset();
});

describe("the way back: the page shrinks into its stack on Home", () => {
  it("remembers only a well-formed stack and page, never Home itself", () => {
    expect(readOpened(JSON.stringify({ stack: "budget", path: "/budget" }))).toEqual({ stack: "budget", path: "/budget" });
    expect(readOpened(null)).toBeNull();
    expect(readOpened("not json")).toBeNull();
    expect(readOpened(JSON.stringify({ stack: 'x"]', path: "/budget" }))).toBeNull();
    expect(readOpened(JSON.stringify({ stack: "budget", path: "//evil.test" }))).toBeNull();
    expect(readOpened(JSON.stringify({ stack: "budget", path: HOME_PATH }))).toBeNull();
  });

  it("shrinks only from the page that stack opened, only to Home", () => {
    const opened = { stack: "budget", path: "/budget" };
    expect(shrinksBack(opened, "/budget", "/dashboard")).toBe(true);
    expect(shrinksBack(opened, "/faq", "/dashboard")).toBe(false);
    expect(shrinksBack(opened, "/budget", "/faq")).toBe(false);
    expect(shrinksBack(null, "/budget", "/dashboard")).toBe(false);
    // Moving on to another page forgets it; Home and the page itself keep it.
    expect(forgetsOpened(opened, "/faq")).toBe(true);
    expect(forgetsOpened(opened, "/budget")).toBe(false);
    expect(forgetsOpened(opened, "/dashboard")).toBe(false);
  });

  it("the way in remembers which stack opened which page", () => {
    expect(read("lib/ui/view-transition.ts")).toMatch(/keep\(\{ stack: id, path: url\.pathname \}\)/);
    expect(read("app/layout.tsx")).toMatch(/<StackReturn \/>/);
  });

  it("a link to Home names the page, moves, then names the stack once Home is in", async () => {
    const vt = fakeTransitions();
    sessionStorage.setItem(OPENED_KEY, JSON.stringify({ stack: "budget", path: "/budget" }));
    const r = render(Back, {});
    mounted.push(r);
    const ev = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    act(() => {
      r.container.querySelector('a[href="/dashboard"]')!.dispatchEvent(ev);
    });
    expect(ev.defaultPrevented).toBe(true);
    expect(document.documentElement.getAttribute("data-vt")).toBe("into");
    expect(vt.calls).toHaveLength(1);
    const changed = vt.calls[0]();
    expect(nav.push).toHaveBeenCalledWith("/dashboard");
    // Home arrives with its stacks.
    const stack = document.createElement("section");
    stack.className = "stack";
    stack.setAttribute("data-stack", "budget");
    document.body.appendChild(stack);
    nav.path = "/dashboard";
    r.rerender(Back, {});
    await changed;
    expect(document.documentElement.getAttribute("data-vt")).toBeNull();
    expect(stack.getAttribute("data-vt")).toBe("from");
    vt.finish();
    await vt.finished;
    await Promise.resolve();
    expect(stack.getAttribute("data-vt")).toBeNull();
  });

  /** Clicks a link; says whether our code stopped the browser following it (then stops jsdom following it). */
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

  it("a link elsewhere, or no View Transitions, is followed as usual", () => {
    sessionStorage.setItem(OPENED_KEY, JSON.stringify({ stack: "budget", path: "/budget" }));
    const r = render(Back, {});
    mounted.push(r);
    expect(follow(r.container.querySelector('a[href="/dashboard"]')!)).toBe(false);
    fakeTransitions();
    expect(follow(r.container.querySelector('a[href="/faq"]')!)).toBe(false);
    expect(nav.push).not.toHaveBeenCalled();
    expect(document.documentElement.getAttribute("data-vt")).toBeNull();
  });

  it("the browser's Back is held until the old page's picture is taken, then handed to the router", async () => {
    const vt = fakeTransitions();
    sessionStorage.setItem(OPENED_KEY, JSON.stringify({ stack: "budget", path: "/budget" }));
    const r = render(Back, {});
    mounted.push(r);
    const router = vi.fn();
    window.addEventListener("popstate", router);
    try {
      history.pushState({ __NA: true }, "", "/dashboard");
      act(() => {
        window.dispatchEvent(new PopStateEvent("popstate", { state: { __NA: true } }));
      });
      expect(router).not.toHaveBeenCalled();
      expect(document.documentElement.getAttribute("data-vt")).toBe("into");
      void vt.calls[0]();
      expect(router).toHaveBeenCalledTimes(1);
      expect((router.mock.calls[0][0] as PopStateEvent).state).toEqual({ __NA: true });
    } finally {
      window.removeEventListener("popstate", router);
      history.replaceState(null, "", "/");
    }
  });

  it("a Back the router didn't write, or with Reduce motion, is left alone", () => {
    fakeTransitions();
    sessionStorage.setItem(OPENED_KEY, JSON.stringify({ stack: "budget", path: "/budget" }));
    const r = render(Back, {});
    mounted.push(r);
    const router = vi.fn();
    window.addEventListener("popstate", router);
    const matchMedia = window.matchMedia;
    try {
      history.pushState(null, "", "/dashboard");
      act(() => {
        window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
      });
      expect(router).toHaveBeenCalledTimes(1);
      window.matchMedia = ((q: string) => ({ matches: q.includes("reduce"), media: q })) as unknown as typeof window.matchMedia;
      act(() => {
        window.dispatchEvent(new PopStateEvent("popstate", { state: { __NA: true } }));
      });
      expect(router).toHaveBeenCalledTimes(2);
      expect(document.documentElement.getAttribute("data-vt")).toBeNull();
    } finally {
      window.matchMedia = matchMedia;
      window.removeEventListener("popstate", router);
      history.replaceState(null, "", "/");
    }
  });

  it("shrinks in 240 ms, moving between places, and Reduce motion swaps at once", () => {
    expect(css).toMatch(/\.stack\[data-vt="from"\], html\[data-vt="into"\] #main \{ view-transition-name: anna-stack; \}/);
    expect(css).toMatch(/::view-transition-group\(anna-stack\) \{ animation-duration: var\(--dur-move\); animation-timing-function: var\(--ease-move\); \}/);
    expect(css).toMatch(/--dur-move: 240ms;/);
    expect(reduce).toMatch(/::view-transition-group\(\*\), ::view-transition-old\(\*\), ::view-transition-new\(\*\) \{ animation: none; \}/);
  });
});

describe("switches slide in 160 ms", () => {
  it("has the toggle token and slides the knob with it, moving between places", () => {
    expect(css).toMatch(/--dur-toggle: 160ms;/);
    expect(css).toMatch(/input\[type="checkbox"\]\.switch::before \{[^}]*transition: translate var\(--dur-toggle\) var\(--ease-move\);/);
    expect(css).toMatch(/input\[type="checkbox"\]\.switch:checked::before \{ translate: calc\(var\(--switch-w\) - var\(--switch-h\)\) 0;/);
  });
  it("keeps a 44 px tap target and takes every colour from tokens", () => {
    expect(css).toMatch(/\.switch-row \{ min-height: var\(--tap\); \}/);
    const rules = css.slice(css.indexOf("@end-tokens")).match(/[^}]*\.switch[^{]*\{[^}]*\}/g) ?? [];
    expect(rules.length).toBeGreaterThan(3);
    for (const rule of rules) expect(rule).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });
  it("uses the Tactile knob tokens in Tactile style", () => {
    expect(css).toMatch(/\[data-style="tactile"\] input\[type="checkbox"\]\.switch::before \{ width: var\(--tactile-knob\); height: var\(--tactile-knob\); background: var\(--tactile-knob-bg\); box-shadow: var\(--tactile-knob-shadow\); \}/);
  });
  it("doesn't slide with Reduce motion", () => {
    expect(reduce).toMatch(/input\[type="checkbox"\]\.switch::before, \.field-float > label \{ transition: none; \}/);
  });
  it("Compact view and Match my device are switches on the settings", () => {
    const picker = read("components/LookPicker.tsx");
    expect(picker).toMatch(/role="switch" className="switch" checked=\{compact\}/);
    expect(picker).toMatch(/role="switch" className="switch" checked=\{device\}/);
  });
});

describe("label moves up (design step 16)", () => {
  it("sits inside an empty field and rises above the value on focus or once filled", () => {
    expect(css).toMatch(/\.field-float:focus-within > label, \.field-float > input:not\(:placeholder-shown\) \+ label \{ transform: translateY\(var\(--field-float-lift\)\) scale\(var\(--field-float-scale\)\); \}/);
    expect(css).toMatch(/--field-float-h: 64px;/);
    expect(css).toMatch(/--radius-field: 16px;/);
    // 17 px to 13 px.
    expect(css).toMatch(/--field-float-scale: 0\.765;/);
    expect(13 / 17).toBeCloseTo(0.765, 3);
  });
  it("moves with transform only and keeps the label visible", () => {
    const label = css.match(/\.field-float > label \{[^}]*\}/)![0];
    expect(label).toMatch(/transition: transform var\(--dur-move\) var\(--ease\);/);
    expect(label).not.toMatch(/opacity: 0|visibility: hidden|display: none/);
  });
  it("is used on the sign-in email field, tied to its label, and never on money fields", () => {
    const form = read("app/sign-in/SignInForm.tsx");
    expect(form).toMatch(/<div className="field-float">\s*<input id="sign-in-email"[^>]*placeholder=" "/);
    expect(form).toMatch(/<label htmlFor="sign-in-email">\{t\.auth\.email\}<\/label>/);
    expect(read("components/MoneyInput.tsx")).not.toMatch(/field-float/);
  });
});
