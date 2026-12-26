import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Browser, type Page } from "@playwright/test";
import { PAGES, streamSettled, test, useLocale } from "./helpers";
import {
  CHROME_SELECTOR,
  CONTROL_SELECTOR,
  SIZES,
  effectsOf,
  readState,
  realBugs,
  scan,
  signature,
  skipReason,
  type ClickResult,
  type ControlInfo,
  type PageState,
  type RouteLoad,
  type SizePart,
} from "./button-sweep-lib";
import { REPORT_DIR, writeReport } from "./button-sweep-report";

// The button sweep (Dimitri, Dec 25, 2026: every button is clicked, and what it does is observed and analyzed).
// Every page in PAGES, at three sizes, in English: each visible control is clicked on a fresh page in a fresh
// browser context (nothing saved carries from one click to the next), and what changed is recorded. Controls that
// a click reveals (a sheet, a dialog, an opened section) are clicked too, one level down, by opening them first.
// It's soft: a button that does nothing is reported, not failed. Only page errors and 5xx answers fail it.
// Runs as its own Playwright project (`npm run e2e:sweep`); report in test-results/button-sweep (docs/TESTING.md).

/** Minutes of clicking per size before the rest is recorded as not reached; CI runs the three sizes side by side. */
const BUDGET_MIN = Number(process.env.SWEEP_BUDGET_MIN ?? 9);
/** First pass clicks this many controls on every page, so a time-out still leaves every page covered. */
const FIRST_PASS = 15;

test.describe.configure({ mode: "parallel" });

type Job = { route: string; control: ControlInfo; via?: ControlInfo; result: ClickResult; selfChanging: boolean };

/** Waits for one-off animations to end, but never long: the sweep has many pages to get through. */
async function settle(page: Page, ms = 1500) {
  await page
    .waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || (a.effect as KeyframeEffect | null)?.getTiming().iterations === Infinity), undefined, { timeout: ms })
    .catch(() => {});
}

