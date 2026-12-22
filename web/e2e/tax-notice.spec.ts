import { expect } from "@playwright/test";
import { formatMoney } from "../lib/ui/money";
import { FAKE_SIN, SAMPLE_NOTICE } from "../tests/fixtures/notice-sample";
import { DICT, expectNoAxeProblems, test, watchErrors } from "./helpers";

// Read your notice of assessment (idea 41): a made-up notice's text is pasted, read in the browser, and
// its figures fill the one profile that the savings room reads. The SIN never shows, and nothing is
// saved until Save is pressed.

const t = DICT.en;
const n = t.notice;
const money = (v: number) => formatMoney(v, "en");

test("notice of assessment: pasted text fills the RRSP room, asks before replacing a typed figure, and lists credits", async ({ page }) => {
  const errors = watchErrors(page);

  // A figure the person typed earlier, which the notice must not replace without asking.
  await page.goto("/tools/savings-room");
  await page.getByRole("spinbutton", { name: t.room.rrspRoom }).fill("15000");
  await page.getByRole("link", { name: t.room.fromNotice }).click();
  await expect(page).toHaveURL(/\/tools\/tax-notice$/);
  await expect(page.getByRole("heading", { level: 1, name: n.title })).toBeVisible();

  await page.getByTestId("notice-paste").fill(SAMPLE_NOTICE);
  await page.getByRole("button", { name: n.read }).click();
  // The box is cleared once read, and the SIN shows nowhere.
  await expect(page.getByTestId("notice-paste")).toHaveValue("");
  await expect(page.getByTestId("notice-result")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(FAKE_SIN);

  await expect(page.getByTestId("notice-year")).toHaveText("2025");
  await expect(page.getByTestId("notice-limit")).toHaveText(money(24450));
  await expect(page.getByTestId("notice-unused")).toHaveText(money(1200));
  await expect(page.getByTestId("notice-room")).toHaveText(money(23250));
  await expect(page.getByTestId("notice-outcome")).toHaveText(money(1234.56));

  // Credits: the notice shows the Canada employment amount; unused RRSP contributions are listed as a fact.
  const credits = page.getByTestId("notice-credits");
  await expect(credits.locator('[data-line="31260"]')).toHaveAttribute("data-shown", "yes");
  await expect(credits.locator('[data-line="20800"]')).toHaveAttribute("data-shown", "no");
  await expect(credits.getByRole("link", { name: n.sourceLink.replace("{line}", "31260") })).toHaveAttribute("href", /canada\.ca/);

  // The typed $15,000 differs from the notice: the page asks, keeping the person's own by default.
  const conflict = page.getByTestId("notice-conflict-room");
  await expect(conflict).toBeVisible();
  await conflict.getByLabel(n.useNotice).check();
  await expectNoAxeProblems(page);
  await page.getByRole("button", { name: n.apply }).click();
  await expect(page.getByText(n.applied)).toBeVisible();

  // One profile: the savings room reads the notice's limit, and it stays after a reload.
  await page.goto("/tools/savings-room");
  await expect(page.getByRole("spinbutton", { name: t.room.rrspRoom })).toHaveValue("24450");
  await page.reload();
  await expect(page.getByRole("spinbutton", { name: t.room.rrspRoom })).toHaveValue("24450");
  await page.goto("/tools/tax-notice");
  await expect(page.getByTestId("notice-saved")).toContainText("2025");

  expect(errors).toEqual([]);
});

test("notice of assessment: a file that isn't a PDF gets a clear message", async ({ page }) => {
  await page.goto("/tools/tax-notice");
  await page.getByLabel(n.fileLabel).setInputFiles({ name: "notice.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  await expect(page.locator("#notice-error")).toHaveText(n.notPdf);
});
