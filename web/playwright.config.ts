import { defineConfig, devices } from "@playwright/test";

// Browser tests: click through every page in English and French in a real
// browser (Chromium). Run after `npm run build` with `npm run e2e`.
const PORT = 3998;

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "retain-on-failure" },
  projects: [
    // `npm run e2e`: every browser test except the button sweep.
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, testIgnore: /button-sweep/ },
    // `npm run e2e:sweep`: clicks every control on every page at three sizes (e2e/button-sweep.spec.ts), then the
    // teardown project merges the three sizes into test-results/button-sweep/report.json and summary.md.
    {
      name: "button-sweep",
      testMatch: /button-sweep\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], trace: "off" },
      teardown: "button-sweep-report",
    },
    { name: "button-sweep-report", testMatch: /button-sweep\.teardown\.ts/ },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
