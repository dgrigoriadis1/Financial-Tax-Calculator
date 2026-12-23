import { expect, test as base, type BrowserContext, type Page } from "@playwright/test";
import { en, fr, type Dictionary } from "../lib/i18n/dictionaries";

/**
 * While a page streams in, React keeps the resolved part in a hidden holder
 * (div[hidden] with an id like "S:0") outside #main until it swaps it in, so for a
 * moment every field and text on the page exists twice. Every test waits for that
 * swap after goto and reload, so a locator never sees the hidden copy.
 */
export async function streamSettled(page: Page) {
  await page.waitForFunction(() => !document.querySelector('div[hidden][id^="S:"]'), undefined, { timeout: 10000 }).catch(() => {});
}

export const test = base.extend({
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page);
    const reload = page.reload.bind(page);
    page.goto = async (...args: Parameters<Page["goto"]>) => {
      const response = await goto(...args);
      await streamSettled(page);
      return response;
    };
    page.reload = async (...args: Parameters<Page["reload"]>) => {
      const response = await reload(...args);
      await streamSettled(page);
      return response;
    };
    await use(page);
  },
});

export type Locale = "en" | "fr";
export const DICT: Record<Locale, Dictionary> = { en, fr };

export const PAGES = [
  "/",
  "/dashboard",
  "/start",
  "/check",
  "/budget",
  "/budget/statement",
  "/budget/shared",
  "/budget/shared/join",
  "/net-worth",
  "/family",
  "/family/leave",
  "/connections",
  "/data",
  "/summary",
  "/profile",
  "/settings",
  "/tools/benefits",
  "/tools/brokerage-cost",
  "/tools/capital-gains",
  "/tools/credit-cards",
  "/tools/credit-score",
  "/tools/next-1000",
  "/tools/pension-timing",
  "/tools/rainy-day",
  "/tools/new-place",
  "/tools/rate-change",
  "/tools/savings-room",
  "/tools/tax-calculator",
  "/tools/tax-notice",
  "/feedback",
  "/faq",
  "/sign-in",
];

/** Copy with the {anna} token turned into plain "Anna", as the page shows it. */
export const plain = (text: string) => text.split("{anna}").join("Anna");

export async function useLocale(context: BrowserContext, locale: Locale, baseURL: string) {
  await context.addCookies([{ name: "anna_locale", value: locale, url: baseURL }]);
}

/** Runs axe-core in the real browser, colour contrast included, and fails on any WCAG 2.1 A or AA problem. */
export async function expectNoAxeProblems(page: Page) {
  // Let fades finish first: axe measures colour as drawn, so text caught mid-fade (the header title after a scroll) reads as low contrast.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || (a.effect as KeyframeEffect | null)?.getTiming().iterations === Infinity), undefined, { timeout: 5000 }).catch(() => {});
  // A scroll (a field moving into view) can start the header title's fade just after that check, so wait for it to settle too.
  await page
    .waitForFunction(() => [...document.querySelectorAll(".header-title")].every((el) => ["0", "1"].includes(getComputedStyle(el).opacity)), undefined, { timeout: 5000 })
    .catch(() => {});
  // Then freeze motion for the scan, so a fade that starts mid-scan is measured at its end state, as a person sees it once it settles.
  const freeze = await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" });
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  const violations = await page.evaluate(async () => {
    const w = window as unknown as { axe: { run: (ctx: Document, opts: object) => Promise<{ violations: { id: string; help: string; nodes: { target: string[] }[] }[] }> } };
    const r = await w.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
    return r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")})`);
  });
  await freeze.evaluate((el) => (el as Element).remove());
  expect(violations).toEqual([]);
}

/** Collects page errors (uncaught exceptions) so a test can check none happened. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

/** Wait until no CSS animation or transition is running, so boxes read now are where they stay. Endless ones, like the page's breathing colour wash, never settle and move nothing, so they are left out. */
export async function waitForSettled(page: Page) {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || (a.effect as KeyframeEffect | null)?.getTiming().iterations === Infinity), undefined, { timeout: 5000 }).catch(() => {});
}
