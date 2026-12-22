# Making Anna feel fast

From Dimitri's Reels & Repos post (Dec 22, 2026, reel by @luiginunesbiz): "Some things to make it feel fast". The reel lists ten tips. Its eleventh ("have someone else do them") is an ad and is left out.

These rules sit beside the timing rules in `system.md` (press state within 100 ms, result or skeleton within 400 ms) and the slow-connection cases in `docs/RESILIENCE.md`. The builder follows them, design prep reviews against them, and the tester checks them.

| # | Tip | Anna today | Rule |
| --- | --- | --- | --- |
| 1 | Skeletons, not spinners | Have: `web/app/loading.tsx` shows page-shaped layers after 300 ms, no spinner | Keep it. Every new page or stack that waits on data gets a skeleton shaped like its real content, never a spinner. |
| 2 | Optimistic updates | Have (Dec 22, 3.55): stack taps, goal answers and Replay the tour show at once and are put back with Retry if the account save fails (`lib/profile/optimistic.ts`, through the one save path rather than `useOptimistic`) | A tap that saves (tick, rename, move a stack, add a goal) changes the screen at once and saves in the background. A failed save puts it back with a plain message. React's `useOptimistic` is the tool. |
| 3 | Show saved data first | Have (Dec 22, 3.55): the browser copy first, the account's only when it differs, "Updated just now", and "Last updated …" when the account can't be read | Signed-in pages open on what the person saw last time (the browser copy) and refresh behind it. A small "Updated just now" line appears only if the numbers changed. |
| 4 | Blurred placeholder for images | Not needed yet: Anna has almost no photos | When card images or the opening screen's still picture arrive, use `next/image` with a blurred placeholder, so nothing pops in. |
| 5 | Wait for typing to pause, drop old requests | Have for now: page search filters in the browser, with no request | Any search that asks the server (cards, places, later tickers) waits about 250 ms after typing stops and cancels the earlier request, so an old answer never replaces a newer one. |
| 6 | Long lists draw only what is on screen | Not needed yet | Once imported spending can reach hundreds of rows, a list over about 100 rows draws only the visible rows (or pages by month). |
| 7 | Modern image formats at the right size | Not needed yet | Every image goes through `next/image` with `sizes`, so a phone never downloads a desktop-sized picture. Turn on AVIF in `next.config.ts` when the first image lands. |
| 8 | Start loading the next screen early | Have: Next.js links load the next page ahead of the tap | Keep using `<Link>` for every move between pages, including the floating tab bar and the dashboard stacks. No `prefetch={false}` without a reason written beside it. |
| 9 | Preload the font, matched fallback | Have: `next/font` preloads Manrope and sizes the fallback to match | Keep it. One font only (`system.md`), so there is only one file to load. |
| 10 | Act on press, not release | Partly: the press state shows at once; the stack drag starts on press | Press states show on pointer down. Only the tab bar may switch on pointer down. Anything that saves, deletes, sends or pays stays on a full tap, so a scroll or a slip of the finger never triggers it. |

## For the build team

Gaps to build, smallest first: optimistic saves on the dashboard and settings (2), saved-data-first on signed-in pages (3). Items 4 to 7 wait until images, server search or long lists exist; the builder applies them when those arrive.

## For the tester

- A save shows its result before the server answers, and a forced failure rolls it back with a message.
- With the network slowed, a signed-in page shows last time's numbers, not an empty skeleton, once it has been opened before.
- No page uses a spinner.
