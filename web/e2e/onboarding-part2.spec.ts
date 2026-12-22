import { expect, type Page } from "@playwright/test";
import { test } from "./helpers";
import { DICT, expectNoAxeProblems, plain, useLocale, watchErrors, type Locale } from "./helpers";

// Setup part 2 and full-screen tools (Dimitri, Dec 21, 2026; design hand-off step 4, items 4 to 6):
// after the same first run for everyone, Home asks four quick questions about goals, one a screen,
// each skippable; the answers go into the one profile, add the goal to the budget and put the right
// stacks first, without ever naming who Anna thinks the person is. Thin tool pages end with one easy
// question so each fills at least one screen.

const PROFILE_KEY = "anna_profile_v1";

/** Puts a profile in this browser the way the app keeps it, then opens the page. */
async function seed(page: Page, profile: object, path: string) {
  await page.goto("/faq");
  await page.evaluate(([key, value]) => window.localStorage.setItem(key, value), [PROFILE_KEY, JSON.stringify(profile)] as const);
  await page.goto(path);
}

const saved = (page: Page) => page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) ?? "{}"), PROFILE_KEY);

const START = { province: "ON", income: 70000, stacks: { order: ["found", "pay", "budget", "profile", "cards"], hidden: [], custom: true, snoozed: {} } };

for (const locale of ["en", "fr"] as Locale[]) {
  const t = DICT[locale];
  const a = t.aims;

  test.describe(locale === "en" ? "English" : "French", () => {
    test.beforeEach(async ({ context, baseURL }) => {
      await useLocale(context, locale, baseURL!);
    });

    test("part 2: four questions on Home, saved to the profile, the goal in the budget and the right stacks first", async ({ page }) => {
      const errors = watchErrors(page);
      await seed(page, START, "/dashboard");
      const main = page.locator("#main");
      await expect(main.getByRole("heading", { name: a.cardTitle })).toBeVisible();
      await expectNoAxeProblems(page);

      await main.getByRole("button", { name: a.cardStart, exact: true }).click();
      await expect(main.getByRole("heading", { name: plain(a.wantHeading) })).toBeFocused();
      await expect(main.getByText(a.step.replace("{n}", "1").replace("{total}", "3"))).toBeVisible();
      await main.getByRole("radio", { name: a.wants.basics }).check();
      await expectNoAxeProblems(page);
      await main.getByRole("button", { name: a.next, exact: true }).click();

      await expect(main.getByRole("heading", { name: a.horizonHeading })).toBeFocused();
      // Each answer has its small hint under it, read out with the answer (Dimitri, Dec 21, 2026).
      for (const h of ["1", "5", "10"] as const) {
        await expect(main.getByRole("radio", { name: a.horizons[h], exact: true })).toHaveAccessibleDescription(a.horizonsHelp[h]);
        await expect(main.getByText(a.horizonsHelp[h], { exact: true })).toBeVisible();
      }
      await main.getByRole("radio", { name: a.horizons["1"], exact: true }).check();
      await main.getByRole("button", { name: a.next, exact: true }).click();

      await expect(main.getByRole("heading", { name: a.nextHeading })).toBeFocused();
      await expect(main.getByRole("radio", { name: t.goals.kinds.trip, exact: true })).toHaveAccessibleDescription(t.goals.kindsHelp.trip);
      await expect(main.getByRole("radio", { name: a.nextNone, exact: true })).toHaveAccessibleDescription(a.nextNoneHelp);
      await main.getByRole("radio", { name: t.goals.kinds.trip, exact: true }).check();
      // Picking a goal adds the pace question: four in all.
      await expect(main.getByText(a.step.replace("{n}", "3").replace("{total}", "4"))).toBeVisible();
      await main.getByRole("textbox", { name: a.costLabel, exact: true }).fill("6000");
      await expectNoAxeProblems(page);
      await main.getByRole("button", { name: a.next, exact: true }).click();

      await expect(main.getByRole("heading", { name: a.paceHeading })).toBeFocused();
      await main.getByRole("radio", { name: a.paces.aggressive }).check();
      await main.getByRole("button", { name: a.finish, exact: true }).click();

      await expect(main.getByRole("heading", { name: a.doneHeading })).toBeFocused();
      await expect(main.getByText(a.doneHome.replace("{name}", t.stacks.names.budget))).toBeVisible();
      await expectNoAxeProblems(page);

      const p = await saved(page);
      expect(p.aims).toEqual({ state: "done", want: "basics", horizon: "1", next: "trip", pace: "aggressive" });
      expect(p.goals).toHaveLength(1);
      expect(p.goals[0]).toMatchObject({ kind: "trip", target: 6000, pace: "aggressive" });
      expect(p.stacks.order[0]).toBe("budget");
      expect(p.stacks.order).toContain("goals");
      // Nothing on screen names who Anna thinks the person is.
      expect(await main.innerText()).not.toMatch(/\b(builder|starter|archetype|archétype)\b/i);

      await main.getByRole("button", { name: a.doneClose, exact: true }).click();
      await expect(main.getByRole("heading", { name: a.cardTitle })).toHaveCount(0);
      await expect(page.getByRole("region", { name: t.stacks.label }).locator(".stack").first()).toHaveAttribute("data-stack", "budget");

      // The goal is in the budget, at the pace picked.
      await page.goto("/budget");
      await expect(page.locator("#main").getByLabel(t.goals.target)).toHaveValue("6000");
      expect(errors).toEqual([]);
    });

    test("part 2: Not now keeps it off Home, and Settings brings it back", async ({ page }) => {
      await seed(page, START, "/dashboard");
      const main = page.locator("#main");
      await main.getByRole("button", { name: a.cardLater, exact: true }).click();
      await expect(main.getByRole("heading", { name: a.cardTitle })).toHaveCount(0);
      await page.reload();
      await expect(page.locator("#main .stacks .stack").first()).toBeVisible();
      await expect(page.locator("#main").getByRole("heading", { name: a.cardTitle })).toHaveCount(0);
      expect((await saved(page)).aims.state).toBe("dismissed");

      await page.goto("/settings");
      const card = page.locator("#main [data-group='aims']");
      await expect(card.getByText(plain(t.settings.aimsOff))).toBeVisible();
      await expectNoAxeProblems(page);
      await card.getByRole("button", { name: t.settings.aimsStart, exact: true }).click();
      await expect(page.locator("#main").getByRole("heading", { name: plain(a.wantHeading) })).toBeFocused();
      // Every step can be skipped: three skips and it's done, with nothing added.
      for (let i = 0; i < 3; i++) await page.locator("#main").getByRole("button", { name: a.skip, exact: true }).click();
      await expect(page.locator("#main").getByRole("heading", { name: a.doneHeading })).toBeVisible();
      const p = await saved(page);
      expect(p.aims.state).toBe("done");
      expect(p.goals ?? []).toEqual([]);
    });
  });
}

