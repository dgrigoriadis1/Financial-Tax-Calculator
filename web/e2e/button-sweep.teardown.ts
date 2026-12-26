import { test } from "@playwright/test";
import { writeReport } from "./button-sweep-report";

// Runs after the three sizes of e2e/button-sweep.spec.ts (the "button-sweep" project's teardown in
// playwright.config.ts), pass or fail, and writes the merged report and summary from every size's part.
test("write the button sweep report", () => {
  const { totals } = writeReport();
  console.log(`Button sweep: ${JSON.stringify(totals)}. Report in test-results/button-sweep/summary.md`);
});
