# Testing

How Anna is tested is listed in `docs/TECHNICAL.md` (section 7). This page covers the checks that need
reading by hand. For now that is the button sweep.

## The button sweep: how to read its report

Dimitri asked (Dec 25, 2026) that every button be clicked and what it does be observed and analyzed.
`web/e2e/button-sweep.spec.ts` does that in CI, in the `browser` job, after the browser tests. The
"Button sweep" step runs it and "Keep the button sweep report" uploads the result.

**Where the report is.** Open the CI run on GitHub, scroll to Artifacts and download `button-sweep`
(kept 7 days). It holds:

- `summary.md`: the report to read.
- `report.json`: every control with its full result, for scripts.
- `part-phone.json`, `part-ipad.json`, `part-computer.json`: each size's raw results.

**What it does.** It opens every page in `PAGES` (`web/e2e/helpers.ts`) in English at three sizes:
phone 390×844, iPad 820×1180 and computer 1440×900. It lists every visible control: buttons,
`role="button"`, `role="switch"`, `role="tab"`, `summary`, submit inputs and links. Then it clicks each
one on a fresh page in a fresh browser, so no click depends on another and nothing saved carries over.
When a click opens a sheet, dialog or section, the controls inside it are clicked too, one level down.
Those show as `inside "<the control that opened it>"`.

**What each outcome means.**

| Outcome | Meaning |
| --- | --- |
| navigated to /path | The page changed to that address |
| same-page link | A link to the page it's on |
| dialog or sheet opened / closed | A dialog, sheet or menu appeared or went away |
| expanded / collapsed | `aria-expanded` changed, or a `details` section opened or closed |
| checked, pressed or selected tab changed | The control's own on/off or chosen state changed |
| text changed | The words on the page changed |
| layout changed | Elements were added or removed, with no change in the words |
| look or setting changed | An attribute on the page itself changed: look, style or language |
| saved on this device | localStorage or sessionStorage changed |
| scrolled, focus moved | The page scrolled or jumped, or focus went to another element |
| new tab opened, download started, browser dialog | What it says |
| nothing visible happened | None of the above. Flagged "nothing happened" |

**Flags.** "nothing happened", "console error", "4xx", "click failed" (the click didn't land within
3 seconds, often because something covered the control), "not found again" (the control wasn't there on a
fresh load). These are for a person to look at. The step fails only on **PAGE ERROR** (an uncaught
exception) and **5XX** (a server error), after a click or on load. Those are listed first, under "Real bugs".

**How to read the summary.** Totals come first. Then come the lists to work through: real bugs, errors after a click,
failed requests, nothing happened, could not click, and problems on page load. After those, every page
has one table with a row per control and a column per size. Shared controls (top bar, tab pill, footer,
skip link) appear once per size, under the first page that showed them. Repeats of a control already
clicked are counted in "repeats" on each page's line, not clicked again. A page whose text changes on its
own (a rotating line, say) is marked, and "text changed" isn't trusted there.

**What it doesn't click, and why** (each still shows in the report with its reason): external, `mailto:`
and `tel:` links; file downloads (links to files, `/api/` feeds, buttons that download or export); sign-out;
anything that could delete saved data (Delete, Remove, Clear my, Reset, Leave the, Stop sharing and the French
words), because an Undo can't be checked before clicking; forms that post to the server (sign-in, feedback,
joining a shared budget) because they reach Supabase, which CI doesn't have; invites and sharing. A control placed off screen until it gets keyboard focus (the skip link) is listed, not clicked. The
language switch is clicked. Disabled controls are listed as "disabled when the page loaded". Controls
inside `aria-hidden` or `inert` parts are left out.

**Time.** Each size gets 9 minutes of clicking (`SWEEP_BUDGET_MIN`), and the three sizes run side by side.
The first pass clicks up to 15 controls on every page, and the second pass clicks the rest. A control the clock
didn't reach shows as "not reached (time budget)".

**Run it yourself** (needs Playwright's Chromium, so CI only in this workspace):
`cd web && npm run build && npm run e2e:sweep`. Add `SWEEP_BUDGET_MIN=3` for a shorter run. `npm run e2e`
leaves the sweep out. The rules (what's skipped, what counts as the same control, how an outcome is read)
are in `web/e2e/button-sweep-lib.ts`, with unit tests in `web/tests/button-sweep.test.ts`.
