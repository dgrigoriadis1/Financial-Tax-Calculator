// The button sweep's rules and report, kept free of Playwright so the unit tests (tests/button-sweep.test.ts)
// can check them. The browser side is e2e/button-sweep.spec.ts; how to read the report is in docs/TESTING.md.
// Dimitri, Dec 25, 2026: every button is clicked and what it does is observed and analyzed.

export const SIZES = [
  { name: "phone", width: 390, height: 844 },
  { name: "ipad", width: 820, height: 1180 },
  { name: "computer", width: 1440, height: 900 },
] as const;
export type SizeName = (typeof SIZES)[number]["name"];

/** Everything the sweep looks at. Links of every kind are listed so the ones it doesn't open are recorded with why. */
export const CONTROL_SELECTOR = [
  "a[href]",
  "button",
  '[role="button"]',
  '[role="switch"]',
  '[role="tab"]',
  "summary",
  'input[type="submit"]',
  'input[type="button"]',
].join(", ");

/** The parts of the page every route shares (layout.tsx): clicked once per size, on the first page that shows them. */
export const CHROME_SELECTOR = ".site-header, .tab-pill, .site-footer, .skip-link, .back-to-top";

/** What the page tells the sweep about one control, read in the browser. */
export type ControlInfo = {
  kind: string; // link, button, switch, tab, summary
  label: string;
  href: string | null; // the raw href attribute, for links
  chrome: boolean; // inside the shared header, tab bar or footer
  submit: boolean; // a submit button inside a form
  serverForm: boolean; // that form posts to a server action (Next renders a $ACTION hidden field)
  langSwitch: boolean; // the language switch: a submit with a lang attribute
  download: boolean; // a link with a download attribute
  targetBlank: boolean;
  disabled: boolean; // disabled or aria-disabled when the page loaded
  offscreen: boolean; // placed above or left of the page, as a skip link is until it gets keyboard focus
  occurrence: number; // which visible control with the same kind, label and href this is (0 = first)
  inModal: boolean; // inside an open modal dialog (the page search); while one is open, only its controls are listed
};

/** Routes whose form posts to Supabase, which CI has no keys for. */
const SENDING_ROUTES = ["/feedback", "/sign-in", "/budget/shared/join"];

