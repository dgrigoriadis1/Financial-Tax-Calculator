import { expect, type Page } from "@playwright/test";
import { test } from "./helpers";
import { DICT, expectNoAxeProblems, useLocale, watchErrors, type Locale } from "./helpers";

// Tester pass, Dec 22, 2026 (TECHNICAL 3.44): every page added or changed in the last two days, opened on a
// phone at 320 px and 390 px wide, in English and French. Each must fit the screen with no sideways scroll
// (Dimitri, Dec 19: "NEVER horizontal scroll"), pass axe, and show or hide the floating pill as the rule in
// components/TabPill.tsx says: hidden only on /start, /sign-in, /auth and /budget/shared/join; on a page no
// tab covers (feedback, FAQ) it shows with no tab marked.

const PROFILE_KEY = "anna_profile_v1";

type Pill = { shown: false } | { shown: true; tab: "home" | "budget" | "check" | "tools" | "profile" | null };

const SWEEP: { path: string; pill: Pill; seedGoals?: boolean }[] = [
  { path: "/start", pill: { shown: false } },
  { path: "/sign-in", pill: { shown: false } },
  { path: "/settings", pill: { shown: true, tab: "profile" } },
  { path: "/tools/credit-score", pill: { shown: true, tab: "tools" } },
  { path: "/budget", pill: { shown: true, tab: "budget" }, seedGoals: true },
  { path: "/budget/shared", pill: { shown: true, tab: "budget" } },
  { path: "/feedback", pill: { shown: true, tab: null } },
  { path: "/faq", pill: { shown: true, tab: null } },
  { path: "/dashboard", pill: { shown: true, tab: "home" } },
];

const WIDTHS = [320, 390];

/** A month about two years out, as the goals card keeps it (YYYY-MM). */
const inTwoYears = () => {
  const d = new Date();
  return `${d.getFullYear() + 2}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

/** A profile with two goals, one with a long name and note, so the goals card on /budget is drawn at its widest. */
const goalsProfile = (locale: Locale) => ({
  province: "QC",
  income: 70000,
  goals: [
    {
      id: "g1",
      name: locale === "fr" ? "Voyage en Italie avec toute la famille" : "Family trip to Italy with everyone",
      kind: "trip",
      target: 12000,
      saved: 1500,
      date: inTwoYears(),
      pace: "around",
      note: locale === "fr" ? "Deux semaines en juillet, vols et logement compris" : "Two weeks in July, flights and places to stay included",
    },
    { id: "g2", name: locale === "fr" ? "Fonds d'urgence" : "Emergency fund", kind: "emergency", target: 9000, saved: 0, date: inTwoYears(), pace: "aggressive" },
  ],
});

/** The page fits the screen: the scrolling element is no wider than what the screen shows. */
async function expectNoSidewaysScroll(page: Page, label: string) {
  const { scroll, client } = await page.evaluate(() => {
    const el = document.scrollingElement ?? document.documentElement;
    return { scroll: el.scrollWidth, client: el.clientWidth };
  });
  expect(scroll, `${label}: scrollWidth ${scroll} > clientWidth ${client}`).toBeLessThanOrEqual(client);
}

for (const locale of ["en", "fr"] as Locale[]) {
  const t = DICT[locale];

  test.describe(`phone sweep (${locale})`, () => {
    test.beforeEach(async ({ context, baseURL }) => {
      await useLocale(context, locale, baseURL!);
    });

    for (const { path, pill: rule, seedGoals } of SWEEP) {
      test(`${path} at ${WIDTHS.join(" and ")} px: fits, passes axe, pill ${rule.shown ? (rule.tab ? `marks ${rule.tab}` : "shows with no tab marked") : "hidden"}`, async ({ page }) => {
        const errors = watchErrors(page);
        await page.setViewportSize({ width: WIDTHS[0], height: 720 });
        if (seedGoals) {
          await page.goto("/faq");
          await page.evaluate(([key, value]) => window.localStorage.setItem(key, value), [PROFILE_KEY, JSON.stringify(goalsProfile(locale))] as const);
        }
        await page.goto(path);
        await expect(page.locator("#main")).toBeVisible();
        if (seedGoals) await expect(page.getByText(goalsProfile(locale).goals[0].name).first()).toBeVisible();

        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 720 });
          const label = `${path} (${locale}) at ${width}px`;
          await expectNoSidewaysScroll(page, label);

          const pill = page.getByRole("navigation", { name: t.tabs.label });
          if (!rule.shown) {
            await expect(pill, label).toHaveCount(0);
          } else {
            await expect(pill, label).toBeVisible();
            // Only the bar's tabs: the hidden tools list marks the tool page you're on too.
            const marked = pill.locator('.tab-pill-bar [aria-current="page"]');
            if (rule.tab === null) {
              await expect(marked, label).toHaveCount(0);
            } else {
              await expect(marked, label).toHaveCount(1);
              // Tools is a button that opens the list; the other tabs are links.
              const name = t.tabs[rule.tab];
              const tab = rule.tab === "tools" ? pill.getByRole("button", { name, exact: true }) : pill.getByRole("link", { name, exact: true });
              await expect(tab, label).toHaveAttribute("aria-current", "page");
            }
          }
          await expectNoAxeProblems(page);
        }
        expect(errors).toEqual([]);
      });
    }
  });
}
