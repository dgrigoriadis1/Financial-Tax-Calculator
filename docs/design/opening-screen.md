# Opening screen (first thing people see)

From Dimitri, Dec 22, 2026, on a reel saying the first screen should show a little demo of what the app does: "I think it should be a phone screen faded behind the logo where it goes in a pretend loop or some of the most important and cool financial decisions so that people can see right away the utility of the app. And then behind the phone, I would like kind of like some live action B-roll of just people living their lives, somebody at the grocery store making an expense, somebody shopping with their friends, somebody going to the bank to speak to a financial advisor, just so I can also make a bit of realism and make it look enticing and that it's being used in the normal world".

Built Dec 22 from design hand-off step 10, which replaces the composition below where they differ: logo above the phone, the phone screen never washed, and on a computer a turning five-layer stack instead of a phone (`components/opening/`, `lib/opening/`). Clips go in `web/lib/opening/footage.ts` with their licence links. Since Dec 22 (3.58) the Video thread's two Pexels loops are in (`web/public/opening/`, credits in `docs/CREDITS.md` and the footer).

Mockup: the "Opening screen" artboard on https://claude.ai/artifact/TJFVgJhVQQx5UMJ4aW7vCL (added Dec 22).

## Three layers, back to front

1. **Live-action B-roll:** short muted clips of everyday money moments: paying at a grocery checkout, shopping with friends, sitting with an advisor at a bank. A dark wash over it keeps the text above 4.5:1 contrast.
2. **A faded phone running a sample loop:** real Anna screens cycling through a few decisions (tax and benefits found, what's left in the budget, the best card for a purchase, a goal on pace). Labelled "Sample". Every figure comes from Anna's own calculators for a made-up person, never invented (slop sign 17).
3. **On top:** the logo, the slogan and one Start button, with "I already use Anna" as a quiet link (onboarding rule 2: the first screen says what the app does).

## Rules

- **Free footage only** (Dimitri's stay-free rule): Anna's own footage, or clips under a free licence whose licence page is checked and saved with each clip (no brand logos, no recognisable faces without a model release, no trademarked stores). No paid stock or generated video without his yes.
- **Fast:** the first screen shows at once with a still picture; the clip loads after, small (aim under 2 MB for the phone, a few seconds looped), muted, `playsinline`, never blocks the Start button.
- **Reduce motion, data saver or a slow connection:** one still picture, the phone shows one static decision, nothing moves.
- **No sound** and no autoplay with sound, ever.
- **The loop only moves when nothing else needs attention:** no motion on scroll; a tap anywhere stops it (ten UX laws, `docs/design/transitions.md`).
- **Works at every phone width** with no sideways scroll; on a computer, the phone sits beside the words instead of behind them.
- **Accessible:** the video and the loop are decoration (`aria-hidden`); the words and the Start button carry the meaning.

## Website hero: lessons from Dimitri's Dec 22 reel

From Dimitri's Reels & Repos post (Dec 22, 2026, reel by @uiuxwithali, "Steal these hero sections"): "This is a GREAT look at what the hero section can look like on a website and you see that mobility and the interaction it's just enough to look and feel real, without scaring off the average consumer".

The reel shows two heroes, each starting as a plain block layout (header, image and text boxes) and ending finished: a beauty brand with one woman using the product on her sofa in warm light, a short headline low on the left and a slim top bar (menu, logo, "Shop now"), and a shoe brand with one huge word behind the shoe, the shoe overlapping it, a glass pill menu and a small glass card with one line and one button.

| # | What the reel shows | Anna today | Rule |
| --- | --- | --- | --- |
| 1 | Block layout first, then the visuals | Partly: mockup artboards exist | Design blocks out each hero (phone, tablet, computer) as plain boxes on the mockup canvas and checks it against the onboarding rules before adding footage or colour. |
| 2 | One real person in a real moment, warm light | Have: the B-roll layer | Keep it. Pick clips with warm, natural light. No brand logos or luxury props in shot (the reel's photo shows designer-brand books), per the footage rule above. |
| 3 | The product overlapping one huge word | Add | On computers, one large word sits behind the five-layer stack and the stack overlaps it, so the hero reads as depth without heavy 3D. Design picks the word. Same font as everything else (Manrope), no script or serif accent. |
| 4 | A small glass card: one line, one button | Partly: slogan and Start sit low on the left | Design tries holding the one line on what the free check finds, with Start, in a small glass card. Still only one Start button. |
| 5 | A slim top bar: logo, a few links, one action | Check on the website | The hero's top bar holds the logo, at most four links and Sign in, in the same glass pill style as the phone tab bar. |
| 6 | Motion that is "just enough" (Dimitri) | Mostly have | Motion budget: the footage moves slowly, the phone hovers a few pixels, and the stack turns only when someone drags or scrolls over it. Only one thing moves on its own at a time, nothing spins by itself, and Reduce motion shows a still picture. |

Skipped: the script headline font (one-font rule, Dec 21) and brand props in photos (footage rule).

### How Build applied rows 5 and 6 (Dec 22, 3.58)

- **Top bar (row 5):** wherever the computer hero shows (`MEDIA.hero`), the one site header turns into the tab bar's glass pill on the first screen: the logo, four links (Dashboard, Money check, Budget, Credit cards) and Sign in (or Sign out). The search button (with its ⌘K / Ctrl K shortcut) and the language switch stay too; they are buttons, not links, and hiding them would break the shortcut and French on Home. Every other page keeps the full menu.
- **Motion budget (row 6), the simplest rule:** `web/lib/opening/motion.ts` picks the one thing allowed to move on its own and the section carries it as `data-motion`; CSS lets only that one run. In order: Reduce motion, data saver or a slow connection, nothing; first the intro (the logo folding in; on a computer the name stepping aside); a tap anywhere stops everything; then the footage loop, with the phone screen changing only on its cuts (one loop, one beat); the phone's few-px hover runs only where the footage can't play (autoplay blocked, as in an iPhone's Low Power Mode, a browser that can't play it, or not started within 4 s), and its screen then stays on Payday. This replaces hand-off step 10's "the phone hovers while the footage plays" and "the stack turns slowly on its own": the stack turns only on drag, scroll or arrow keys, and nothing spins by itself.