const FILE_EXT = /\.(pdf|xlsx?|csv|ics|zip|png|jpe?g|svg|json|txt|webp)(\?|#|$)/i;
const SIGN_OUT = /^(sign out|log out|se déconnecter|déconnexion)\b/i;
const DOWNLOAD = /download|télécharg|\bexport|exporter|\(excel\)|\.xlsx|\.csv|\.ics/i;
const DESTRUCTIVE = /\b(delete|remove|erase|forget|wipe|reset)\b|clear my|leave the|stop sharing|supprimer|effacer|retirer|oublier|réinitialiser|quitter/i;
const SHARES = /\binvite|inviter|share my|partager mes/i;

/** Why a control isn't clicked, or null when it is. */
export function skipReason(c: ControlInfo, route: string): string | null {
  if (c.disabled) return "disabled when the page loaded";
  if (c.offscreen) return "kept off screen until it gets keyboard focus (a skip link), not clickable by mouse";
  if (c.kind === "link" && c.href !== null) {
    const href = c.href.trim();
    if (/^mailto:/i.test(href)) return "email link (mailto), not opened";
    if (/^tel:/i.test(href)) return "phone link (tel), not opened";
    if (/^(https?:)?\/\//i.test(href)) return "external link, not opened";
    if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return `not a web page link (${href.split(":")[0]}:), not opened`;
    if (c.download || FILE_EXT.test(href)) return "file download link, recorded and not clicked";
    if (/^\/api\//.test(href)) return "file or feed link (/api), recorded and not clicked";
  }
  if (SIGN_OUT.test(c.label)) return "sign-out, not clicked";
  if (c.kind !== "link" && DOWNLOAD.test(c.label)) return "file download button, recorded and not clicked";
  if (c.kind !== "link" && DESTRUCTIVE.test(c.label)) return "could delete saved data, and an Undo can't be checked before clicking";
  if (c.submit && c.serverForm && !c.langSwitch) return "sends a form to the server, which posts to Supabase (CI has no Supabase), not clicked";
  if (c.submit && SENDING_ROUTES.includes(route) && !c.langSwitch) return "sends a form that posts to Supabase (CI has no Supabase), not clicked";
  if (c.kind !== "link" && SHARES.test(c.label)) return "creates an invite or shares data through the server, not clicked";
  return null;
}

/**
 * The key that says two controls are the same. Shared chrome and internal links do the same thing on every page,
 * so they're keyed without the route and clicked once per size; other controls are keyed per route.
 */
export function signature(c: Pick<ControlInfo, "kind" | "label" | "href" | "chrome">, route: string, via?: string): string {
  const base = `${c.kind}|${c.label}|${c.href ?? ""}${via ? `|via ${via}` : ""}`;
  if (c.chrome) return `chrome|${base}`;
  if (c.kind === "link" && c.href && c.href.startsWith("/") && !c.href.startsWith("//")) return `link|${base}`;
  return `${route}|${base}`;
}

/** What the sweep reads from the page just before and just after a click. */
export type PageState = {
  url: string; // path, search and hash
  scrollY: number;
  text: string;
  nodes: number;
  dialogs: number; // visible dialogs and sheets
  htmlAttrs: string; // the <html> element's attributes (look, style, theme)
  storage: string; // localStorage and sessionStorage
  target: { found: boolean; expanded: string | null; checked: string | null; pressed: string | null; selected: string | null; open: string | null };
  focus: string; // "target" when focus is on the clicked control, "body" when on nothing, else a short description
};

export type Effect =
  | "navigated"
  | "same-page link"
  | "new tab opened"
  | "download started"
  | "browser dialog"
  | "dialog or sheet opened"
  | "dialog or sheet closed"
  | "expanded"
  | "collapsed"
  | "checked state changed"
  | "pressed state changed"
  | "selected tab changed"
  | "text changed"
  | "layout changed"
  | "look or setting changed"
  | "saved on this device"
  | "scrolled"
  | "focus moved";

/** Compares the page before and after a click. An empty list means nothing visible happened. */
export function effectsOf(before: PageState, after: PageState, opts: { href?: string | null; route: string; selfChangingText?: boolean } = { route: "/" }): Effect[] {
  const out: Effect[] = [];
  const path = (u: string) => u.split("#")[0].split("?")[0];
  if (after.url.split("#")[0] !== before.url.split("#")[0]) out.push("navigated");
  else if (opts.href && opts.href.startsWith("/") && path(opts.href) === path(before.url) && !opts.href.includes("#")) out.push("same-page link");
  if (after.dialogs > before.dialogs) out.push("dialog or sheet opened");
  if (after.dialogs < before.dialogs) out.push("dialog or sheet closed");
  const t0 = before.target;
  const t1 = after.target;
  if (t0.found && t1.found) {
    if (t0.expanded !== t1.expanded || t0.open !== t1.open) out.push(t1.expanded === "true" || t1.open === "true" ? "expanded" : "collapsed");
    if (t0.checked !== t1.checked) out.push("checked state changed");
    if (t0.pressed !== t1.pressed) out.push("pressed state changed");
    if (t0.selected !== t1.selected) out.push("selected tab changed");
  }
  if (!out.includes("navigated")) {
    if (after.text !== before.text && !opts.selfChangingText) out.push("text changed");
    else if (after.nodes !== before.nodes) out.push("layout changed");
    if (after.htmlAttrs !== before.htmlAttrs) out.push("look or setting changed");
    if (Math.abs(after.scrollY - before.scrollY) > 4) out.push("scrolled");
    if (after.url !== before.url && path(after.url) === path(before.url)) out.push("scrolled");
  }
  if (after.storage !== before.storage) out.push("saved on this device");
  if (!out.includes("navigated") && after.focus !== before.focus && after.focus !== "target" && after.focus !== "body") out.push("focus moved");
  return [...new Set(out)];
}

export type ClickResult = {
  route: string;
  size: SizeName;
  kind: string;
  label: string;
  href: string | null;
  chrome: boolean;
  via?: string; // the control clicked first to show this one (a sheet, menu or section it sits in)
  status: "clicked" | "skipped" | "not-found" | "click-failed" | "not-reached";
  reason?: string;
  effects: string[];
  navigatedTo?: string;
  consoleErrors: string[];
  pageErrors: string[];
  failedRequests: { status: number; method: string; url: string }[];
  ms: number;
};

export type RouteLoad = {
  route: string;
  size: SizeName;
  status: number | null;
  controls: number; // controls found on the page
  repeats: number; // controls not clicked again because the same one was already clicked
  pageErrors: string[];
  consoleErrors: string[];
  failedRequests: { status: number; method: string; url: string }[];
  textChangesByItself: boolean;
};

export type SizePart = {
  size: SizeName;
  startedAt: string;
  finishedAt: string | null;
  budgetMinutes: number;
  loads: RouteLoad[];
  results: ClickResult[];
};

export type Report = {
  generatedAt: string;
  sizes: SizePart[];
  totals: Record<string, number>;
};

/** A result's flags, as the summary shows them. */
export function flagsOf(r: ClickResult): string[] {
  const f: string[] = [];
  if (r.status === "clicked" && r.effects.length === 0) f.push("nothing happened");
  if (r.status === "click-failed") f.push("click failed");
  if (r.status === "not-found") f.push("not found again");
  if (r.pageErrors.length) f.push("PAGE ERROR");
  if (r.failedRequests.some((q) => q.status >= 500)) f.push("5XX");
  if (r.consoleErrors.length) f.push("console error");
  if (r.failedRequests.some((q) => q.status >= 400 && q.status < 500)) f.push("4xx");
  return f;
}

/** The real bugs that fail the test: page errors and 5xx responses, on load or after a click. */
export function realBugs(parts: SizePart[]): string[] {
  const out: string[] = [];
  for (const p of parts) {
    for (const l of p.loads) {
      for (const e of l.pageErrors) out.push(`${p.size} ${l.route} on load: page error: ${e}`);
      for (const q of l.failedRequests.filter((x) => x.status >= 500)) out.push(`${p.size} ${l.route} on load: ${q.status} ${q.method} ${q.url}`);
      if (l.status !== null && l.status >= 500) out.push(`${p.size} ${l.route}: page answered ${l.status}`);
    }
    for (const r of p.results) {
      for (const e of r.pageErrors) out.push(`${p.size} ${r.route} "${r.label}": page error: ${e}`);
      for (const q of r.failedRequests.filter((x) => x.status >= 500)) out.push(`${p.size} ${r.route} "${r.label}": ${q.status} ${q.method} ${q.url}`);
    }
  }
  return out;
}

export function buildReport(parts: SizePart[], now = new Date()): Report {
  const order = SIZES.map((s) => s.name as string);
  const sizes = [...parts].sort((a, b) => order.indexOf(a.size) - order.indexOf(b.size));
  const all = sizes.flatMap((p) => p.results);
  const totals: Record<string, number> = {
    controls: all.length,
    clicked: all.filter((r) => r.status === "clicked").length,
    skipped: all.filter((r) => r.status === "skipped").length,
    nothingHappened: all.filter((r) => r.status === "clicked" && r.effects.length === 0).length,
    clickFailed: all.filter((r) => r.status === "click-failed").length,
    notFound: all.filter((r) => r.status === "not-found").length,
    notReached: all.filter((r) => r.status === "not-reached").length,
    withErrors: all.filter((r) => r.pageErrors.length || r.consoleErrors.length).length,
    withFailedRequests: all.filter((r) => r.failedRequests.length).length,
    realBugs: realBugs(sizes).length,
  };
  return { generatedAt: now.toISOString(), sizes, totals };
}

/** A Markdown table cell: backslashes first, then pipes, so a label can't break the table. */
const cell = (s: string) => s.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
const short = (s: string, n = 140) => (s.length > n ? `${s.slice(0, n - 3)}...` : s);

function outcomeText(r: ClickResult): string {
  if (r.status === "skipped") return `skipped: ${r.reason}`;
  if (r.status === "not-reached") return "not reached (time budget)";
  if (r.status === "not-found") return `not found again${r.reason ? `: ${r.reason}` : ""}`;
  if (r.status === "click-failed") return `click failed: ${r.reason ?? ""}`;
  const parts = r.effects.map((e) => (e === "navigated" && r.navigatedTo ? `navigated to ${r.navigatedTo}` : e));
  return parts.length ? parts.join(", ") : "nothing visible happened";
}

/** The Markdown summary: what needs a look first, then every page with one column per size. */
export function summaryMarkdown(report: Report): string {
  const L: string[] = [];
  const t = report.totals;
  const sizeNames = report.sizes.map((p) => p.size);
  L.push("# Button sweep");
  L.push("");
  L.push(`Generated ${report.generatedAt}. Sizes: ${report.sizes.map((p) => `${p.size}${p.finishedAt ? "" : " (did not finish)"}`).join(", ")}.`);
  L.push("");
  L.push(
    `${t.controls} controls: ${t.clicked} clicked, ${t.skipped} skipped, ${t.notReached} not reached. ` +
      `Of those clicked: ${t.nothingHappened} did nothing visible, ${t.clickFailed} could not be clicked, ${t.notFound} were not found again. ` +
      `${t.withErrors} had console or page errors, ${t.withFailedRequests} had failed requests. Real bugs (page errors, 5xx): ${t.realBugs}.`,
  );
  L.push("");

  const bugs = realBugs(report.sizes);
  L.push("## Real bugs (these fail the test)");
  L.push("");
  L.push(bugs.length ? bugs.map((b) => `- ${short(cell(b), 300)}`).join("\n") : "None.");
  L.push("");

  const all = report.sizes.flatMap((p) => p.results);
  const look = (title: string, rows: ClickResult[], why: (r: ClickResult) => string) => {
    L.push(`## ${title} (${rows.length})`);
    L.push("");
    if (!rows.length) L.push("None.");
    else {
      L.push("| Page | Size | Control | Detail |");
      L.push("| --- | --- | --- | --- |");
      for (const r of rows) L.push(`| ${r.route} | ${r.size} | ${cell(short(r.label, 60))} (${r.kind}${r.via ? `, inside "${cell(short(r.via, 40))}"` : ""}) | ${cell(short(why(r)))} |`);
    }
    L.push("");
  };
  look("Errors after a click", all.filter((r) => r.pageErrors.length || r.consoleErrors.length), (r) => [...r.pageErrors, ...r.consoleErrors].join(" / "));
  look("Failed requests after a click", all.filter((r) => r.failedRequests.length), (r) => r.failedRequests.map((q) => `${q.status} ${q.method} ${q.url}`).join(" / "));
  look("Nothing visible happened", all.filter((r) => r.status === "clicked" && r.effects.length === 0), () => "no navigation, dialog, state, text, layout, look, storage or scroll change");
  look("Could not click or find again", all.filter((r) => r.status === "click-failed" || r.status === "not-found"), (r) => r.reason ?? "");

  const loads = report.sizes.flatMap((p) => p.loads).filter((l) => l.pageErrors.length || l.consoleErrors.length || l.failedRequests.length || (l.status ?? 0) >= 400);
  L.push(`## Problems on page load, before any click (${loads.length})`);
  L.push("");
  if (!loads.length) L.push("None.");
  else {
    L.push("| Page | Size | Detail |");
    L.push("| --- | --- | --- |");
    for (const l of loads) {
      const d = [
        l.status && l.status >= 400 ? `answered ${l.status}` : "",
        ...l.pageErrors.map((e) => `page error: ${e}`),
        ...l.consoleErrors.map((e) => `console: ${e}`),
        ...l.failedRequests.map((q) => `${q.status} ${q.method} ${q.url}`),
      ].filter(Boolean);
      L.push(`| ${l.route} | ${l.size} | ${cell(short(d.join(" / "), 300))} |`);
    }
  }
  L.push("");

  L.push("## Every page");
  L.push("");
  L.push("Shared header, tab bar and footer controls are listed once, under the first page that showed them at that size. Repeats of a control already clicked are counted, not clicked again.");
  L.push("");
  const routes = [...new Set(report.sizes.flatMap((p) => [...p.loads.map((l) => l.route), ...p.results.map((r) => r.route)]))];
  for (const route of routes) {
    L.push(`### ${route}`);
    L.push("");
    const loadLine = report.sizes
      .map((p) => {
        const l = p.loads.find((x) => x.route === route);
        return l ? `${p.size}: ${l.controls} controls, ${l.repeats} repeats${l.textChangesByItself ? ", text changes by itself" : ""}` : `${p.size}: not opened`;
      })
      .join("; ");
    L.push(loadLine);
    L.push("");
    const rows = new Map<string, { kind: string; label: string; chrome: boolean; via?: string; by: Map<string, ClickResult> }>();
    for (const p of report.sizes) {
      for (const r of p.results.filter((x) => x.route === route)) {
        const key = `${r.kind}|${r.label}|${r.href ?? ""}|${r.via ?? ""}`;
        if (!rows.has(key)) rows.set(key, { kind: r.kind, label: r.label, chrome: r.chrome, via: r.via, by: new Map() });
        rows.get(key)!.by.set(p.size, r);
      }
    }
    if (!rows.size) {
      L.push("No controls of its own.");
      L.push("");
      continue;
    }
    L.push(`| Control | ${sizeNames.join(" | ")} |`);
    L.push(`| --- | ${sizeNames.map(() => "---").join(" | ")} |`);
    for (const row of rows.values()) {
      const name = `${cell(short(row.label, 60))} (${row.kind}${row.chrome ? ", shared" : ""}${row.via ? `, inside "${cell(short(row.via, 40))}"` : ""})`;
      const cells = sizeNames.map((s) => {
        const r = row.by.get(s);
        if (!r) return "";
        const flags = flagsOf(r);
        return cell(short(outcomeText(r) + (flags.length ? ` [${flags.join(", ")}]` : "")));
      });
      L.push(`| ${name} | ${cells.join(" | ")} |`);
    }
    L.push("");
  }
  return L.join("\n");
}

// The two functions below run inside the page (Playwright sends their source), so they use nothing from outside.

/** In the browser: lists the visible controls, or with `mark`, tags the one asked for and says whether it's there. */
export const scan = (args: {
  selector: string;
  chrome: string;
  mark?: { attr: string; kind: string; label: string; href: string | null; occurrence: number };
}): ControlInfo[] | boolean => {
  const clean = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 100);
  const visible = (el: Element) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const check = (el as unknown as { checkVisibility?: (o: object) => boolean }).checkVisibility;
    return check ? check.call(el, { checkOpacity: true, checkVisibilityCSS: true, opacityProperty: true, visibilityProperty: true }) : true;
  };
  const name = (el: HTMLElement): string => {
    const aria = el.getAttribute("aria-label");
    if (aria && aria.trim()) return clean(aria);
    const by = el.getAttribute("aria-labelledby");
    if (by) {
      const t = by.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
      if (t.trim()) return clean(t);
    }
    const text = el.innerText || el.textContent || "";
    if (text.trim()) return clean(text);
    const value = (el as HTMLInputElement).value;
    if (value) return clean(value);
    const title = el.getAttribute("title") ?? el.querySelector("[title]")?.getAttribute("title");
    if (title) return clean(title);
    const alt = el.querySelector("img[alt]")?.getAttribute("alt");
    if (alt) return clean(alt);
    return "(no label)";
  };
  const kindOf = (el: HTMLElement) => {
    const role = el.getAttribute("role");
    if (role === "switch" || role === "tab") return role;
    if (el.tagName === "SUMMARY") return "summary";
    if (el.tagName === "A" && !role) return "link";
    return "button";
  };
  // While a modal dialog is open (showModal, or aria-modal), the page behind it takes no clicks, as for a person: only
  // the dialog's own controls count, and their place among each other, so a result link that shares its name with a
  // link on the page is never matched to the page's one behind the dialog (button sweep, Dec 26).
  const modal = (() => {
    let el: Element | null = null;
    try {
      el = document.querySelector("dialog:modal");
    } catch {
      // A browser without :modal (the unit tests' jsdom) falls back to aria-modal below.
    }
    return el ?? [...document.querySelectorAll('[aria-modal="true"]')].find((d) => !d.closest("[hidden]") && visible(d)) ?? null;
  })();
  const counts = new Map<string, number>();
  const out: ControlInfo[] = [];
  for (const node of document.querySelectorAll<HTMLElement>(args.selector)) {
    if (node.closest("[inert], [aria-hidden='true']")) continue;
    if (modal && !modal.contains(node)) continue;
    if (!visible(node)) continue;
    const kind = kindOf(node);
    const label = name(node);
    const href = node.tagName === "A" ? node.getAttribute("href") : null;
    const key = `${kind}|${label}|${href ?? ""}`;
    const occurrence = counts.get(key) ?? 0;
    counts.set(key, occurrence + 1);
    if (args.mark) {
      const m = args.mark;
      if (kind === m.kind && label === m.label && href === m.href && occurrence === m.occurrence) {
        document.querySelectorAll(`[${m.attr}]`).forEach((el) => el.removeAttribute(m.attr));
        node.setAttribute(m.attr, "");
        return true;
      }
      continue;
    }
    const form = (node as HTMLButtonElement).form ?? node.closest("form");
    const submit =
      Boolean(form) && ((node.tagName === "BUTTON" && (node as HTMLButtonElement).type === "submit") || (node.tagName === "INPUT" && (node as HTMLInputElement).type === "submit"));
    const serverForm = Boolean(form && ((form.getAttribute("method") ?? "").toLowerCase() === "post" || form.querySelector('input[name^="$ACTION"]')));
    out.push({
      kind,
      label,
      href,
      chrome: Boolean(node.closest(args.chrome)),
      submit,
      serverForm,
      langSwitch: submit && node.hasAttribute("lang"),
      download: node.tagName === "A" && node.hasAttribute("download"),
      targetBlank: node.getAttribute("target") === "_blank",
      offscreen: (() => {
        const r = node.getBoundingClientRect();
        return r.bottom + window.scrollY <= 0 || r.right + window.scrollX <= 0;
      })(),
      disabled: (node as HTMLButtonElement).disabled === true || node.getAttribute("aria-disabled") === "true" || Boolean(node.closest("fieldset[disabled]")),
      occurrence,
      inModal: modal !== null,
    });
  }
  return args.mark ? false : out;
};

/** In the browser: what the sweep compares before and after a click. */
export const readState = (): PageState => {
  const el = document.querySelector<HTMLElement>("[data-sweep-target]");
  const visible = (d: Element) => {
    const r = d.getBoundingClientRect();
    const check = (d as unknown as { checkVisibility?: (o: object) => boolean }).checkVisibility;
    return r.width > 0 && r.height > 0 && (check ? check.call(d, { checkVisibilityCSS: true, visibilityProperty: true }) : true);
  };
  const dialogs = [...document.querySelectorAll('dialog[open], [role="dialog"], [role="alertdialog"], [aria-modal="true"], [class*="sheet"]')].filter(visible).length;
  const storage = (s: Storage) => {
    const o: Record<string, string | null> = {};
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i)!;
      o[k] = s.getItem(k);
    }
    return JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));
  };
  const a = document.activeElement as HTMLElement | null;
  const focus = !a || a === document.body ? "body" : el && (a === el || el.contains(a)) ? "target" : `${a.tagName.toLowerCase()}${a.id ? `#${a.id}` : ""}`;
  const attr = (n: string) => (el ? el.getAttribute(n) : null);
  return {
    url: location.pathname + location.search + location.hash,
    scrollY: Math.round(window.scrollY),
    text: document.body.innerText,
    nodes: document.body.getElementsByTagName("*").length,
    dialogs,
    htmlAttrs: [...document.documentElement.attributes].map((x) => `${x.name}=${x.value}`).sort().join(" "),
    storage: storage(localStorage) + storage(sessionStorage),
    target: {
      found: Boolean(el && el.isConnected),
      expanded: attr("aria-expanded"),
      checked: el instanceof HTMLInputElement ? String(el.checked) : attr("aria-checked"),
      pressed: attr("aria-pressed"),
      selected: attr("aria-selected"),
      open: el && el.tagName === "SUMMARY" ? String((el.parentElement as HTMLDetailsElement | null)?.open ?? null) : null,
    },
    focus,
  };
};

