# Design direction from Dimitri, Dec 19, 2026

Dimitri reviewed every page on the Anna theme options canvas (https://claude.ai/artifact/D2ECoArzKLM7nFuiaWJnmb) and sent this direction. The canvas now shows each part. These are his decisions for the look; the build team turns them into code in batches, and anything that adds a library, a service or a cost still needs his yes.

## The look

- **Base:** the Stack Glass pages (layout, cards, type) are the go-to design. Every colourway is built from them.
- **First screen:** Stack Liquid, the layers forming the logo, is the default first screen. People can change it.
- **Light by default:** no dark look is the default. Dark (Stack Night, Stack Ember, a dark colour-wheel pick) is a switch people turn on.
- **Stack Bold** stays as the second, more distinctive style.
- **Glass Ember** is a colourway he likes: drawn as Stack Ember (first screen, every page, swipe home).
- **Out of the running:** Glass x Bold (and its Night and Ice), Bold Night, the Matchday spin-offs. Plain Matchday and Arcade only return as Fun themes.
- **Fun themes:** Montreal Transit, Matchday, Arcade and Downtown Skyscraper, as an optional playful skin.

## Colour wheel instead of presets

People pick one colour on a wheel and Anna generates the whole look from it: background, five layer colours, cards, buttons. Every text colour is checked against WCAG AA (4.5:1) and darkened or lightened until it passes, in light and in dark. Sample palettes and their contrast results: `colourwheel-samples.json`. The generator rule (HSL, layers at hue -40 to +40 degrees, accent darkened until white text passes) is on the canvas board "Pick a colour, get a whole look".

## Home: swipe through your stacks

- Each stack (layer) is one tool or section: Profile, Take-home, Budget, Cards, Accounts, Anna found, and any added later.
- Home shows one card per stack: the tool's headline number plus one short line marked **To do**, **Coming up** or **Analysis**.
- Swiping (finger on phone, drag or trackpad on computer) moves between cards; the matching layer lights up in the stack. Arrow buttons and arrow keys do the same; the card row moves inside its own box, never the page.
- The point to get across: the more of your financial life you stack, the more you see and the better the results.

## Your stacks: add, remove, suggested

- Extremely simple to add and remove stacks with a switch, and to reorder by dragging. Presets: Just budgeting, Everything, My own mix.
- New people start with 3 stacks (Profile, Take-home, Budget). Profile can't be turned off; the others can.
- Anna suggests a stack only from what the person already has in Anna, names the data it came from, shows it once, and Not now hides it for 30 days. Nothing is added without a tap.
- Turning a stack off hides it; the data stays until the person deletes it.

## Credit card optimizer: real card pictures

He wants the actual card pictures laid out, each with its source. A source line alone does not make this compliant: issuers own their card art and trademarks. Before launch the team gets permission from each issuer (often through an affiliate or partner program) or uses the issuer's published media kit under its terms. Until then the design uses picture slots in the card's shape with the source named under each.

## Layout rules (all devices)

1. Never a horizontal scroll: not on the computer website, not on the phone website, not in the app. Wide content (tables, card rows) scrolls or wraps inside its own box.
2. The phone website and the app fit the device's width on first load (any iPhone or Android size); the app fills the full width.
3. Vertical scroll is fine, and every page is as long as its own content: no padding pages out to match the longest page, so the footer, disclaimers and small menus come right after the content.
4. Swiping left and right through the stacks works on the app and, with mouse or trackpad, on the website, with buttons and keys as well.

Checks for the tester: at widths 320, 375, 390, 430, 768, 1024, 1440 and 1920, `document.documentElement.scrollWidth` must equal the viewport width on every page; Playwright already runs in CI (`browser` job), so add this as a test there.

## Interactions without AI slop

From his saved reels and the unslop checklist (`.claude/skills/unslop/references/dashboards.md`). Everything borrows the stack idea:

- **Press:** the button settles 4 px onto its own shadow and springs back (120 ms). No ripple or glow.
- **Loading:** the layers Anna needs drop in one by one, with a plain line of what it's doing; nothing shows for waits under 300 ms. Skeletons follow the real page layout.
- **Progress:** five short layers that fill in order, with the step named.
- **Cancel:** the layer slides off with an Undo toast for 6 seconds, instead of an Are you sure? box.
- **Scroll:** the title folds into the header, which shows the current layer. No parallax.
- **Swipe:** the card follows the finger 1:1 and settles with a short spring; a little resistance at the ends.
- Motion 120 to 250 ms, ease-out; Reduce motion turns it into fades. No shimmer, glow pulses, confetti, sparkles or typing effects.
