# Opening screen (first thing people see)

From Dimitri, Dec 22, 2026, on a reel saying the first screen should show a little demo of what the app does: "I think it should be a phone screen faded behind the logo where it goes in a pretend loop or some of the most important and cool financial decisions so that people can see right away the utility of the app. And then behind the phone, I would like kind of like some live action B-roll of just people living their lives, somebody at the grocery store making an expense, somebody shopping with their friends, somebody going to the bank to speak to a financial advisor, just so I can also make a bit of realism and make it look enticing and that it's being used in the normal world".

Built Dec 22 from design hand-off step 10, which replaces the composition below where they differ: logo above the phone, the phone screen never washed, and on a computer a turning five-layer stack instead of a phone (`components/opening/`, `lib/opening/`). Clips go in `web/lib/opening/footage.ts` with their licence links.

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
