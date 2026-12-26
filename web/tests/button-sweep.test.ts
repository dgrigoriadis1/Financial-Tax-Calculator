// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  CHROME_SELECTOR,
  CONTROL_SELECTOR,
  buildReport,
  effectsOf,
  flagsOf,
  readState,
  realBugs,
  scan,
  signature,
  skipReason,
  summaryMarkdown,
  type ClickResult,
  type ControlInfo,
  type PageState,
  type SizePart,
} from "../e2e/button-sweep-lib";

// The button sweep's rules (e2e/button-sweep.spec.ts runs them in a real browser in CI): what it skips and why,
// what counts as the same control, how a click's outcome is read, and the report it writes.

const ctl = (o: Partial<ControlInfo>): ControlInfo => ({
  kind: "button",
  label: "Go",
  href: null,
  chrome: false,
  submit: false,
  serverForm: false,
  langSwitch: false,
  download: false,
  targetBlank: false,
  disabled: false,
  offscreen: false,
  occurrence: 0,
  inModal: false,
  ...o,
});

describe("what the sweep skips", () => {
  it("never opens external, mail, phone or file links", () => {
    expect(skipReason(ctl({ kind: "link", href: "https://www.canada.ca/x" }), "/")).toMatch(/external/);
    expect(skipReason(ctl({ kind: "link", href: "//cdn.example.com/x" }), "/")).toMatch(/external/);
    expect(skipReason(ctl({ kind: "link", href: "mailto:a@b.c" }), "/")).toMatch(/mailto/);
    expect(skipReason(ctl({ kind: "link", href: "tel:5145550000" }), "/")).toMatch(/tel/);
    expect(skipReason(ctl({ kind: "link", href: "/template.xlsx" }), "/")).toMatch(/download/);
    expect(skipReason(ctl({ kind: "link", href: "/x", download: true }), "/")).toMatch(/download/);
    expect(skipReason(ctl({ kind: "link", href: "/api/calendar/abc" }), "/")).toMatch(/feed/);
  });
  it("clicks internal and in-page links", () => {
    expect(skipReason(ctl({ kind: "link", href: "/budget" }), "/")).toBeNull();
    expect(skipReason(ctl({ kind: "link", href: "#main" }), "/")).toBeNull();
  });
  it("records sign-out, downloads, deletes and sends without clicking", () => {
    expect(skipReason(ctl({ label: "Sign out" }), "/settings")).toMatch(/sign-out/);
    expect(skipReason(ctl({ label: "Download my details (Excel)" }), "/data")).toMatch(/download/);
    expect(skipReason(ctl({ label: "Delete my account and its data" }), "/account")).toMatch(/delete/);
    expect(skipReason(ctl({ label: "Remove my score" }), "/tools/credit-score")).toMatch(/delete/);
    expect(skipReason(ctl({ label: "Clear my details" }), "/data")).toMatch(/delete/);
    expect(skipReason(ctl({ label: "Send feedback", submit: true }), "/feedback")).toMatch(/Supabase/);
    expect(skipReason(ctl({ label: "Send my link", submit: true, serverForm: true }), "/sign-in")).toMatch(/Supabase/);
    expect(skipReason(ctl({ label: "Go", disabled: true }), "/")).toMatch(/disabled/);
    expect(skipReason(ctl({ kind: "link", href: "#main", offscreen: true }), "/")).toMatch(/off screen/);
  });
  it("still clicks the language switch and ordinary buttons", () => {
    expect(skipReason(ctl({ label: "Français", submit: true, serverForm: true, langSwitch: true }), "/")).toBeNull();
    expect(skipReason(ctl({ label: "Send what's left each payday here" }), "/budget")).toBeNull();
    expect(skipReason(ctl({ label: "Add a cost" }), "/budget")).toBeNull();
  });
});

describe("what counts as the same control", () => {
  it("keys shared chrome and internal links without the page, everything else per page", () => {
    const tab = ctl({ kind: "link", label: "Budget", href: "/budget", chrome: true });
    expect(signature(tab, "/")).toBe(signature(tab, "/faq"));
    const link = ctl({ kind: "link", label: "Open your budget", href: "/budget" });
    expect(signature(link, "/")).toBe(signature(link, "/dashboard"));
    const save = ctl({ label: "Save" });
    expect(signature(save, "/budget")).not.toBe(signature(save, "/net-worth"));
    expect(signature(save, "/budget", "Tools")).not.toBe(signature(save, "/budget"));
  });
});

const state = (o: Partial<PageState> = {}): PageState => ({
  url: "/budget",
  scrollY: 0,
  text: "Budget",
  nodes: 100,
  dialogs: 0,
  htmlAttrs: "data-look=glass",
  storage: "[]",
  target: { found: true, expanded: null, checked: null, pressed: null, selected: null, open: null },
  focus: "body",
  ...o,
});