// Idea 29 (Dimitri, Dec 21, 2026): "Explain your goal in a few words". Goals moved out of the first
// setup into part 2 (design hand-off step 7, Dec 22, 2026), so the write-in is where part 2 adds a goal,
// and it can be changed later in Your goals.
test("goal write-in: a few words where part 2 adds a goal, edited later in Your goals, kept after a reload", async ({ page, context, baseURL }) => {
  await useLocale(context, "en", baseURL!);
  const t = DICT.en;
  const a = t.aims;
  const g = t.goals;
  const count = (n: number) => g.noteCount.replace("{n}", String(n)).replace("{max}", "80");
  await seed(page, START, "/dashboard");
  const main = page.locator("#main");
  await main.getByRole("button", { name: a.cardStart, exact: true }).click();
  await main.getByRole("button", { name: a.skip, exact: true }).click();
  await main.getByRole("button", { name: a.skip, exact: true }).click();
  await expect(main.getByRole("heading", { name: a.nextHeading })).toBeFocused();
  const note = main.getByRole("textbox", { name: g.note, exact: true });
  // Only once a goal is picked: "Nothing big right now" adds no goal, so there's nothing to explain.
  await expect(note).toHaveCount(0);
  await main.getByRole("radio", { name: a.nextNone, exact: true }).check();
  await expect(note).toHaveCount(0);
  await main.getByRole("radio", { name: g.kinds.trip, exact: true }).check();
  await expect(note).toHaveAttribute("maxlength", "80");
  await note.fill("Two weeks in Japan next spring");
  await expect(main.getByText(count(30), { exact: true })).toBeVisible();
  await expectNoAxeProblems(page);
  // A pasted story is cut to 80 characters, and the room left is said.
  await note.fill("x".repeat(200));
  await expect(note).toHaveValue("x".repeat(80));
  await expect(main.getByRole("status").filter({ hasText: g.noteFull.replace("{max}", "80") })).toHaveCount(1);
  await note.fill("Two weeks in Japan next spring");
  await main.getByRole("button", { name: a.next, exact: true }).click();
  await main.getByRole("button", { name: a.finish, exact: true }).click();
  await expect(main.getByRole("heading", { name: a.doneHeading })).toBeFocused();
  await page.reload();
  expect((await saved(page)).goals).toEqual([expect.objectContaining({ kind: "trip", note: "Two weeks in Japan next spring" })]);

  // Later, in Your goals: the same note to change, and a new goal can get one too.
  await page.goto("/budget");
  const notes = page.locator("#main").getByRole("textbox", { name: g.note, exact: true });
  await expect(notes).toHaveCount(1);
  await expect(notes.first()).toHaveValue("Two weeks in Japan next spring");
  await notes.first().fill("Tokyo and Kyoto, April");
  await page.getByRole("button", { name: g.add }).click();
  await expect(notes).toHaveCount(2);
  await notes.nth(1).fill("Something for the car, maybe");
  await expectNoAxeProblems(page);
  await page.reload();
  await expect(notes).toHaveCount(2);
  await expect(notes.first()).toHaveValue("Tokyo and Kyoto, April");
  await expect(notes.nth(1)).toHaveValue("Something for the car, maybe");
  expect((await saved(page)).goals.map((x: { note?: string }) => x.note)).toEqual(["Tokyo and Kyoto, April", "Something for the car, maybe"]);
});

