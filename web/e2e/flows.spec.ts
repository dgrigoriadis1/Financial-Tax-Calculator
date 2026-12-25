import { expect } from "@playwright/test";
import { test } from "./helpers";
import { DEFAULT_STACKS, STACK_IDS } from "../lib/dashboard/stacks";
import { DICT, expectNoAxeProblems, plain, useLocale, waitForSettled, watchErrors } from "./helpers";

const t = DICT.en;

test.beforeEach(async ({ context, baseURL }) => {
  await useLocale(context, "en", baseURL!);
});

test("the first Tab stop skips to the page content", async ({ page }) => {
  await page.goto("/check");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: t.nav.skip });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main")).toBeFocused();
});

test("money check: salary and spending give a result, then Was this useful?", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/check");
  await expect(page.locator("#main").getByText(t.check.enterSomething)).toBeVisible();
  await page.locator("#main").getByLabel(t.check.province).selectOption("ON");
  await page.locator("#main").getByLabel(t.check.income).fill("70000");
  await page.locator("#main").getByLabel(t.check.rrsp).fill("5000");
  await expect(page.locator("#main").getByText(t.check.enterSomething)).toBeHidden();
  await expect(page.getByRole("heading", { name: t.check.rrspTitle })).toBeVisible();
  await expect(page.getByRole("group", { name: t.usage.question })).toBeVisible();
  await page.getByRole("button", { name: t.usage.no, exact: true }).click();
  await expect(page.getByRole("group", { name: t.usage.question }).getByRole("status")).toContainText(t.usage.thanks);
  await expect(page.getByRole("link", { name: t.usage.tellUs })).toHaveAttribute("href", "/feedback?from=%2Fcheck");
  await expectNoAxeProblems(page);
  expect(errors).toEqual([]);
});

test("the money check's answers carry over to the tax calculator", async ({ page }) => {
  await page.goto("/check");
  await page.locator("#main").getByLabel(t.check.income).fill("82000");
  await page.goto("/tools/tax-calculator");
  // The visible field by its role: while the page streams in, a hidden copy of the form can briefly sit in the page.
  await expect(page.getByRole("spinbutton", { name: t.fields.employment })).toHaveValue("82000");
  await expect(page.getByRole("heading", { name: t.tax.results })).toBeVisible();
  await expectNoAxeProblems(page);
});

test("budget: add a cost, then remove it by its name", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/budget");
  await page.getByRole("button", { name: t.budget.addCost }).click();
  const remove = page.getByRole("button", { name: `${t.budget.remove}: ${t.budget.newCostName}` });
  await expect(remove).toBeVisible();
  await expectNoAxeProblems(page);
  await remove.click();
  await expect(remove).toHaveCount(0);
  // Undo puts it back.
  await expectNoAxeProblems(page);
  await page.getByRole("button", { name: t.budget.undo }).click();
  await expect(remove).toBeVisible();
  expect(errors).toEqual([]);
});

test("benefits: an income shows what you may qualify for", async ({ page }) => {
  await page.goto("/tools/benefits");
  await expect(page.getByText(t.benefits.needIncome)).toBeVisible();
  await page.getByLabel(t.benefits.income).fill("30000");
  await expect(page.getByText(t.benefits.needIncome)).toBeHidden();
  await expect(page.getByRole("group", { name: t.usage.question })).toBeVisible();
  await expectNoAxeProblems(page);
});

test("next $1,000: a card balance shows next to the RRSP", async ({ page }) => {
  const n = t.next;
  await page.goto("/tools/next-1000");
  await expect(page.getByText(n.needIncome)).toBeVisible();
  await page.getByRole("button", { name: n.addDebt }).click();
  await page.getByLabel(n.balance).fill("2500");
  await page.getByLabel(n.rate).fill("20.99");
  await expect(page.getByRole("heading", { level: 3, name: n.optDebt.replace("{kind}", n.kinds.card).replace("{rate}", "20.99%") })).toBeVisible();
  await expect(page.getByText(n.most)).toBeVisible();
  await page.getByRole("button", { name: n.splitButton }).first().click();
  await expect(page.getByText(n.splitSet)).toBeVisible();
  await expectNoAxeProblems(page);
});

test("next $1,000: paying down shows what each debt would stop costing a year, highest first (idea 49)", async ({ page }) => {
  const n = t.next;
  await page.goto("/tools/next-1000");
  await page.getByRole("button", { name: n.addDebt }).click();
  await page.getByLabel(n.kind).nth(0).selectOption("heloc");
  await page.getByLabel(n.balance).nth(0).fill("8000");
  await page.getByLabel(n.rate).nth(0).fill("7.2");
  await page.getByRole("button", { name: n.addDebt }).click();
  await page.getByLabel(n.kind).nth(1).selectOption("card");
  await page.getByLabel(n.balance).nth(1).fill("2500");
  await page.getByLabel(n.rate).nth(1).fill("20.99");
  const order = page.getByTestId("debt-order");
  await expect(order.locator("li")).toHaveCount(2);
  await expect(order.locator("li").first()).toContainText(n.kinds.card);
  await expect(order.locator("li").nth(1)).toContainText(n.kinds.heloc);
  await expectNoAxeProblems(page);
});

