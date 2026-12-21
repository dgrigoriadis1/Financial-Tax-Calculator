# Small transitions (20 from a reel)

From Dimitri, Dec 21, 2026: a reel and screenshot titled "20 high craft transitions AI won't do unless you ask". The list is the reel's; the verdicts are the team's, checked against `docs/design/system.md` (motion tokens), the 20 slop signs (`.claude/skills/unslop/references/signs-20.md`) and the ten UX laws. The design team keeps the final say on how each one looks in each colourway.

Rules for every transition:
- Only on something the person did (tap, type, save, hover). Nothing moves on its own or on scroll (slop sign 19).
- Motion tokens only: 120 ms press, 200 ms move, 250 ms sheet, ease-out. Under 400 ms in all, and never blocks the next tap.
- `transform` and `opacity` only, so no layout shift.
- Reduce motion turns each into a plain fade or nothing.
- One motion per moment; the result must also be clear in text for screen readers (for example "Saved" in a live region).

| # | Transition | Verdict | Where in Anna |
| --- | --- | --- | --- |
| 1 | 3D tilt | Skip | A gimmick on money screens; Dimitri dropped the 3D A on Dec 21 |
| 2 | Number pop-in | Add | Totals and results when an input changes (tax owed, budget left, net worth); tabular figures so digits don't jump |
| 3 | Text state swaps | Add | Buttons: Save, Saving, Saved; Copy, Copied |
| 4 | Confetti burst | Skip | Reads as AI-made and childish for money; a goal reached gets the success check (7) |
| 5 | Plus reveal (gooey) | Add, plain | The add-a-stack button opens its menu with a simple morph, not the gooey blob |
| 6 | Icon swap | Add | Hide amounts eye, copy to check, expand to collapse |
| 7 | Success check | Add | After a save, an add or a finished check |
| 8 | Avatar group hover | Later | Shared budget members, desktop only, once members show as a group |
| 9 | Card stack hover | Add | Home stacks: the layers fan a little on hover or press, matching the five-layer mark |
| 10 | Error state shake | Add | A small shake on the field that failed, plus the message and `aria-invalid` (none in the code today) |
| 11 | Input clear with dissolve | Later | Page search clear button |
| 12 | Skeleton loader and reveal | Have | Loading placeholders since Dec 17 (`load-line`, `load-layer` in `globals.css`) |
| 13 | Text reveal | Skip | Content appears at once; motion only on interaction (slop sign 19) |
| 14 | Shimmer text | Skip | The "AI is thinking" look; Anna has no AI feature |
| 15 | Organic shimmer | Skip | Same reason as 14 |
| 16 | Dropdown menu morph | Add | Menus grow from the button that opened them |
| 17 | Toast open and close | Partly | `UndoToast` exists; add a slide-up and fade out with the tokens |
| 18 | Like button | Add, adapted | Pinning a stack or saving a card to compare; no likes in Anna |
| 19 | Learn more hover | Add | "How this is worked out" links: underline slides in; no arrow (slop sign 1) |
| 20 | Checkbox check draws itself | Add | Dashboard checklist, benefits check, any tick box |

Count: 1 have, 1 partly, 11 add, 2 later, 5 skip. Backlog item 28.
