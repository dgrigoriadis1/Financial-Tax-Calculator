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
| Motion | 120 ms press, 200 ms move, 250 ms sheet, ease-out; Reduce motion turns them into fades. Which small transitions to use: `docs/design/transitions.md` |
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

The builder builds to it, design prep reviews against it, and the tester checks tap targets, feedback times and layout shift in the browser tests. The token scales are in the token block at the top of `web/app/globals.css` (Dec 21, backlog item 24), and `web/tests/design-tokens.test.ts` fails on a raw size, colour, font, type size, radius or duration anywhere else in the CSS or in an inline style.

## 18 checks so Anna doesn't look AI-made (from Dimitri's Dec 21, 2026 reel)

Dimitri: "Design hacks that should be used let me know which ones we have and which ones we should add". Status as checked in the code on Dec 21, 2026. Every screen meets all 18; the ones marked "add" are in backlog item 25.

| # | Check | Status Dec 21 | Rule at Anna |
| --- | --- | --- | --- |
| 1 | Left-align text | Have (one centred rule in the CSS) | Body text and lists left-aligned; centre only short empty states |
| 2 | One icon set | Add | Pick one line icon set with the look; no mixing styles or emoji |
| 3 | Real names and pictures | Partly | Real card and bank names already; card pictures wait on issuer permission, placeholders keep the card's shape |
| 4 | Colour comes last | Add | Build each screen in greys first, then apply the look's colours |
| 5 | One-line titles | Add | Page and card titles fit one line at phone width |
| 6 | Short labels | Add | Buttons and tabs: one to three words |
| 7 | Equal spacing | Have (tokens, Dec 21) | Spacing only from the token scale |
| 8 | Fewer lines | Add | Remove dividers and borders that spacing already does |
| 9 | Names wrap | Partly | Long names wrap or truncate cleanly, never overflow (no horizontal scroll) |
| 10 | No gradients | Have (none in the CSS) | Keep it that way unless the chosen look calls for one |
| 11 | One card style | Partly (several card classes) | One card component with size variants |
| 12 | Same crop | Partly (card slots share a shape) | Every image in a set uses the same ratio and crop |
| 13 | Status bar | Partly (manifest colour only) | Status bar and browser bar colour follow the active look |
| 14 | Keyboard-safe | Partly (number keyboards set) | Inputs stay visible above the keyboard; the main button isn't hidden by it |
| 15 | Group settings | Add | Profile, account, connections and display settings in one grouped Settings area |
| 16 | Human dates | Partly | "Today", "Tomorrow", "Dec 21"; never 2026-12-21 on screen |
| 17 | Pressed states | Have (press styles exist) | Every control has a pressed state (120 ms) |
| 18 | Real app icon | Have (the stacked-layers mark, not a letter) | Keep the mark; final icon comes with the logo redesign |

