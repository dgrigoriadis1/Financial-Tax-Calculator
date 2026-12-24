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
| Type | 12 `--text-xs`, 13 `--text-sm`, 15 `--text-md`, 17 `--text-lg` (body), 20 `--text-h3`, 28 `--text-h2`, 40 `--text-h1`, 56 `--text-display`, 72 `--text-display-xl`, in rem so they follow the person's text size. On phones each heading steps down one size; 56 and 72 are for the first screen only (the home heading uses 56, 40 on tablets, 28 on phones). Line height 1.5 for text, 1.1 for headings. One font (Dec 22, 2026, step 4, Dimitri: "SAME FONT" for words and numbers): Manrope for headings, text, buttons, labels, what people type (form controls take `font: inherit`) and every figure, which adds `font-variant-numeric: tabular-nums` so digits line up; `--font-head` and `--font-num` point at `--font-sans` |
| Colour roles | `--page`, `--card`, `--ink`, `--muted` (quiet text), `--accent`, `--accent-soft`, `--good`, `--owed`, `--num` (figures), `--label-ink`, `--header-bg`, `--header-ink`, `--header-hover`, `--layer-1` to `--layer-5`; each look and the colour wheel set them (`web/lib/ui/looks.ts`, `colourwheel.ts`) |
| Figures | `components/Figure.tsx`: the amount in Manrope with tabular digits, in the ink colour (red only for money owed), one source line beneath ("From your profile, entered by you" or "From <account>, linked, updated <date>"), one money format (`web/lib/ui/money.ts`). Headline figures and stat tiles only, not every table cell. Commas rather than a middle dot in the source line, since dots between words are slop sign 2 |
| Radius | 8 small controls, 14 cards (today's `--radius`), 22 sheets; nested corners get smaller inside |
| Tap targets | at least 44 by 44 px |
| Tab bar (phones) | Floating pill (design hand-off step 6, Dec 22, 2026; Dimitri: "It's not connected to the bottom of the screen. This is obviously only for phones"): at 820 px and under, fixed 24 px above the bottom plus the safe area, 20 px from each side, 64 px tall, radius 999, padding 6 by 8; white glass on every look (`--pill-bg` 88% white, 24 px blur, 160% saturate, `--pill-edge` border, `--pill-shadow`). Five 24 px icon tabs (Home, Budget, Money check, Tools, Profile), each a 52 by 52 tap area with an English and French name; the current one in a 52 px ink circle (`--pill-ink` #141414) with a white icon and `aria-current="page"`, others `--pill-icon` #5A5A62. The circle slides 220 ms ease-out (`--dur-pill`), jumps under Reduce motion. Pages keep 112 px plus the safe area below their last line (`--pill-clearance`). Tools opens a list of tools above the pill. Computers keep the top menu. `components/TabPill.tsx` |
| Motion | 120 ms press, 200 ms move, 250 ms sheet, ease-out; Reduce motion turns them into fades. Which small transitions to use: `docs/design/transitions.md` |
| Elevation | at most three surface levels per look |
| Colour | from the chosen look's tokens (`docs/design/look-tokens.json`); text roles from one neutral ramp |

## 2. Fast in the hand

- Every tap answers inside 100 ms: a press state at once, the result or a skeleton within 400 ms (Doherty, `ux-laws.md`).
- Save in the background and show the change right away (optimistic), with Undo; a failure rolls back with a plain message (`docs/RESILIENCE.md`).
- Compute what the browser can (tax, cards, budget) without a round trip; prefetch the next page on hover or when it comes into view.
- No layout jumps: images and charts keep their space while loading.
- Short waits under 300 ms show nothing; longer ones show a skeleton shaped like the real page. The full speed checklist is `docs/design/speed.md`. Small details (shortcut hints, hit areas, back gesture, sheets): `docs/design/ui-details.md`. Which outside design styles fit Anna: `docs/design/style-families.md`.

## 3. Familiar layout

Keep the patterns people already know (Jakob's law): bottom tab bar on phones, back in the top left, sheets slide up, swipe between stacks with arrows too, settings where settings usually are. Anna stands out through its stacks, colours and motion, not by moving the basics.

## How it's checked

The builder builds to it, design prep reviews against it, and the tester checks tap targets, feedback times and layout shift in the browser tests. The token scales are in the token block at the top of `web/app/globals.css` (Dec 21, backlog item 24), and `web/tests/design-tokens.test.ts` fails on a raw size, colour, font, type size, radius or duration anywhere else in the CSS or in an inline style.

## 18 checks so Anna doesn't look AI-made (from Dimitri's Dec 21, 2026 reel)

Dimitri: "Design hacks that should be used let me know which ones we have and which ones we should add". Status as checked in the code on Dec 21, 2026, and built on Dec 22, 2026 (backlog item 25): every row is now Have. `web/tests/craft-checks.test.ts` holds the ones a unit test can check; `web/e2e/craft.spec.ts` checks the rest in a real browser.

| # | Check | Status Dec 22 | Rule at Anna, and where it lives |
| --- | --- | --- | --- |
| 1 | Left-align text | Have (one centred rule in the CSS) | Body text and lists left-aligned; centre only short empty states |
| 2 | One icon set | Have | `components/Icon.tsx`: one line set on a 24 by 24 grid, 1.75 stroke, round ends, in the text colour (arrows, grip, plus, close, menu, check, copy, eye, eye closed, chevron, pin, search). No text arrows, dingbats or emoji stand in for an icon; the test fails on any, and on an `<svg>` outside the icon set, the logo and the net worth chart |
| 3 | Real names and pictures | Have (names); pictures wait on issuers | Real card and bank names. Card pictures still wait on each issuer's permission; until then the card-shaped slot keeps the card's shape and name (`card-slot` on `/tools/credit-cards`) |
| 4 | Colour comes last | Have | Screens are built from the token roles in greys and the look adds its colours: no colour is set outside the token block or a look (`tests/design-tokens.test.ts`, `lib/ui/looks.ts`) |
| 5 | One-line titles | Have | A stack's title is 22 characters at most in both languages and stays on one line (`.stack > h3`, ellipsis only if a phone is narrower still); page titles balance their lines (`h1 { text-wrap: balance }`). Two long stack names were shortened: Contribution guard, Student loan (Plafonds de cotisation, Prêt étudiant) |
| 6 | Short labels | Have | Buttons and button links: one to three words, not counting small words like "the" or "de", in English and French; the test reads every button whose label is one dictionary string. "Start your free check" and "See the full check" were shortened |
| 7 | Equal spacing | Have (tokens, Dec 21) | Spacing only from the token scale |
| 8 | Fewer lines | Have | Rows inside a card, the "Was this useful?" block and row dividers use space, not lines; tables and the footer keep their hairlines |
| 9 | Names wrap | Have | Cards, their titles, list names, tile labels and shared-budget names break inside their box (`overflow-wrap`, `min-width: 0`); the browser tests check there's no sideways scroll at 320 px |
| 10 | No gradients | Have (none in the CSS) | Keep it that way unless the chosen look calls for one |
| 11 | One card style | Have | `components/Card.tsx`, sizes `md` (a section or stack) and `sm` (a stat tile), one `.card` rule in `globals.css`; the old `.stat` class is gone and the test fails if a page builds a card from its own class |
| 12 | Same crop | Have | Every picture in a set sits in the card-shaped slot (ratio 1.586) and is cropped the same way (`object-fit: cover`); the test fails on a picture outside a slot |
| 13 | Status bar | Have | The phone's status bar and the browser bar take the look's top bar colour (`theme-color`, set by `lib/ui/prepaint.ts` before paint and after every change of look) |
| 14 | Keyboard-safe | Have | The page shrinks above a phone keyboard (`interactiveWidget: "resizes-content"` in `app/layout.tsx`) and a field scrolls into view clear of the keyboard and the top bar (`scroll-margin-block` on fields); number keypads stay as set |
| 15 | Group settings | Have | `/settings`: your details, display, account, connections and your data, one card each; the top bar's Settings link replaces "Your details" and "My account" |
| 16 | Human dates | Have | `lib/ui/dates.ts` (`humanDate`): "Today", "Tomorrow", "Yesterday" at the start of a coming-up line, "Dec 21" within the year, "Dec 21, 2027" outside it, in both languages. Saved tax estimates are named "Ontario, Dec 22, 2026", and older names like "Ontario 2026-12-21" show as human dates on `/account`. Every day date goes through it, and the browser test fails on a raw 2026-12-21 on any page |
| 17 | Pressed states | Have (press styles exist) | Every control has a pressed state (120 ms) |
| 18 | Real app icon | Have (the stacked-layers mark, not a letter) | Keep the mark; final icon comes with the logo redesign |

Motion libraries and scroll-linked motion: `docs/design/motion-libraries.md` (Dec 24, 2026).