test("try a new place: CMHC's average rent, the mortgage the Canadian way, and the moving-out goal (idea 50)", async ({ page }) => {
  const p = t.place;
  await page.goto("/tools/new-place");
  await page.getByTestId("place-size-b1").click();
  await expect(page.getByTestId("place-average")).toContainText("$1,223");
  await page.getByLabel(p.zone).selectOption("Hochelaga-Maisonneuve");
  await expect(page.getByTestId("place-average")).toContainText("$1,180");
  // Tenant insurance starts from Statistics Canada's 2023 average ($295 a year, $25 a month) and counts in the month.
  await expect(page.getByTestId("place-rent-total")).toContainText("$1,205");
  await page.getByTestId("place-plan-move").click();
  const total = page.locator('[data-testid^="goal-costs-total-"]');
  await expect(total).toContainText("$1,180");
  await page.getByLabel(`${t.goals.costAmount}: ${p.moveCosts.furniture}`).fill("1500");
  await expect(total).toContainText("$2,680");
  await page.getByTestId("place-tab-buy").click();
  await page.getByLabel(p.price).fill("450000");
  await page.getByLabel(p.down).fill("45000");
  await page.getByLabel(p.rate).fill("4.79");
  await page.getByLabel(p.years).selectOption("25");
  await expect(page.getByTestId("place-payment")).toContainText("$2,379");
  await expect(page.getByTestId("place-payment")).toContainText("$12,555");
  // With a mortgage, the owners' average is $1,595 a year: $133 a month on top of the payment.
  await expect(page.getByTestId("place-own-costs")).toContainText("$133");
  // Idea 52: the welcome tax by Montréal's 2027 brackets, and the credits for a first home.
  await expect(page.getByTestId("place-transfer")).toContainText("$4,815");
  await expect(page.getByTestId("place-premium-tax")).toContainText("$1,130");
  await page.locator("#place-first").check();
  await expect(page.getByTestId("place-credits")).toContainText("$1,400");
  await expectNoAxeProblems(page);
  // The place tried shows on Your details, and the move goal on the budget links back here.
  await page.goto("/profile");
  await expect(page.getByTestId("profile-place")).toContainText("$450,000");
  await page.goto("/budget");
  await expect(page.getByRole("link", { name: t.goals.moveOpen })).toHaveAttribute("href", "/tools/new-place");
});

test("money check: cash left in chequing shows what it costs a year", async ({ page }) => {
  await page.goto("/check");
  await page.locator("#main").getByLabel(t.check.income).fill("60000");
  await page.locator("#main").getByLabel(t.check.rrsp).fill("1000");
  await page.getByLabel(t.cash.balance).fill("10000");
  await page.getByLabel(t.cash.chequingRate).fill("1.25");
  await page.getByLabel(t.cash.savingsRate).fill("3");
  await expect(page.getByText(t.cash.line.replace("{amount}", "$175"))).toBeVisible();
  await expectNoAxeProblems(page);
});

test("net worth: what you own less what you owe, with the fee check", async ({ page }) => {
  const w = t.worth;
  await page.goto("/net-worth");
  await expect(page.getByText(w.empty)).toBeVisible();
  await page.getByRole("button", { name: w.addAsset }).click();
  await page.getByLabel(w.kind).first().selectOption("rrsp");
  await page.getByLabel(w.value).fill("50000");
  await page.getByLabel(w.feePct).fill("2");
  await page.getByRole("button", { name: t.next.addDebt }).click();
  await page.getByLabel(t.next.balance).fill("10000");
  await expect(page.getByText("$40,000", { exact: true })).toBeVisible();
  await expect(page.getByText(w.feesLine.replace("{amount}", "$1,000"))).toBeVisible();
  await page.getByLabel(w.pastMonth, { exact: true }).fill("2026-06");
  await page.getByLabel(w.pastNet).fill("20000");
  await page.getByRole("button", { name: w.pastAdd }).click();
  await expect(page.getByText(/\+\$20,000 since/)).toBeVisible();
  await expect(page.getByRole("img", { name: w.historyLabel })).toBeVisible();
  await expectNoAxeProblems(page);
});

test("accounts by bank: CIBC balances show the tier they reach and a TD plan can be ticked", async ({ page }) => {
  const w = t.worth;
  await page.goto("/net-worth");
  await page.getByRole("button", { name: w.addAsset }).click();
  await page.getByLabel(w.value).fill("45000");
  await page.getByRole("combobox", { name: w.bank }).selectOption("cibc");
  await expect(page.getByRole("heading", { name: w.byBankHeading })).toBeVisible();
  await expect(page.getByText(w.tierLine.replace("{amount}", "$45,000").replace("{level}", "2"))).toBeVisible();
  await expect(page.getByText(w.tierNext.replace("{next}", "3").replace("{min}", "$100,000").replace("{gap}", "$55,000"), { exact: false })).toBeVisible();
  await page.getByRole("combobox", { name: w.bank }).selectOption("td");
  const plan = page.getByRole("checkbox", { name: /TD All-Inclusive Banking Plan/ });
  await plan.check();
  await expect(plan).toBeChecked();
  await expectNoAxeProblems(page);
});

test("your details: download them as an Excel file", async ({ page }) => {
  await page.goto("/check");
  await page.locator("#main").getByLabel(t.check.income).fill("70000");
  await page.goto("/profile");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: t.exportData.button }).click();
  expect((await download).suggestedFilename()).toBe(`${t.exportData.file}.xlsx`);
});