describe("reading a click's outcome", () => {
  it("sees nothing when nothing changed but focus on the control", () => {
    expect(effectsOf(state(), state({ focus: "target" }), { route: "/budget" })).toEqual([]);
  });
  it("sees navigation, dialogs, expansion and state", () => {
    expect(effectsOf(state(), state({ url: "/tools" }), { route: "/budget" })).toEqual(["navigated"]);
    expect(effectsOf(state(), state({ dialogs: 1, focus: "dialog" }), { route: "/budget" })).toEqual(["dialog or sheet opened", "focus moved"]);
    const t = state().target;
    expect(effectsOf(state({ target: { ...t, expanded: "false" } }), state({ target: { ...t, expanded: "true" } }), { route: "/budget" })).toContain("expanded");
    expect(effectsOf(state({ target: { ...t, open: "true" } }), state({ target: { ...t, open: "false" } }), { route: "/budget" })).toContain("collapsed");
    expect(effectsOf(state({ target: { ...t, checked: "false" } }), state({ target: { ...t, checked: "true" } }), { route: "/budget" })).toContain("checked state changed");
    expect(effectsOf(state({ target: { ...t, selected: "false" } }), state({ target: { ...t, selected: "true" } }), { route: "/budget" })).toContain("selected tab changed");
  });
  it("sees text, layout, look, storage and scroll changes, and same-page links", () => {
    expect(effectsOf(state(), state({ text: "Budget saved" }), { route: "/budget" })).toEqual(["text changed"]);
    expect(effectsOf(state(), state({ text: "Budget saved" }), { route: "/budget", selfChangingText: true })).toEqual([]);
    expect(effectsOf(state(), state({ nodes: 120 }), { route: "/budget" })).toEqual(["layout changed"]);
    expect(effectsOf(state(), state({ htmlAttrs: "data-look=liquid" }), { route: "/budget" })).toEqual(["look or setting changed"]);
    expect(effectsOf(state(), state({ storage: '[["k","v"]]' }), { route: "/budget" })).toEqual(["saved on this device"]);
    expect(effectsOf(state(), state({ url: "/budget#main", scrollY: 400 }), { route: "/budget" })).toEqual(["scrolled"]);
    expect(effectsOf(state(), state(), { route: "/budget", href: "/budget" })).toEqual(["same-page link"]);
  });
});

const result = (o: Partial<ClickResult>): ClickResult => ({
  route: "/budget",
  size: "phone",
  kind: "button",
  label: "Add a cost",
  href: null,
  chrome: false,
  status: "clicked",
  effects: ["text changed"],
  consoleErrors: [],
  pageErrors: [],
  failedRequests: [],
  ms: 900,
  ...o,
});

describe("the report", () => {
  const part = (o: Partial<SizePart>): SizePart => ({ size: "phone", startedAt: "", finishedAt: "x", budgetMinutes: 9, loads: [], results: [], ...o });
  it("flags nothing-happened, errors and failed requests, and fails only on page errors and 5xx", () => {
    expect(flagsOf(result({ effects: [] }))).toEqual(["nothing happened"]);
    expect(flagsOf(result({ consoleErrors: ["x"], failedRequests: [{ status: 404, method: "GET", url: "/x" }] }))).toEqual(["console error", "4xx"]);
    const soft = part({ results: [result({ effects: [] }), result({ consoleErrors: ["warn"] }), result({ failedRequests: [{ status: 404, method: "GET", url: "/x" }] })] });
    expect(realBugs([soft])).toEqual([]);
    const hard = part({ results: [result({ pageErrors: ["boom"] }), result({ failedRequests: [{ status: 500, method: "POST", url: "/budget" }] })] });
    expect(realBugs([hard])).toHaveLength(2);
  });
  it("writes a summary with every page, a column per size and the problems first", () => {
    const phone = part({
      loads: [{ route: "/budget", size: "phone", status: 200, controls: 3, repeats: 1, pageErrors: [], consoleErrors: [], failedRequests: [], textChangesByItself: false }],
      results: [result({ effects: [] }), result({ label: "Sign out", status: "skipped", reason: "sign-out, not clicked", effects: [] })],
    });
    const computer = part({ size: "computer", results: [result({ size: "computer", effects: ["navigated"], navigatedTo: "/tools" })] });
    const report = buildReport([computer, phone], new Date("2026-12-26T12:00:00Z"));
    expect(report.sizes.map((p) => p.size)).toEqual(["phone", "computer"]);
    expect(report.totals).toMatchObject({ controls: 3, clicked: 2, skipped: 1, nothingHappened: 1, realBugs: 0 });
    const md = summaryMarkdown(report);
    expect(md).toContain("## Nothing visible happened (1)");
    expect(md).toContain("### /budget");
    expect(md).toContain("| Control | phone | computer |");
    expect(md).toContain("| Add a cost (button) | nothing visible happened [nothing happened] | navigated to /tools |");
    expect(md).toContain("skipped: sign-out, not clicked");
  });
});

