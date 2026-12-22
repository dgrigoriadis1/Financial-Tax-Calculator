# 20 small UI details

From Dimitri's Reels & Repos post (Dec 22, 2026, reel by @murphmaxxing, "20 UI tips to send to Claude for better design", small UX details from Apple, Linear and others): "UI tips to include in our platform in case we're missing any". The reel's full prompt sits behind a comment-to-get offer, so this page works from the 20 names on screen.

Tally (Dec 22, after backlog 36): 14 have, 2 partly, 1 for Design to try, 2 later, 1 not needed (was 8 have, 3 partly, 6 to add). Speed items also live in `speed.md`, motion in `transitions.md`, failure cases in `docs/RESILIENCE.md`.

| # | Detail | Anna today | Rule |
| --- | --- | --- | --- |
| 1 | Skeleton loaders | Have: `web/app/loading.tsx` | See `speed.md` 1. |
| 2 | Optimistic updates | Partly | See `speed.md` 2 (backlog 35). |
| 3 | Command menu | Have: page search on Ctrl+K / Cmd+K (`components/PageSearch.tsx`) | Later it can also run actions (add a goal, hide amounts), not only open pages. |
| 4 | Shortcut hints | Have (Dec 22, 3.56): `kbd.key-hint` on the search button | On computers, the search button shows its shortcut (⌘K on Mac, Ctrl K elsewhere) in a small key label, with `aria-keyshortcuts`. Hidden on phones. |
| 5 | Undo toasts | Have: `components/UndoToast.tsx` | Every removal (a goal, a stack, an entry) gets Undo in place of an "Are you sure?" box. Deleting the account keeps its confirm. |
| 6 | Stale-while-revalidate | Partly | See `speed.md` 3 (backlog 35). |
| 7 | Pre-rendering | Have: public pages are built ahead; links load the next page early | See `speed.md` 8. |
| 8 | BlurHash placeholders | Later | When card images and the opening screen's still arrive; see `speed.md` 4. |
| 9 | View transitions | Have (Dec 22, 3.56): `lib/ui/view-transition.ts` from Home's stacks | Moving between related pages (dashboard stack to its tool, and back) uses the browser's View Transitions so the stack grows into the page. Where the browser lacks it, or Reduce motion is on, the page just changes. |
| 10 | Swipe-to-dismiss sheets | Have (Dec 22, 3.56) for the Tools sheet and page search: `useSwipeDown` in `lib/ui/sheet.ts`; the tour not yet | The tab bar's Tools sheet, page search and the quick tour close with a downward swipe on phones, as well as with the close button, Escape and a tap outside. |
| 11 | Interruptible animations | Have (Dec 22, 3.56) for menus and sheets: transitions with `@starting-style` | Motion uses CSS transitions, not fixed animations, so a second tap mid-move reverses it from where it is. No animation ever blocks a tap. |
| 12 | Predictive back | Have (Dec 22, 3.56) for page search, Tools sheet, phone menu and add menu: `useBackClose`; the tour not yet | The phone's back gesture closes an open sheet, tour or search first, then goes back a page. Going back keeps the scroll position and what was typed. |
| 13 | Hit slop | Have (Dec 22, 3.56): buttons are 44 px (`--tap`); `.tap-area`, `.btn-small`, `.link-button` and `.drag-handle` get a 44 px `::after` | Small icons (close ×, drag handle, info dot) keep their look but get invisible padding so the tap area is 44 by 44 px. |
| 14 | Safe area insets | Have: the tab bar, toasts and page bottom use `env(safe-area-inset-bottom)` | If Anna switches to edge-to-edge (`viewportFit: "cover"`) for the home-screen app, add top and side insets in the same change. |
| 15 | One-time code autofill | Later | Sign-in is an email link today. If a 6-digit code is added, its box uses `autocomplete="one-time-code"` and a number keypad, so iPhone fills it from Mail or Messages. |
| 16 | Tabular numbers | Have: every figure uses `tabular-nums` (`system.md`) | Keep it. |
| 17 | Balanced headlines | Have: `text-wrap: balance` on page and card headings | Keep it. |
| 18 | Continuous corners | Add, for Design to try | Try `corner-shape: squircle` on cards and sheets (Apple's smooth corners). Browsers without it keep today's rounded corners. Design decides whether it ships. |
| 19 | Idempotency keys | Have: saves are upserts and buttons lock while saving (`RESILIENCE.md` case 6); payments rule P4 in `docs/SECURITY-LAUNCH.md` | Keep it for every new save. |
| 20 | Safe triangle on menus | Not needed | Anna has no hover submenus. If one is added, the submenu stays open while the pointer moves toward it. |

## For the build team

Backlog item 36, smallest first: shortcut hint (4), hit area on small icons (13), back gesture closes sheets (12), swipe to close sheets (10), interruptible motion (11), view transitions from stacks (9). Design tries continuous corners (18).

## For the tester

- Every small icon has a 44 by 44 px tap area.
- The back gesture closes an open sheet before leaving the page, and coming back keeps the scroll position.
- A second tap during a motion reverses it; nothing waits for a motion to finish.