test("the language switch shows the page in French", async ({ page }) => {
  await page.goto("/check");
  await page.getByRole("button", { name: "Français" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(plain(DICT.fr.check.title));
});

test("statement: a changed category is remembered for the next statement", async ({ page }) => {
  const csv = [
    "Transaction Date,Description 1,CAD$",
    "10/1/2026,METRO #123 MONTREAL,-82.15",
    "10/3/2026,CAFE OLIMPICO,-12.50",
    "11/2/2026,METRO #123 MONTREAL,-64.30",
  ].join("\n");
  const file = { name: "statement.csv", mimeType: "text/csv", buffer: Buffer.from(csv) };
  const s = t.statement;
  const select = () => page.getByLabel(s.categoryFor.replace("{merchant}", "CAFE OLIMPICO"));

  await page.goto("/budget/statement");
  await page.locator("#main").getByLabel(s.fileLabel).setInputFiles(file);
  await page.getByText(s.merchantsHeading).click();
  await select().selectOption("other");
  await page.getByRole("button", { name: s.apply }).click();
  await expect(page.getByText(s.applied)).toBeVisible();

  await page.reload();
  await expect(page.getByText(plain(s.rememberedCount.replace("{count}", "1")))).toBeVisible();
  await page.locator("#main").getByLabel(s.fileLabel).setInputFiles(file);
  await page.getByText(s.merchantsHeading).click();
  await expect(select()).toHaveValue("other");
  await expectNoAxeProblems(page);

  await page.getByRole("button", { name: s.forget }).click();
  await expect(page.getByText(plain(s.rememberedCount.replace("{count}", "1")))).toBeHidden();
});

test("statement: a QFX file from online banking is read like a CSV", async ({ page }) => {
  const qfx = [
    "OFXHEADER:100",
    "DATA:OFXSGML",
    "",
    "<OFX><CREDITCARDMSGSRSV1><CCSTMTTRNRS><CCSTMTRS><BANKTRANLIST>",
    "<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261103<TRNAMT>-82.15<FITID>1<NAME>METRO #123 MONTREAL</STMTTRN>",
    "<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261110<TRNAMT>500.00<FITID>2<NAME>PAYMENT THANK YOU</STMTTRN>",
    "<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261205<TRNAMT>-12.50<FITID>3<NAME>CAFE OLIMPICO</STMTTRN>",
    "</BANKTRANLIST></CCSTMTRS></CCSTMTTRNRS></CREDITCARDMSGSRSV1></OFX>",
  ].join("\n");
  const s = t.statement;
  await page.goto("/budget/statement");
  await page.locator("#main").getByLabel(s.fileLabel).setInputFiles({ name: "card.qfx", mimeType: "application/x-qfx", buffer: Buffer.from(qfx) });
  await expect(page.getByRole("heading", { name: plain(s.resultHeading) })).toBeVisible();
  await page.getByText(s.merchantsHeading).click();
  await expect(page.getByLabel(s.categoryFor.replace("{merchant}", "CAFE OLIMPICO"))).toHaveValue("dining");
  // The upload's own error line, not Next.js's empty route announcer (also role="alert").
  await expect(page.locator("p.error")).toHaveCount(0);
});

// The MVP promise (strategy file 06): enter it once, change one number, and
// every tool that uses it updates, with no retyping.
test("one salary change updates the tax calculator, budget and dashboard", async ({ page }) => {
  const errors = watchErrors(page);
  const payText = (body: string) => {
    const [before, after] = t.budget.summaryPay.split("{amount}");
    const m = body.match(new RegExp(`${before}(\\$[\\d,.]+)${after}`));
    return m ? Number(m[1].replace(/[$,]/g, "")) : NaN;
  };
  const payOnBudget = async () => {
    await page.goto("/budget");
    await expect(page.getByText(t.budget.summaryPay.split("{amount}")[1]).first()).toBeVisible();
    return payText(await page.locator("main").innerText());
  };

  await page.goto("/check");
  await page.locator("#main").getByLabel(t.check.province).selectOption("ON");
  await page.locator("#main").getByLabel(t.check.income).fill("60000");
  await page.locator("#main").getByLabel(t.check.rrsp).fill("3000");
  const lower = await payOnBudget();
  expect(lower).toBeGreaterThan(0);

  await page.goto("/check");
  await page.locator("#main").getByLabel(t.check.income).fill("90000");
  const higher = await payOnBudget();
  expect(higher).toBeGreaterThan(lower);

  await page.goto("/tools/tax-calculator");
  await expect(page.getByLabel(t.fields.employment)).toHaveValue("90000");

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: plain(t.dash.foundTitle) })).toBeVisible();
  await expect(page.getByText(t.dash.foundNone)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("on a phone, the menu opens and closes and the page has a way back to the top", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/budget");
  const toggle = page.getByRole("button", { name: t.nav.menu });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("link", { name: t.nav.benefits })).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("link", { name: t.nav.benefits })).toBeVisible();
  await expectNoAxeProblems(page);
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("link", { name: t.nav.backToTop })).toHaveAttribute("href", "#main");
});

test("questions and answers open one at a time", async ({ page }) => {
  await page.goto("/faq");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.faq.title);
  // Scope to #main: while the page streams in, a hidden copy can sit outside it
  // for a moment, and an unscoped locator then matches two elements (CI, Dec 21).
  await page.locator("#main").getByText(plain(t.faq.items.freeQ)).click();
  await expect(page.getByText(plain(t.faq.items.freeA))).toBeVisible();
  await expectNoAxeProblems(page);
});

