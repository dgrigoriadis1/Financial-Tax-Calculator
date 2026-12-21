# Anna's design system: the three moves that make it feel premium

From Dimitri, Dec 21, 2026, on a reel about why some apps feel expensive:

> "Building a design system which keeps consistency between spacing font colours padding, to name a few, starting from design systems that already work so it feels like a sleep and expensive Apple app"
>
> "It has to feel fast, every touch click loading bar has a quick response and works in the background so that the quick motions on a screen and no lagging are what make it feel premium"
>
> "Don't overly innovate the layout basics meaning users have a general knowledge of how apps like these works so don't completely overdue it and change everything so that it makes it confusing to use"

## 1. One system, borrowed from one that works

Start from Apple's Human Interface Guidelines and build every screen from the same few tokens in `web/app/globals.css`. No one-off sizes, colours or spacing in components.

Dec 21, 2026 (design team's hand-off, step 2): type and spacing now follow the design team's own scales in `tokens.css`, which replace the Apple sizes first used. Nothing is set off these steps.

| Token set | Scale (design team's hand-off; the look sets colours) |
| --- | --- |
| Spacing | 4, 8, 12, 16, 24, 32, 48, 64 px (`--space-1`, `-2`, `-3`, `-4`, `-6`, `-8`, `-12`, `-16`: each name is its size in fours). The old 20 became 16 (page edges) or 24 (card padding, buttons, menu gaps); the old 40 became 48 |
| Type | 12 `--text-xs`, 13 `--text-sm`, 15 `--text-md`, 17 `--text-lg` (body), 20 `--text-h3`, 28 `--text-h2`, 40 `--text-h1`, 56 `--text-display`, 72 `--text-display-xl`, in rem so they follow the person's text size. On phones each heading steps down one size; 56 and 72 are for the first screen only (the home heading uses 56, 40 on tablets, 28 on phones). Line height 1.5 for text, 1.1 for headings |
| Colour roles | `--page`, `--card`, `--ink`, `--muted` (quiet text), `--accent`, `--accent-soft`, `--good`, `--owed`, `--num` (figures), `--label-ink`, `--header-bg`, `--header-ink`, `--header-hover`, `--layer-1` to `--layer-5`; each look and the colour wheel set them (`web/lib/ui/looks.ts`, `colourwheel.ts`) |
| Figures | `components/Figure.tsx`: the amount in JetBrains Mono in the ink colour (red only for money owed), one source line beneath ("From your profile, entered by you" or "From <account>, linked, updated <date>"), one money format (`web/lib/ui/money.ts`). Headline figures and stat tiles only, not every table cell. Commas rather than a middle dot in the source line, since dots between words are slop sign 2 |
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