describe("in the page", () => {
  const page = `
    <a class="skip-link" href="#main">Skip</a>
    <header class="site-header"><a href="/budget">Budget</a>
      <form method="post"><input type="hidden" name="$ACTION_ID_1"><button type="submit" lang="fr">Français</button></form>
      <form method="post"><input type="hidden" name="$ACTION_ID_2"><button type="submit">Sign out</button></form>
    </header>
    <main id="main">
      <button aria-expanded="false">More</button>
      <button>Add</button><button>Add</button>
      <button disabled>Save</button>
      <div role="switch" aria-checked="false" aria-label="Hide amounts"></div>
      <details><summary>Why</summary><p>Because</p></details>
      <a href="mailto:x@y.z">Write</a>
      <a href="https://example.com" target="_blank">Out</a>
      <div aria-hidden="true"><button>Ghost</button></div>
      <button class="gone">Hidden</button>
    </main>`;
  const setup = () => {
    document.body.innerHTML = page;
    // jsdom draws nothing, so give every element a box except the one meant to be hidden.
    for (const el of document.querySelectorAll<HTMLElement>("*")) {
      el.getBoundingClientRect = () => ({ width: el.classList.contains("gone") ? 0 : 20, height: el.classList.contains("gone") ? 0 : 20 }) as DOMRect;
    }
  };

  it("lists visible controls with their kind, label, place and form", () => {
    setup();
    const list = scan({ selector: CONTROL_SELECTOR, chrome: CHROME_SELECTOR }) as ControlInfo[];
    const labels = list.map((c) => `${c.kind}:${c.label}:${c.occurrence}`);
    expect(labels).toEqual([
      "link:Skip:0",
      "link:Budget:0",
      "button:Français:0",
      "button:Sign out:0",
      "button:More:0",
      "button:Add:0",
      "button:Add:1",
      "button:Save:0",
      "switch:Hide amounts:0",
      "summary:Why:0",
      "link:Write:0",
      "link:Out:0",
    ]);
    const fr = list.find((c) => c.label === "Français")!;
    expect(fr).toMatchObject({ chrome: true, submit: true, serverForm: true, langSwitch: true });
    expect(list.find((c) => c.label === "Save")!.disabled).toBe(true);
    expect(list.find((c) => c.label === "Skip")!.chrome).toBe(true);
    expect(list.find((c) => c.label === "More")!.chrome).toBe(false);
    expect(list.find((c) => c.label === "Out")!.targetBlank).toBe(true);
  });

  it("tags the asked-for control and reads its state", () => {
    setup();
    const ok = scan({ selector: CONTROL_SELECTOR, chrome: CHROME_SELECTOR, mark: { attr: "data-sweep-target", kind: "button", label: "Add", href: null, occurrence: 1 } });
    expect(ok).toBe(true);
    const tagged = document.querySelectorAll("[data-sweep-target]");
    expect(tagged).toHaveLength(1);
    expect(tagged[0]).toBe(document.querySelectorAll("main button")[2]);
    expect(scan({ selector: CONTROL_SELECTOR, chrome: CHROME_SELECTOR, mark: { attr: "data-sweep-target", kind: "button", label: "Nope", href: null, occurrence: 0 } })).toBe(false);

    scan({ selector: CONTROL_SELECTOR, chrome: CHROME_SELECTOR, mark: { attr: "data-sweep-target", kind: "summary", label: "Why", href: null, occurrence: 0 } });
    expect(readState().target).toMatchObject({ found: true, open: "false" });
    (document.querySelector("details") as HTMLDetailsElement).open = true;
    expect(readState().target.open).toBe("true");
  });

  // Button sweep, Dec 26: on the home page the search's result links (Dashboard, Budget...) share their names with links
  // on the page, so the sweep counted them among the page's and clicked the page's one behind the open dialog.
  it("while a modal dialog is open, lists and tags only the controls inside it, counted among themselves", () => {
    setup();
    document.body.insertAdjacentHTML(
      "beforeend",
      `<div role="dialog" aria-modal="true" aria-label="Search"><a href="/budget">Budget</a><a href="/faq">Questions</a><button>Close</button></div>`,
    );
    for (const el of document.querySelectorAll<HTMLElement>("[role=dialog], [role=dialog] *")) {
      el.getBoundingClientRect = () => ({ width: 20, height: 20 }) as DOMRect;
    }
    const list = scan({ selector: CONTROL_SELECTOR, chrome: CHROME_SELECTOR }) as ControlInfo[];
    expect(list.map((c) => `${c.kind}:${c.label}:${c.occurrence}`)).toEqual(["link:Budget:0", "link:Questions:0", "button:Close:0"]);
    expect(list.every((c) => c.inModal)).toBe(true);
    expect(scan({ selector: CONTROL_SELECTOR, chrome: CHROME_SELECTOR, mark: { attr: "data-sweep-target", kind: "link", label: "Budget", href: "/budget", occurrence: 0 } })).toBe(true);
    expect(document.querySelector("[data-sweep-target]")!.closest("[role=dialog]")).not.toBeNull();
    // Closed (hidden), the page is listed again.
    document.querySelector("[role=dialog]")!.setAttribute("hidden", "");
    const page = scan({ selector: CONTROL_SELECTOR, chrome: CHROME_SELECTOR }) as ControlInfo[];
    expect(page.some((c) => c.label === "More")).toBe(true);
    expect(page.some((c) => c.inModal)).toBe(false);
  });
});