const shortUrl = (u: string, base: string) => (u.startsWith(base) ? u.slice(base.length) || "/" : u.replace(/^https?:\/\//, "")).slice(0, 160);
const firstLine = (e: unknown) => String(e instanceof Error ? e.message : e).split("\n")[0].slice(0, 200);
/** Playwright's click error, cut to its first line plus the line that says why (covered, moving, hidden or disabled). */
const clickError = (e: unknown) => {
  const lines = String(e instanceof Error ? e.message : e).split("\n").map((l) => l.trim());
  const why = [...lines].reverse().find((l) => /intercepts pointer events|not stable|not visible|not enabled|detached|outside of the viewport/.test(l));
  return `${lines[0]}${why ? ` (${why.replace(/^-\s*/, "")})` : ""}`.slice(0, 300);
};

/** A fresh context and page at the given size, in English, with listeners that record only once armed. */
async function freshPage(browser: Browser, baseURL: string, size: (typeof SIZES)[number]) {
  const context = await browser.newContext({ baseURL, viewport: { width: size.width, height: size.height }, acceptDownloads: true });
  await useLocale(context, "en", baseURL);
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(20_000);
  const rec = {
    armed: false,
    consoleErrors: [] as string[],
    pageErrors: [] as string[],
    failedRequests: [] as { status: number; method: string; url: string }[],
    browserDialog: false,
    popup: false,
    download: false,
  };
  page.on("console", (m) => rec.armed && m.type() === "error" && rec.consoleErrors.push(m.text().slice(0, 300)));
  page.on("pageerror", (e) => rec.armed && rec.pageErrors.push(e.message.slice(0, 300)));
  page.on("response", (r) => {
    if (rec.armed && r.status() >= 400) rec.failedRequests.push({ status: r.status(), method: r.request().method(), url: shortUrl(r.url(), baseURL) });
  });
  page.on("dialog", (d) => {
    if (rec.armed) rec.browserDialog = true;
    d.dismiss().catch(() => {});
  });
  page.on("download", () => (rec.download = true));
  context.on("page", (p) => {
    if (p !== page) rec.popup = true;
  });
  return { context, page, rec };
}

/** Opens a page once to list its controls and note problems on load. */
async function survey(browser: Browser, baseURL: string, size: (typeof SIZES)[number], route: string): Promise<{ load: RouteLoad; controls: ControlInfo[] }> {
  const { context, page, rec } = await freshPage(browser, baseURL, size);
  rec.armed = true;
  const load: RouteLoad = { route, size: size.name, status: null, controls: 0, repeats: 0, pageErrors: rec.pageErrors, consoleErrors: rec.consoleErrors, failedRequests: rec.failedRequests, textChangesByItself: false };
  try {
    const res = await page.goto(route, { waitUntil: "load" });
    load.status = res?.status() ?? null;
    await streamSettled(page);
    await settle(page, 3000);
    const text1 = await page.evaluate(() => document.body.innerText);
    await page.waitForTimeout(800);
    load.textChangesByItself = (await page.evaluate(() => document.body.innerText)) !== text1;
    const controls = (await page.evaluate(scan, { selector: CONTROL_SELECTOR, chrome: CHROME_SELECTOR })) as ControlInfo[];
    load.controls = controls.length;
    return { load, controls };
  } catch (e) {
    load.consoleErrors.push(`sweep could not open the page: ${firstLine(e)}`);
    return { load, controls: [] };
  } finally {
    rec.armed = false;
    load.pageErrors = [...rec.pageErrors];
    load.consoleErrors = [...rec.consoleErrors];
    load.failedRequests = [...rec.failedRequests];
    await context.close();
  }
}

/** Tags a control in the page, waiting a moment for it to appear (hydration, an opening sheet). */
async function mark(page: Page, attr: string, c: ControlInfo) {
  return page
    .waitForFunction(scan, { selector: CONTROL_SELECTOR, chrome: CHROME_SELECTOR, mark: { attr, kind: c.kind, label: c.label, href: c.href, occurrence: c.occurrence } }, { timeout: 4000 })
    .then(() => true)
    .catch(() => false);
}

/** Clicks one control on a fresh page and fills in its result. Returns the controls the click revealed, if any. */
async function clickOne(browser: Browser, baseURL: string, size: (typeof SIZES)[number], job: Job): Promise<ControlInfo[]> {
  const { route, control, via, result } = job;
  const started = Date.now();
  const { context, page, rec } = await freshPage(browser, baseURL, size);
  let revealed: ControlInfo[] = [];
  try {
    await page.goto(route, { waitUntil: "load" });
    await streamSettled(page);
    // As long as the survey waits: a part that fades in late (the computer hero's stack, 1.3 s in) must be on the
    // page before the click, or it reads as something the click revealed.
    await settle(page, 3000);
    if (via) {
      if (!(await mark(page, "data-sweep-opener", via))) {
        result.status = "not-found";
        result.reason = `the control that shows it ("${via.label}") wasn't found again`;
        return [];
      }
      await page.locator("[data-sweep-opener]").first().evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
      await page.locator("[data-sweep-opener]").first().click({ timeout: 3000 });
      await page.waitForTimeout(400);
      await settle(page, 1000);
    }
    if (!(await mark(page, "data-sweep-target", control))) {
      result.status = "not-found";
      result.reason = "not on the page on a fresh load";
      return [];
    }
    // Bring it to the middle of the screen first, clear of the fixed top bar and the floating tab pill.
    await page.locator("[data-sweep-target]").first().evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
    await page.waitForTimeout(150);
    const before = await page.evaluate(readState);
    const beforeKeys = new Set(((await page.evaluate(scan, { selector: CONTROL_SELECTOR, chrome: CHROME_SELECTOR })) as ControlInfo[]).map((c) => `${c.kind}|${c.label}|${c.href ?? ""}|${c.occurrence}`));
    rec.armed = true;
    try {
      await page.locator("[data-sweep-target]").first().click({ timeout: 3000 });
    } catch (e) {
      result.status = "click-failed";
      result.reason = clickError(e);
      return [];
    }
    const startPath = before.url.split("#")[0];
    if (control.kind === "link" && control.href?.startsWith("/") && !control.href.startsWith("//") && !control.targetBlank) {
      await page.waitForURL((u) => u.pathname + u.search !== startPath, { timeout: 3000 }).catch(() => {});
    }
    await page.waitForTimeout(500);
    await page.waitForLoadState("load").catch(() => {});
    let after: PageState;
    try {
      after = await page.evaluate(readState);
    } catch {
      // The page was mid-navigation: let it land, then read again.
      await page.waitForLoadState("load").catch(() => {});
      await streamSettled(page);
      after = await page.evaluate(readState);
    }
    const effects: string[] = effectsOf(before, after, { href: control.href, route, selfChangingText: job.selfChanging });
    if (rec.popup) effects.push("new tab opened");
    if (rec.download) effects.push("download started");
    if (rec.browserDialog) effects.push("browser dialog");
    result.status = "clicked";
    result.effects = effects;
    if (effects.includes("navigated")) result.navigatedTo = after.url;
    else if (!via && (effects.includes("dialog or sheet opened") || effects.includes("expanded"))) {
      const now = (await page.evaluate(scan, { selector: CONTROL_SELECTOR, chrome: CHROME_SELECTOR })) as ControlInfo[];
      // A modal dialog opened: everything in it is new to the person, and nothing behind it can be clicked.
      revealed = now.some((c) => c.inModal) ? now : now.filter((c) => !beforeKeys.has(`${c.kind}|${c.label}|${c.href ?? ""}|${c.occurrence}`));
    }
    return revealed;
  } catch (e) {
    result.status = "click-failed";
    result.reason = `sweep error: ${firstLine(e)}`;
    return [];
  } finally {
    rec.armed = false;
    result.consoleErrors = [...rec.consoleErrors];
    result.pageErrors = [...rec.pageErrors];
    result.failedRequests = [...rec.failedRequests];
    result.ms = Date.now() - started;
    await context.close().catch(() => {});
  }
}

const blank = (route: string, size: SizePart["size"], c: ControlInfo, via?: ControlInfo): ClickResult => ({
  route,
  size,
  kind: c.kind,
  label: c.label,
  href: c.href,
  chrome: c.chrome,
  ...(via ? { via: via.label } : {}),
  status: "not-reached",
  effects: [],
  consoleErrors: [],
  pageErrors: [],
  failedRequests: [],
  ms: 0,
});

for (const size of SIZES) {
  test(`button sweep: every control on every page at ${size.name} ${size.width}x${size.height}`, async ({ browser, baseURL }) => {
    test.setTimeout((BUDGET_MIN + 3) * 60_000);
    const deadline = Date.now() + BUDGET_MIN * 60_000;
    const part: SizePart = { size: size.name, startedAt: new Date().toISOString(), finishedAt: null, budgetMinutes: BUDGET_MIN, loads: [], results: [] };
    mkdirSync(REPORT_DIR, { recursive: true });
    const save = () => writeFileSync(join(REPORT_DIR, `part-${size.name}.json`), JSON.stringify(part, null, 1));

    const seen = new Set<string>();
    /** Records a control: skipped, a repeat, or queued to click. */
    const take = (route: string, c: ControlInfo, load: RouteLoad, selfChanging: boolean, via?: ControlInfo): Job | null => {
      const sig = signature(c, route, via?.label);
      if (seen.has(sig)) {
        load.repeats++;
        return null;
      }
      seen.add(sig);
      const result = blank(route, size.name, c, via);
      part.results.push(result);
      const why = skipReason(c, route);
      if (why) {
        result.status = "skipped";
        result.reason = why;
        return null;
      }
      return { route, control: c, via, result, selfChanging };
    };

    const queues: Job[][] = [];
    for (const route of PAGES) {
      const { load, controls } = await survey(browser, baseURL!, size, route);
      part.loads.push(load);
      queues.push(controls.map((c) => take(route, c, load, load.textChangesByItself)).filter((j): j is Job => j !== null));
      save();
    }

    let clicks = 0;
    const run = async (job: Job) => {
      if (Date.now() > deadline) return;
      const revealed = await clickOne(browser, baseURL!, size, job);
      const load = part.loads.find((l) => l.route === job.route)!;
      for (const c of revealed) {
        const next = take(job.route, c, load, job.selfChanging, job.control);
        if (next) await run(next);
      }
      if (++clicks % 10 === 0) save();
    };
    for (const q of queues) for (const job of q.slice(0, FIRST_PASS)) await run(job);
    for (const q of queues) for (const job of q.slice(FIRST_PASS)) await run(job);

    part.finishedAt = new Date().toISOString();
    save();
    writeReport();
    const bugs = realBugs([part]);
    expect(bugs, `Page errors or 5xx answers at ${size.name} (full list in test-results/button-sweep/summary.md)`).toEqual([]);
  });
}
