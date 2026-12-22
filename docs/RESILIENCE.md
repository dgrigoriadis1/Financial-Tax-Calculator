# When things go wrong: Anna's resilience checklist

From Dimitri, Dec 19, 2026, on a reel listing what breaks apps in real life: "Security and crashing fixes, should be accounted for in back end always". The back end and security role checks every pull request in its scope against this list, the builder builds to it, and the tester tests it.

| # | What goes wrong | What Anna must do | How it's tested |
| --- | --- | --- | --- |
| 1 | Connection drops or switches (Wi-Fi to data) mid-action | Keep what the person typed; say "You're offline, we'll try again" and retry the save when back online; never lose a budget or profile edit | Browser test with the network cut during a save |
| 2 | Very slow connection (3G) | Show the page shell and a skeleton at once; anything the browser can compute (tax, cards) shows without waiting for the server | Browser test with throttled network |
| 3 | Hotel or café Wi-Fi returns a sign-in page instead of data (HTML where JSON was expected) | Check the response before reading it; show "Your network is blocking Anna" instead of a crash | Unit test: the fetch helper given HTML |
| 4 | The server or Supabase takes 30 seconds (or the free project is waking up) | Time out after about 10 seconds with a clear message and a Try again button; never an endless spinner | Unit test with a delayed response |
| 5 | An outside service is down (an AI provider later, an email service later, a card issuer's page) | That one part says it's unavailable; the rest of the page works | Test with the service mocked as failing |
| 6 | The same request arrives twice (double tap, retry) | Saves are idempotent: upsert by id, buttons disabled while their own request runs, joining a shared budget twice adds one member | Test sends the same save twice |
| 7 | Sign-in expires mid-session | Keep the unsaved changes in the browser, ask to sign in again with the email link, then finish the save | Browser test with the session cleared mid-edit |
| 8 | An image never loads (card art, logos) | A sized placeholder with the card's name; the layout doesn't jump | Test with the image URL failing |
| 9 | The server errors and the page shows nothing | Every route has an error screen with what happened in plain words and a way back (`error.tsx`, `not-found.tsx`); no blank screens; no personal data in the message | Browser test forcing a server error |
| 10 | A link or reminder points to something deleted (a shared budget left, a removed plan) | A friendly "This was removed" page, not a crash | Test opening a deleted item's link |
| 11 | Connection lost right after a payment | Not applicable while Anna is free and takes no payments; applies before any paid plan: confirm on the server, show the real status, never charge twice. Full payment rules: `docs/SECURITY-LAUNCH.md`, Payments (P1 to P13) | Added when payments are built |
| 12 | Permissions change while a page is open (removed from a shared budget, edit rights taken away) | The next save is refused on the server by RLS; the page says "You no longer have access to this" and reloads the right data; nothing half-saved | Test: remove a member, then save from their open page. Built Dec 22: `saveRefusal` (signed out, removed, look-only, someone saved first) checked before every shared save and again when the write changes nothing; the page names the reason and offers Load the latest version or Sign in again. `tests/resilience-cases.test.ts`, `tests/resilience-pages.test.ts`; live check on the release list |
| 13 | Huge or odd input (a pasted essay in a name, 50 digits in an amount, emoji, a 10,000-row file) | Server limits on every field length and number range (zod); file row caps; a plain message, never a hang or a crash | Unit tests at and past each limit. Built Dec 22: `lib/security/text.ts` cleans every saved name, note, nickname and feedback message (one line, no invisible characters or half emoji, limit counted in characters a person sees); number fields held at $100,000,000 (`typedAmount`), the money field says so; statements capped at 2 MB and 5,000 rows. `tests/resilience-cases.test.ts`, `e2e/resilience.spec.ts` (every page at 320 px with an odd profile) |
| 14 | The app is closed or the phone locks mid-action | Unsaved typing kept in the browser and offered back on return; a save that reached the server is shown as saved, not redone | Browser test: reload mid-edit, check the draft comes back. Built Dec 22: the profile saves on this device as it's typed (`anna_profile_unsaved` marks what the account hasn't got); the shared budget keeps a draft (`anna_shared_draft`) and offers it back. `e2e/resilience.spec.ts`, `tests/resilience-pages.test.ts` |

## Release test (before going public, and before any big release)

From Dimitri, Dec 21, 2026, on a reel about a "brutal release test": "Check the captions here to see what is needed". A happy path that works is not ready. Before Anna goes public, the tester runs this test over the whole app, not one pull request.

The instruction to the tester: don't confirm that Anna works; try to find where it breaks. Run the tests that apply, show the evidence, and label anything you couldn't check.

Six areas, each mapped to the cases above:

| Area | What to try | Cases |
| --- | --- | --- |
| Empty states | New account, no data, everything deleted | 10, plus every page's empty state |
| Invalid input | Wrong formats, huge inputs, the same form sent twice | 6, 13 |
| Interrupted flows | Offline, timeouts, app closed mid-action | 1, 2, 4, 14 |
| Repeated actions | Double taps, refreshes, retries, the same request twice | 6, 11 |
| Stale states | Expired sign-in, old cache, changed permissions | 7, 10, 12 |
| Broken dependencies | Supabase down or asleep, an outside service down, a payment failing | 3, 4, 5, 9, 11 |

### What runs where

`web/e2e/release.spec.ts` walks the six areas in English and French and runs in CI with every push; `web/e2e/resilience.spec.ts` adds cases 13 and 14 on every page. Run them alone before a release with `cd web && npm run build && npx playwright test release resilience`.

These items need a live site with real accounts and can't run in CI; the spec lists them as skipped, and the tester runs them by hand on the preview once accounts are on:

| Area | Item | Case | Why it needs the live site |
| --- | --- | --- | --- |
| Interrupted flows | Very slow connection (3G) on signed-in pages | 2 | Needs the real database behind a throttled network |
| Interrupted flows | Database takes 30 seconds or is waking up | 4 | Needs control over the database |
| Repeated actions | Shared budget Save tapped twice; the same invite used twice | 6 | Needs two signed-in accounts |
| Stale states | Sign-in expires mid-edit, then sign in again and the change saves | 7 | Needs an email sign-in |
| Stale states | Removed from a shared budget, or made look-only, while its page is open | 12 | Needs two signed-in accounts |
| Stale states | A signed-in profile change, page closed before it saved, sent up on the next visit | 14 | Needs a signed-in account |
| Broken dependencies | Supabase paused while signed in | 4, 5 | Needs control over the database |
| Broken dependencies | A payment failing | 11 | Not applicable while Anna is free |

Every finding is written as: Scenario, Expected, Actual, Risk, Test (the test that now covers it). Severity:

- **P0, block release:** data lost or shown to the wrong person, a wrong tax or money figure, a crash on a main flow.
- **P1, fix before release:** a dead end, a confusing error, a case above with no handling.
- **P2, accept for now:** only with a written reason and a backlog item.

The release goes out only with no P0 and no P1 open. Results go in `docs/STATUS.md` under backlog item 27.