test("Ctrl+K opens the page search and a result goes to its page", async ({ page }) => {
  await page.goto("/check");
  const box = page.getByRole("searchbox", { name: t.nav.search });
  // The shortcut listener attaches after the page hydrates; a press before that
  // is lost, so press again until the search opens (flaky in CI on Dec 18).
  await expect(async () => {
    await page.keyboard.press("Control+k");
    await expect(box).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10000 });
  await box.fill("benef");
  await expectNoAxeProblems(page);
  await page.getByRole("dialog").getByRole("link", { name: t.nav.benefits }).click();
  await expect(page).toHaveURL(/\/tools\/benefits$/);
});

test("the hide amounts switch turns on and is remembered", async ({ page }) => {
  await page.goto("/dashboard");
  const toggle = page.getByRole("button", { name: t.nav.hideAmounts });
  await toggle.click();
  await expect(page.getByRole("button", { name: t.nav.showAmounts })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.getByRole("button", { name: t.nav.showAmounts })).toBeVisible();
});

test("capital gains: a brokerage file gives the ACB and gain, and nothing is saved", async ({ page }) => {
  const csv = [
    "Transaction Date,Action,Symbol,Quantity,Gross Amount,Commission,Currency",
    "2026-01-05,Buy,XEQT,100,1500.00,0,CAD",
    "2026-02-05,Buy,XEQT,150,3000.00,0,CAD",
    "2026-05-05,Sell,XEQT,-200,4000.00,0,CAD",
    "2026-05-06,Buy,AAPL,5,1000.00,0,USD",
  ].join("\n");
  const g = t.gains;
  await page.goto("/tools/capital-gains");
  await page.getByLabel(g.fileLabel).setInputFiles({ name: "trades.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await expect(page.getByRole("heading", { name: g.yearsHeading })).toBeVisible();
  // CRA's average cost: 250 shares for $4,500 is $18.00 each, so 200 sold have an ACB of $3,600.
  const row = page.getByRole("row", { name: /2026/ });
  await expect(row).toContainText("$400.00");
  await expect(row).toContainText("$200.00");
  await expect(page.getByText(g.foreignNote.replace("{count}", "1"))).toBeVisible();
  await page.locator("#main summary", { hasText: g.salesHeading }).click();
  await expect(page.getByRole("cell", { name: "$3,600.00" })).toBeVisible();
  await expectNoAxeProblems(page);
  const saved = await page.evaluate(() => JSON.stringify(localStorage));
  expect(saved).not.toContain("XEQT");
});

test("registered account guard: a TFSA deposit over the room shows the monthly tax", async ({ page }) => {
  const g = t.guard;
  await page.goto("/tools/savings-room");
  await page.getByLabel(t.room.tfsaRoom).fill("7000");
  await page.getByLabel(g.tfsaIn).fill("5000");
  await page.getByLabel(g.planned).fill("4000");
  await expect(page.getByText(g.over.replace("{over}", "$2,000").replace("{tax}", "$20").replace("{safe}", "$2,000"))).toBeVisible();
  await page.getByRole("button", { name: g.addChild }).click();
  await page.getByLabel(g.childName).fill("Leo");
  await page.getByLabel(g.childAge).fill("5");
  await page.getByLabel(g.yearIn).fill("2500");
  await expect(page.getByText(/Grant on this year's \$2,500: \$500/)).toBeVisible();
  await expectNoAxeProblems(page);
});

test("student loan check: a single person under the threshold could pay $0", async ({ page }) => {
  const l = t.loan;
  await page.goto("/tools/benefits");
  await page.getByLabel(t.benefits.income).fill("40000");
  await page.getByLabel(l.payment).fill("300");
  await expect(page.getByText(l.zero.replace("{threshold}", "$3,866"))).toBeVisible();
  await expectNoAxeProblems(page);
});

test("dashboard stacks: the four to start, a suggestion is added only with a tap, and choices are remembered", async ({ page }) => {
  const st = t.stacks;
  await page.goto("/tools/benefits");
  await page.getByLabel(t.benefits.income).fill("60000");
  await page.getByLabel(t.loan.payment).fill("300");
  await page.goto("/dashboard");
  const stacks = page.getByRole("region", { name: st.label });
  // A student loan payment is suggested, never added on its own (design direction, Dec 19).
  await expect(stacks.getByRole("heading", { name: st.names.loan })).toBeHidden();
  await page.getByRole("button", { name: st.add.replace("{name}", st.names.loan) }).click();
  await expect(stacks.getByRole("heading", { name: st.names.loan })).toBeVisible();
  await page.locator("#main summary", { hasText: st.arrange }).click();
  await page.getByRole("checkbox", { name: plain(st.names.budget) }).uncheck();
  await page.getByRole("button", { name: `${st.up}: ${st.names.loan}` }).click();
  await expectNoAxeProblems(page);
  await page.reload();
  await page.locator("#main summary", { hasText: st.arrange }).click();
  await expect(page.getByRole("checkbox", { name: plain(st.names.budget) })).not.toBeChecked();
  await expect(page.getByRole("checkbox", { name: st.names.loan })).toBeChecked();
  await page.getByRole("checkbox", { name: st.names.loan }).uncheck();
  await expect(page.getByRole("button", { name: st.add.replace("{name}", st.names.loan) })).toBeHidden();
  await page.getByRole("button", { name: st.reset }).click();
  await expect(page.getByRole("checkbox", { name: plain(st.names.budget) })).toBeChecked();
});

test("home screen app: the offline page loads, passes axe, and the service worker is served", async ({ page, request }) => {
  const sw = await request.get("/sw.js");
  expect(sw.ok()).toBe(true);
  expect(await sw.text()).toContain("offline.html");
  await page.goto("/offline.html");
  await expect(page.getByRole("heading", { name: "You're offline" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Vous êtes hors ligne" })).toBeVisible();
  await expectNoAxeProblems(page);
});

test("looks: Stack Glass by default; each look passes axe and is remembered", async ({ page }) => {
  const l = t.looks;
  await page.goto("/profile");
  await expect(page.locator("html")).toHaveAttribute("data-look", "glass");
  for (const id of ["ice", "classic", "liquid", "night", "ember", "glass"] as const) {
    await page.getByRole("radio", { name: new RegExp(l.names[id]) }).check();
    await expect(page.locator("html")).toHaveAttribute("data-look", id);
    await expectNoAxeProblems(page);
  }
  await page.getByRole("radio", { name: new RegExp(l.names.ember) }).check();
  await page.goto("/dashboard");
  await expect(page.locator("html")).toHaveAttribute("data-look", "ember");
  await expectNoAxeProblems(page);
  await page.goto("/check");
  await expectNoAxeProblems(page);
});

test("colour wheel: one colour builds a whole look that passes axe in light and dark, and is remembered", async ({ page }) => {
  const l = t.looks;
  await page.goto("/profile");
  await page.getByRole("radio", { name: new RegExp(l.custom) }).check();
  await page.getByRole("slider", { name: l.colour }).fill("18");
  await expect(page.locator("html")).toHaveAttribute("data-look", "custom");
  await expectNoAxeProblems(page);
  await page.getByLabel(l.customDark).check();
  await expectNoAxeProblems(page);
  await page.goto("/dashboard");
  await expect(page.locator("html")).toHaveAttribute("data-look", "custom");
  await expect(page.locator("html")).toHaveAttribute("style", /color-scheme:dark/);
  await expectNoAxeProblems(page);
});

test("undo: a removed card balance comes back, and stack suggestions can wait", async ({ page }) => {
  const n = t.next;
  await page.goto("/tools/next-1000");
  await page.getByRole("button", { name: n.addDebt }).click();
  await page.getByLabel(n.balance).fill("2500");
  await page.getByRole("button", { name: `${n.removeDebt}: ${n.kinds.card}` }).click();
  await expect(page.getByLabel(n.balance)).toHaveCount(0);
  await page.getByRole("status").getByRole("button", { name: t.budget.undo }).click();
  await expect(page.getByLabel(n.balance)).toHaveValue("2500");

  const st = t.stacks;
  await page.goto("/tools/benefits");
  await page.getByLabel(t.benefits.income).fill("60000");
  await page.goto("/dashboard");
  await page.locator("#main summary", { hasText: st.arrange }).click();
  await page.getByRole("button", { name: st.presetBudgeting }).click();
  await page.goto("/tools/benefits");
  await page.getByLabel(t.loan.payment).fill("300");
  await page.goto("/dashboard");
  await page.getByRole("button", { name: `${st.notNow}: ${st.names.loan}` }).click();
  await expect(page.getByRole("button", { name: `${st.notNow}: ${st.names.loan}` })).toBeHidden();
  await page.reload();
  await expect(page.getByRole("button", { name: st.add.replace("{name}", st.names.loan) })).toBeHidden();
  await expectNoAxeProblems(page);
});

test("match my device: a light look swaps to its dark partner when the device goes dark, and back", async ({ page }) => {
  const l = t.looks;
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/profile");
  await expect(page.locator("html")).toHaveAttribute("data-look", "glass");
  await page.getByRole("switch", { name: l.device, exact: true }).check();
  await expect(page.locator("html")).toHaveAttribute("data-look", "night");
  await expectNoAxeProblems(page);
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-look", "glass");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/dashboard");
  await expect(page.locator("html")).toHaveAttribute("data-look", "night");
  await page.goto("/profile");
  await expect(page.getByRole("radio", { name: new RegExp(l.names.glass) })).toBeChecked();
  await page.getByRole("switch", { name: l.device, exact: true }).uncheck();
  await expect(page.locator("html")).toHaveAttribute("data-look", "glass");
});

test("first screen: one layer per stack, and the shape grows when a stack is added", async ({ page }) => {
  await page.goto("/");
  const layers = page.getByRole("list", { name: t.stacks.label }).getByRole("listitem");
  const before = await layers.count();
  expect(before).toBeGreaterThan(0);
  await expectNoAxeProblems(page);
  await page.goto("/tools/benefits");
  await page.getByLabel(t.benefits.income).fill("60000");
  await page.goto("/dashboard");
  await page.locator("#main summary", { hasText: t.stacks.arrange }).click();
  await page.getByRole("button", { name: t.stacks.presetEverything }).click();
  await page.goto("/");
  await expect(layers).toHaveCount(STACK_IDS.length);
});

test("fun themes: each one passes axe and follows the page", async ({ page }) => {
  const l = t.looks;
  await page.goto("/profile");
  for (const id of ["transit", "matchday", "arcade", "skyline"] as const) {
    await page.getByRole("radio", { name: l.names[id] }).check();
    await expect(page.locator("html")).toHaveAttribute("data-look", id);
    await expectNoAxeProblems(page);
  }
  await page.goto("/dashboard");
  await expect(page.locator("html")).toHaveAttribute("data-look", "skyline");
  await expectNoAxeProblems(page);
});

test("the page title folds into the header after scrolling, on wide screens", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto("/faq");
  const title = page.getByTestId("header-title");
  await expect(title).toHaveText("");
  await page.mouse.wheel(0, 1500);
  await expect(title).toHaveText(plain(t.faq.title));
  await page.mouse.wheel(0, -5000);
  await expect(title).toHaveText("");
});

test("style: Stack Bold can be picked and is remembered", async ({ page }) => {
  const l = t.looks;
  await page.goto("/profile");
  await expect(page.locator("html")).toHaveAttribute("data-style", "soft");
  await page.getByRole("radio", { name: l.styles.bold }).check();
  await expect(page.locator("html")).toHaveAttribute("data-style", "bold");
  await page.goto("/dashboard");
  await expect(page.locator("html")).toHaveAttribute("data-style", "bold");
  await page.goto("/profile");
  await page.getByRole("radio", { name: l.styles.soft }).check();
  await expect(page.locator("html")).toHaveAttribute("data-style", "soft");
});

// Dimitri's picks from Design's style options (Dec 23; design step 17): Tactile, Compact view and Editorial long reads.
test("style: Tactile and Compact view can be picked and are remembered; the FAQ reads in one wide column", async ({ page }) => {
  const l = t.looks;
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/profile");
  const html = page.locator("html");
  await page.getByRole("radio", { name: l.styles.tactile }).check();
  await expect(html).toHaveAttribute("data-style", "tactile");
  await page.getByRole("switch", { name: l.compact, exact: true }).check();
  await expect(html).toHaveAttribute("data-density", "compact");
  await expect.poll(() => page.locator("body").evaluate((el) => getComputedStyle(el).fontSize)).toBe("15px");
  await expectNoAxeProblems(page);
  await page.goto("/faq");
  await expect(html).toHaveAttribute("data-style", "tactile");
  await expect(html).toHaveAttribute("data-density", "compact");
  const faq = page.locator("#main .editorial");
  expect(await faq.evaluate((el) => el.getBoundingClientRect().width)).toBeLessThanOrEqual(680);
  expect(await faq.locator("h1").evaluate((el) => getComputedStyle(el).fontSize)).toBe("56px");
  await page.goto("/profile");
  await page.getByRole("switch", { name: l.compact, exact: true }).uncheck();
  await expect(html).not.toHaveAttribute("data-density", "compact");
  await page.getByRole("radio", { name: l.styles.soft }).check();
});

test("stacks: drag a stack to the top", async ({ page }) => {
  const st = t.stacks;
  await page.goto("/tools/benefits");
  await page.getByLabel(t.benefits.income).fill("60000");
  await page.goto("/dashboard");
  await page.setViewportSize({ width: 1280, height: 1600 });
  await page.locator("#main summary", { hasText: st.arrange }).click();
  const items = page.locator("li[data-stack]");
  await items.first().scrollIntoViewIfNeeded();
  // The arrange list grows open with an animation; read the boxes only once it has stopped moving.
  await waitForSettled(page);
  const last = page.locator("li[data-stack]:has(.drag-handle)").last();
  const lastId = await last.getAttribute("data-stack");
  const from = await last.locator(".drag-handle").boundingBox();
  const to = await items.first().boundingBox();
  await page.mouse.move(from!.x + 5, from!.y + 5);
  await page.mouse.down();
  await page.mouse.move(to!.x + 20, to!.y + 5, { steps: 8 });
  await page.mouse.up();
  await expect(items.first()).toHaveAttribute("data-stack", lastId!);
});

test("on a phone, the layer for the stack in view lights up as you move through them", async ({ page }) => {
  const st = t.stacks;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tools/benefits");
  await page.getByLabel(t.benefits.income).fill("60000");
  await page.goto("/dashboard");
  const pos = page.locator(".stacks-pos");
  const total = String(DEFAULT_STACKS.length);
  await expect(pos).toHaveText(st.position.replace("{n}", "1").replace("{total}", total));
  await page.getByRole("button", { name: st.next }).click();
  await expect(pos).toHaveText(st.position.replace("{n}", "2").replace("{total}", total));
  await expect(page.locator(".stacks-layers span.on")).toHaveCount(1);
  await expectNoAxeProblems(page);
});

test("family: a child's RESP shows what's left for the full grant, and the stack can be added", async ({ page }) => {
  const g = t.guard;
  const f = t.family;
  await page.goto("/family");
  await expect(page.getByText(f.kidsNone)).toBeVisible();
  await page.goto("/tools/savings-room");
  await page.getByRole("button", { name: g.addChild }).click();
  await page.getByLabel(g.childName).fill("Leo");
  await page.getByLabel(g.childAge).fill("5");
  await page.getByLabel(g.yearIn).fill("1000");
  await page.goto("/family");
  await expect(page.getByRole("listitem").filter({ hasText: "Leo" })).toContainText("$1,500");
  await expectNoAxeProblems(page);
  await page.goto("/tools/benefits");
  await page.getByLabel(t.benefits.income).fill("60000");
  await page.goto("/dashboard");
  await page.getByRole("button", { name: t.stacks.add.replace("{name}", t.stacks.names.family) }).click();
  await expect(page.getByRole("region", { name: t.stacks.label }).getByRole("heading", { name: t.stacks.names.family })).toBeVisible();
});

test("pension timing: a short horizon favours an early start and a long one a late start", async ({ page }) => {
  const p = t.pensions;
  await page.goto("/tools/pension-timing");
  await page.getByRole("spinbutton", { name: p.cppAt65 }).fill("1000");
  await page.getByRole("spinbutton", { name: p.until }).fill("95");
  await expect(page.getByRole("heading", { name: p.bestHeading.replace("{age}", "70").replace("{until}", "95") })).toBeVisible();
  await expect(page.getByText(p.breakEven.replace("{age}", "82"))).toBeVisible();
  await page.getByRole("spinbutton", { name: p.until }).fill("72");
  await expect(page.getByRole("heading", { name: p.bestHeading.replace("{age}", "62").replace("{until}", "72") })).toBeVisible();
  await expectNoAxeProblems(page);
});

test("currency cost: brokerages are listed cheapest first with your own rate", async ({ page }) => {
  const f = t.fx;
  await page.goto("/net-worth");
  await page.getByRole("spinbutton", { name: f.yearly }).fill("12000");
  await page.getByRole("spinbutton", { name: f.own }).fill("0.2");
  const firstRow = page.locator("table").filter({ hasText: f.colWhere }).locator("tbody tr").first();
  await expect(firstRow).toContainText(f.yourRate);
  await expectNoAxeProblems(page);
});

test("card timing: a card with a limit shows the share in use and when to pay", async ({ page }) => {
  const n = t.next;
  const c = t.credit;
  await page.goto("/tools/next-1000");
  await page.getByRole("button", { name: n.addDebt }).click();
  await page.getByRole("spinbutton", { name: n.balance }).fill("300");
  await page.getByRole("spinbutton", { name: c.limit }).fill("1000");
  await expect(page.getByText(c.used.replace("{n}", "1").replace("{pct}", "30"))).toBeVisible();
  await expect(page.getByText(c.addDay)).toBeVisible();
  await page.getByRole("spinbutton", { name: c.statementDay }).fill("15");
  await expect(page.getByText(c.addDay)).toHaveCount(0);
  await expectNoAxeProblems(page);
});

test("a broken link lands on a page that says so in both languages and offers a way back", async ({ page }) => {
  const errors = watchErrors(page);
  const res = await page.goto("/this-page-does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Page not found / Page introuvable" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Home / Accueil" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Dashboard / Tableau de bord" })).toBeVisible();
  await expectNoAxeProblems(page);
  expect(errors).toEqual([]);
});

test("pension timing: the table fits a 320 px phone with no sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/tools/pension-timing");
  const box = page.getByRole("region", { name: t.pensions.tableCaption.replace("{until}", "90") });
  await expect(box).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(await box.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await expectNoAxeProblems(page);
});

test("parental leave: salary from the profile gives a month-by-month plan, and the gap goes into the budget", async ({ page }) => {
  const errors = watchErrors(page);
  const l = t.leave;
  await page.goto("/family/leave");
  await expect(page.getByText(l.needIncome)).toBeVisible();
  await page.goto("/check");
  // Scope to #main: while the page streams in, a hidden copy of the form can sit outside it for a moment (CI, Dec 21).
  await page.locator("#main").getByLabel(t.check.province).selectOption("ON");
  await page.locator("#main").getByLabel(t.check.income).fill("70000");
  await page.goto("/family");
  await page.getByRole("link", { name: l.familyLink }).click();
  await expect(page.getByRole("heading", { name: l.resultHeading })).toBeVisible();
  await expect(page.getByRole("table")).toBeVisible();
  await page.getByRole("button", { name: l.addBudget }).click();
  await expect(page.getByRole("link", { name: l.openBudget })).toBeVisible();
  await expectNoAxeProblems(page);
  expect(errors).toEqual([]);
});

test("first run: one question a screen, no goal questions, and goals come after, on Home and in the budget", async ({ page }) => {
  const errors = watchErrors(page);
  const s = t.start;
  const g = t.goals;
  const next = () => page.getByRole("button", { name: s.next, exact: true }).click();
  await page.goto("/");
  // Linked from the home page for people with nothing saved yet; never forced.
  await page.locator("main").getByRole("link", { name: s.title, exact: true }).click();
  await expect(page.getByRole("heading", { name: s.helpHeading })).toBeVisible();
  await page.getByLabel(s.help.save).check();
  await page.getByLabel(s.help.budget).check();
  await expectNoAxeProblems(page);
  await next();

  // No goal screens (design hand-off step 7, Dec 22, 2026): province comes straight after help.
  // Province and pay schedule are skipped here; the salary goes in as typed.
  await expect(page.getByRole("heading", { name: s.provinceHeading })).toBeFocused();
  await page.getByRole("button", { name: s.skip, exact: true }).click();
  await expect(page.getByRole("heading", { name: s.payHeading })).toBeFocused();
  await page.getByRole("textbox", { name: s.payLabel, exact: true }).fill("70000");
  await next();
  await expect(page.getByRole("heading", { name: s.freqHeading })).toBeFocused();
  await page.getByRole("button", { name: s.skip, exact: true }).click();
  // The setup questions can each be skipped; a skipped one turns nothing on.
  for (const heading of [s.cardsHeading, s.housingHeading, s.investHeading, s.sharesHeading]) {
    await expect(page.getByRole("heading", { name: heading })).toBeFocused();
    await page.getByRole("button", { name: s.skip, exact: true }).click();
  }
  await expect(page.getByRole("heading", { name: s.planHeading })).toBeVisible();
  for (const id of ["found", "pay", "budget", "profile", "room"] as const) {
    await expect(page.getByRole("checkbox", { name: plain(t.stacks.names[id]) })).toBeChecked();
  }
  // No goal was asked for, so Goals isn't started yet.
  for (const id of ["goals", "cards", "benefits", "pension", "shared"] as const) {
    await expect(page.getByRole("checkbox", { name: plain(t.stacks.names[id]) })).toHaveCount(0);
  }
  await next();

  await expect(page.getByRole("heading", { name: s.resultHeading })).toBeFocused();
  await expect(page.getByText(s.resultNothing, { exact: true })).toBeVisible();
  // Nothing found yet (no card spending or RRSP), so take-home is the headline.
  await expect(page.getByText(/^\$[\d,]+ lands each payday$/)).toBeVisible();
  await expect(page.getByRole("link", { name: s.resultOpen })).toHaveAttribute("href", "/check");
  await expectNoAxeProblems(page);
  // Goals come after, in part 2 on Home, once the quick tour is skipped (e2e/tour.spec.ts); Your goals in the budget starts empty.
  await page.goto("/dashboard");
  await page.getByRole("dialog", { name: t.tour.steps.stacks.title }).getByRole("button", { name: t.tour.skip }).click();
  await expect(page.locator("#main").getByRole("heading", { name: t.aims.cardTitle })).toBeVisible();
  await page.goto("/budget");
  await expect(page.getByRole("heading", { name: g.heading, exact: true })).toBeVisible();
  await expect(page.locator("#main").getByLabel(g.target)).toHaveCount(0);
  await expect(page.getByRole("button", { name: g.add })).toBeVisible();
  await expectNoAxeProblems(page);
  expect(errors).toEqual([]);
});

test("feedback: a bot that fills the hidden field gets a normal answer, a person gets the real one", async ({ page }) => {
  const errors = watchErrors(page);
  // Bot: fills the hidden trap and sends at once. It's told "sent" and nothing is saved.
  await page.goto("/feedback");
  const form = page.locator("#main form");
  await form.getByLabel(t.feedback.message).fill("buy cheap pills");
  await form.locator('input[name="website"]').fill("spam.example", { force: true });
  await form.getByRole("button", { name: t.feedback.send }).click();
  await expect(page.locator("#main").getByText(t.feedback.sent)).toBeVisible();

  // Person: types, takes a moment, sends. In CI accounts are off, so the real answer is "off".
  await page.goto("/feedback");
  await page.locator("#main form").getByLabel(t.feedback.message).fill("The budget page is great");
  await page.waitForTimeout(3000);
  await page.locator("#main form").getByRole("button", { name: t.feedback.send }).click();
  await expect(page.locator("#main").getByText(t.feedback.off)).toBeVisible();
  expect(errors).toEqual([]);
});

test("feedback: typed words survive a reload, and are dropped once sent", async ({ page }) => {
  const errors = watchErrors(page);
  const box = () => page.locator("#main form").getByLabel(t.feedback.message);
  await page.goto("/feedback");
  await box().fill("The budget page is great.\nOne idea: a yearly view.");
  await page.reload();
  await expect(box()).toHaveValue("The budget page is great.\nOne idea: a yearly view.");
  // A send that answers "sent" drops the draft. CI has no database, so the hidden-field answer
  // (which also says "sent") stands in for a real send here.
  await page.locator('#main form input[name="website"]').fill("x", { force: true });
  await page.locator("#main form").getByRole("button", { name: t.feedback.send }).click();
  await expect(page.locator("#main").getByText(t.feedback.sent)).toBeVisible();
  await page.goto("/feedback");
  await expect(box()).toHaveValue("");
  expect(errors).toEqual([]);
});

test("rate change: lines of credit from Cards and loans fill the variable balance in one tap", async ({ page }) => {
  await page.goto("/faq");
  await page.evaluate(() =>
    window.localStorage.setItem(
      "anna_profile_v1",
      JSON.stringify({ debts: [{ kind: "line", balance: 12000, rate: 7.95 }, { kind: "heloc", balance: 8000, rate: 5.95 }, { kind: "card", balance: 3000, rate: 20.99 }] }),
    ),
  );
  await page.goto("/tools/rate-change");
  await expect(page.getByTestId("rate-from-debts")).toContainText("$20,000");
  await page.getByRole("button", { name: t.rate.useDebts.replace("{total}", "$20,000") }).click();
  await expect(page.locator("#variable-debt")).toHaveValue("20000");
  await expect(page.getByTestId("rate-from-debts")).toHaveCount(0);
  await expectNoAxeProblems(page);
});
