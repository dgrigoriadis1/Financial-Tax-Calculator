# Anna's design system: the three moves that make it feel premium

From Dimitri, Dec 21, 2026, on a reel about why some apps feel expensive:

> "Building a design system which keeps consistency between spacing font colours padding, to name a few, starting from design systems that already work so it feels like a sleep and expensive Apple app"
>
> "It has to feel fast, every touch click loading bar has a quick response and works in the background so that the quick motions on a screen and no lagging are what make it feel premium"
>
> "Don't overly innovate the layout basics meaning users have a general knowledge of how apps like these works so don't completely overdue it and change everything so that it makes it confusing to use"

## 1. One system, borrowed from one that works

Start from Apple's Human Interface Guidelines and build every screen from the same few tokens in `web/app/globals.css`. No one-off sizes, colours or spacing in components.

| Token set | Starting scale (from Apple HIG; the look sets colours) |
| --- | --- |
| Spacing | 4, 8, 12, 16, 20, 24, 32, 40, 48 px (an 8-point grid with 4 for tight spots) |
| Type | 34 large title, 28 title, 22, 20, 17 body and headline, 15 secondary, 13 footnote, 12 caption; respects the person's text size |
| Radius | 8 small controls, 14 cards (today's `--radius`), 22 sheets; nested corners get smaller inside |
| Tap targets | at least 44 by 44 px |
| Motion | 120 ms press, 200 ms move, 250 ms sheet, ease-out; Reduce motion turns them into fades |
| Elevation | at most three surface levels per look |
| Colour | from the chosen look's tokens (`docs/design/look-tokens.json`); text roles from one neutral ramp |

## 2. Fast in the hand

- Every tap answers inside 100 ms: a press state at once, the result or a skeleton within 400 ms (Doherty, `ux-laws.md`).
- Save in the background and show the change right away (optimistic), with Undo; a failure rolls back with a plain message (`docs/RESILIENCE.md`).
- Compute what the browser can (tax, cards, budget) without a round trip; prefetch the next page on hover or when it comes into view.
- No layout jumps: images and charts keep their space while loading.
- Short waits under 300 ms show nothing; longer ones show a skeleton shaped like the real page.

## 3. Familiar layout

Keep the patterns people already know (Jakob's law): bottom tab bar on phones, back in the top left, sheets slide up, swipe between stacks with arrows too, settings where settings usually are. Anna stands out through its stacks, colours and motion, not by moving the basics.

## How it's checked

The builder builds to it, design prep reviews against it, and the tester checks tap targets, feedback times and layout shift in the browser tests. Backlog item 24 puts the token scales into `globals.css` and moves today's one-off values onto them.
