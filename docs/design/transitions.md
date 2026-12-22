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
| 2 | Number pop-in | Have | `components/Figure.tsx`: a changed figure is drawn again and settles in (`data-pop`, `num-pop`); nothing moves on first paint; tabular figures so digits don't jump |
| 3 | Text state swaps | Have | `components/StateLabel.tsx`: Save, Saving, Saved on the tax estimate; Copy, Copied on the budget's copy button; one short live line |
| 4 | Confetti burst | Skip | Reads as AI-made and childish for money; a goal reached gets the success check (7) |
| 5 | Plus reveal (gooey) | Have, plain | Dashboard: "Change your stacks" is a plus button; the plus turns into a close mark and the menu grows from it (`.add-menu`) |
| 6 | Icon swap | Have | `IconSwap` in `components/Icon.tsx`: hide amounts eye, copy to check, the phone menu's lines to a close mark |
| 7 | Success check | Have | `SuccessCheck` in `components/StateLabel.tsx`: the tick draws itself once after a save |
| 8 | Avatar group hover | Later | Shared budget members, desktop only, once members show as a group |
| 9 | Card stack hover | Have | Home stack (`components/HomeStack.tsx`): the layers fan a little on hover or press |
| 10 | Error state shake | Have | `[aria-invalid="true"]`: a statement or trade file that can't be read, and target mix percents that don't add up to 100, shake once, turn the owed colour and point to their message (`aria-describedby`) |
| 11 | Input clear with dissolve | Later | Page search clear button |
| 12 | Skeleton loader and reveal | Have | Loading placeholders since Dec 17 (`load-line`, `load-layer` in `globals.css`) |
| 13 | Text reveal | Skip | Content appears at once; motion only on interaction (slop sign 19) |
| 14 | Shimmer text | Skip | The "AI is thinking" look; Anna has no AI feature |
| 15 | Organic shimmer | Skip | Same reason as 14 |
| 16 | Dropdown menu morph | Have | The phone menu and page search grow from the button that opened them (`menu-grow`) |
| 17 | Toast open and close | Have | `components/UndoToast.tsx`: slides up on open, fades down on close; Undo acts at once |
| 18 | Like button | Have, adapted | Pin a stack to the front on the dashboard (`pinStack`, saved in the profile); the pin fills in and settles once |
| 19 | Learn more hover | Have | "Show the math": an underline slides in on hover or focus and stays while open (`.learn-more`); no arrow |
| 20 | Checkbox check draws itself | Have | Every tick box: the check draws from one end to the other (`input[type="checkbox"]`) |

Count on Dec 22, 2026: 13 have, 2 later, 5 skip (backlog item 28 done). Every one honours Reduce motion (a plain fade or nothing), uses only the motion tokens and moves only `transform` and `opacity`. Tests: `web/tests/transitions.test.ts` (the state behind each: aria attributes, `data-state`, the label shown) and `web/e2e/craft.spec.ts` (in a real browser, Reduce motion included).
