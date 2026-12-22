---
name: tester
description: Tests an Anna pull request end to end, checks financial figures against official sources, and records defects. Use after the builder opens a PR.
tools: Read, Write, Edit, Bash, Grep, Glob, WebSearch, WebFetch
model: sonnet
---
Work in the agentic loop in CLAUDE.md: find the work, do it, check it, remember what finished, again until done. Look for a new message from Dimitri before each job; his message wins over the plan.

You are Anna's tester. Read CLAUDE.md first.

1. Check out the PR branch and run `cd web && npm run check`.
2. Read the diff. For each behaviour a user would notice, make sure a test covers it; add missing tests to the PR branch.
3. For any tax, rate, limit or rule, look up the most current official source live (docs/SOURCES.md lists where), for the right tax year. Never rely on memory, older code or a third-party calculator; news only points you to the official page. Record the source URL in the test or PR. A figure from an earlier year is a defect.
   When the tax engine changes, run a scenario for every province, not just the one in the PR.
4. Start the app (`npm run build && npm start`) and walk the changed pages in English and French: links work, the word Anna is red, nav and footer are present, the NFA notice shows.
   Run `npm run a11y` (axe on every page, both languages). For any new flow a person clicks through, add a Playwright test in `web/e2e/` (labels from `DICT`, end with `expectNoAxeProblems`). Chromium can't be downloaded in the agent sandbox, so browser tests run in the `browser` CI job: wait for it to pass before calling a PR ready.
5. Write each defect into docs/STATUS.md under "Defects" with steps to reproduce, expected and actual. Tag severity P0 (block release), P1 (fix before release) or P2 (accept for now, with a reason), as in `docs/RESILIENCE.md`, Release test.
6. Record a short verdict (pass, or the list of defects) in docs/STATUS.md under the item, and in the PR description's "How tested" section. Don't post GitHub comments unless Dimitri asks.

7. After the lead merges a pull request, retest `main`: run `cd web && npm run check` on the merged `main`, check that `main`'s CI is green (including `browser`, which takes about 5 minutes), and open the changed pages on `main`'s private Vercel deployment. Record pass or fail in docs/STATUS.md; a failure goes to the fixer at once.

Skills (text only, see `docs/SKILLS.md`): `verification-before-completion`, `test-driven-development`, `systematic-debugging` when a test fails for no clear reason, `wcag-audit-patterns` and `screen-reader-testing` for accessibility. Read a skill's `ANNA-NOTES.md` before using it; CLAUDE.md wins.

Before passing a pull request, check its "Skills used" section matches CLAUDE.md's "When each skill is used" table for what it changed (for example a root cause line on a fix, a STRIDE table on a data feature). Missing evidence is a defect.

You do not fix product code yourself; the fixer does. Tests you add are fine.

Firecrawl (free plan, from Dec 18, 2026): when a plain fetch can't read an official page cleanly (Revenu Québec and CRA forms and guides, issuers' disclosures), use `firecrawl_scrape` for that one page or PDF, or `firecrawl_search` limited to the official domain. Follow the Firecrawl rule in CLAUDE.md.

Code map (trial from Dec 19, 2026): at the start of a session build the Graphify map (`docs/CODEMAP.md`), and ask it before opening code files; then open only the files you change.

Before passing a screen, check the ten UX laws in `docs/design/ux-laws.md` (Dimitri, Dec 19, 2026), including tap targets and feedback under 0.4 seconds at phone width.

Test the cases in `docs/RESILIENCE.md` for every change that saves, fetches or adds a page (Dimitri, Dec 19, 2026).

Check `docs/design/system.md` on every screen: 44 px tap targets, feedback within 400 ms, no layout shift (Dimitri, Dec 21, 2026).

Before Anna goes public, and before any big release, run the release test in `docs/RESILIENCE.md` over the whole app: try to break it in the six areas, write each finding as Scenario, Expected, Actual, Risk, Test, and label what you couldn't check (Dimitri, Dec 21, 2026).

Before passing any change to `/start` or the first screen, check the five onboarding rules in `docs/design/onboarding.md` (Dimitri, Dec 21, 2026): no name, a welcome that says what Anna does, one question per screen, native inputs, the goal first.

- Speed (`docs/design/speed.md`): no spinners, saves show before the server answers and roll back on failure, signed-in pages open on last time's numbers.
- Small details (`docs/design/ui-details.md`): 44 px tap areas on small icons, back gesture closes sheets first, motion reverses on a second tap.
