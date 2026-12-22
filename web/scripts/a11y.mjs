// Accessibility scan: starts the built app, loads every page in English and
// French, and runs axe-core (WCAG 2.1 A and AA rules) on the HTML the server
// sends. Colour contrast can't be measured without a browser, so it's checked
// separately by tests/contrast.test.ts against the colour tokens.
// Run after `npm run build`: `npm run a11y`. Exits 1 on any violation.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { JSDOM, VirtualConsole } from "jsdom";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const PAGES = [
  "/",
  "/dashboard",
  "/check",
  "/budget",
  "/budget/statement",
  "/budget/shared",
  "/budget/shared/join",
  "/profile",
  "/settings",
  "/tools/benefits",
  "/tools/brokerage-cost",
  "/tools/credit-cards",
  "/tools/credit-score",
  "/tools/rainy-day",
  "/tools/rate-change",
  "/tools/savings-room",
  "/tools/tax-calculator",
  "/tools/tax-notice",
  "/feedback",
  "/faq",
  "/sign-in",
];
const PORT = 3999;
const base = `http://127.0.0.1:${PORT}`;

const server = spawn("npx", ["next", "start", "-p", String(PORT)], { stdio: "ignore", env: { ...process.env, PORT: String(PORT) } });
const stop = () => server.kill("SIGTERM");

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(base + "/");
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("The app didn't start. Run `npm run build` first.");
}

async function scan(path, locale) {
  const res = await fetch(base + path, { headers: { cookie: `anna_locale=${locale}` } });
  const html = await res.text();
  // jsdom has no canvas; axe only uses it for an optional icon check, so its notice is dropped.
  const virtualConsole = new VirtualConsole();
  const dom = new JSDOM(html, { url: base + path, runScripts: "outside-only", pretendToBeVisual: true, virtualConsole });
  dom.window.eval(axeSource);
  const result = await dom.window.axe.run(dom.window.document, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    rules: { "color-contrast": { enabled: false } },
  });
  const checked = dom.window.document.querySelectorAll("input, select, textarea, button, a").length;
  dom.window.close();
  return { status: res.status, violations: result.violations, checked };
}

let failures = 0;
try {
  await waitForServer();
  for (const locale of ["en", "fr"]) {
    for (const path of PAGES) {
      const { status, violations, checked } = await scan(path, locale);
      if (status >= 500) {
        failures++;
        console.log(`✗ ${locale} ${path}: HTTP ${status}`);
        continue;
      }
      if (violations.length === 0) {
        console.log(`✓ ${locale} ${path} (${checked} elements checked)`);
        continue;
      }
      failures += violations.length;
      console.log(`✗ ${locale} ${path}`);
      for (const v of violations) {
        console.log(`   ${v.id} (${v.impact}): ${v.help}`);
        for (const n of v.nodes.slice(0, 3)) console.log(`     ${n.target.join(" ")}`);
      }
    }
  }
} finally {
  stop();
}
if (failures) {
  console.log(`\n${failures} accessibility problem(s).`);
  process.exit(1);
}
console.log("\nNo accessibility problems found by axe.");