// Goals saved before the first setup stopped asking about them (design hand-off step 7) are kept:
// going through /start again leaves them, the plan keeps Goals on, and Your goals still shows them.
test("goals saved by an older setup stay: /start asks nothing about them and leaves them in Your goals", async ({ page, context, baseURL }) => {
  await useLocale(context, "en", baseURL!);
  const t = DICT.en;
  const s = t.start;
  const year = new Date().getFullYear() + 2;
  const old = { id: "oldtrip1", name: "Japan", kind: "trip", target: 6000, saved: 500, date: `${year}-06`, pace: "aggressive", note: "Two weeks in spring" };
  await seed(page, { ...START, goals: [old] }, "/start");
  const main = page.locator("#main");
  await expect(main.getByRole("heading", { name: s.helpHeading })).toBeVisible();
  // Skip every question: none of them is about goals, and the plan is the second to last screen.
  for (let i = 0; i < 12 && !(await main.getByRole("heading", { name: s.planHeading }).isVisible()); i += 1) {
    await expect(main.getByRole("textbox", { name: t.goals.note })).toHaveCount(0);
    await main.getByRole("button", { name: s.skip, exact: true }).click();
  }
  await expect(main.getByRole("heading", { name: s.planHeading })).toBeFocused();
  await expect(main.getByRole("checkbox", { name: plain(t.stacks.names.goals) })).toBeChecked();
  await main.getByRole("button", { name: s.next, exact: true }).click();
  await expect(main.getByRole("heading", { name: s.resultHeading })).toBeFocused();
  expect((await saved(page)).goals).toEqual([old]);

  await page.goto("/budget");
  await expect(page.locator("#main").getByLabel(t.goals.target)).toHaveValue("6000");
  await expect(page.locator("#main").getByRole("textbox", { name: t.goals.note, exact: true })).toHaveValue("Two weeks in spring");
  await expectNoAxeProblems(page);
});

// Every tool page fills at least one screen (design hand-off step 4, item 5): the content above the
// footer reaches the bottom of the first screen, on a computer and on a phone. The thin ones end
// with one quick question; picking an answer points to the next useful page.
const t = DICT.en;
const FILLED: { path: string; quick: string; pick: string; link?: string }[] = [
  { path: "/tools/rate-change", quick: "rate", pick: t.quick.rate.options.no, link: t.quick.rate.links.no },
  { path: "/family", quick: "family", pick: t.quick.family.options.child, link: t.quick.family.links.child },
  { path: "/feedback", quick: "feedback", pick: t.quick.feedback.options.tax, link: t.quick.feedback.links.tax },
  { path: "/tools/capital-gains", quick: "gains", pick: t.quick.gains.options.registered, link: t.quick.gains.links.registered },
];
const SCREENS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];

for (const { path, quick, pick, link } of FILLED) {
  test(`fills at least one screen and ends with one quick question: ${path}`, async ({ page, context, baseURL }) => {
    await useLocale(context, "en", baseURL!);
    for (const size of SCREENS) {
      await page.setViewportSize(size);
      await page.goto(path);
      const box = page.locator(`#main [data-quick='${quick}']`);
      await expect(box).toBeVisible();
      const footerTop = await page.evaluate(() => {
        const f = document.querySelector(".site-footer");
        return f ? f.getBoundingClientRect().top + window.scrollY : 0;
      });
      expect(footerTop, `${path} at ${size.width}x${size.height}`).toBeGreaterThanOrEqual(size.height);
    }
    const box = page.locator(`#main [data-quick='${quick}']`);
    await box.getByRole("radio", { name: pick, exact: true }).check();
    if (link) await expect(box.getByRole("link", { name: link, exact: true })).toBeVisible();
    await expectNoAxeProblems(page);
  });
}
