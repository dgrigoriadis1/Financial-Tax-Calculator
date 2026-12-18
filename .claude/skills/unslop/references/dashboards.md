# Unslopping a dashboard (Anna addition, Dec 18, 2026)

Written by Anna's design prep agent, not part of the original Unslop skill. Dimitri sent an Instagram reel on Dec 18, 2026 as "an example of unslopping AI dashboards, which is very important to have a skill for our agents in design". The reel (by niki.aroca, captioned "Did I unslop it, or slop it even more?") takes a generated finance dashboard and redesigns it step by step. Only still frames and on-screen captions could be read, not the audio, so the steps below are what the frames show.

Use this file with `signs.md` whenever you build, change or review a dashboard-style screen at Anna: the home dashboard, budget, accounts, the money check result, and any page made of cards and numbers.

## What the reel showed

The "before" was the usual generated finance dashboard: a dark purple theme, a gradient "Welcome back, Emma! 👋" banner with sparkles and an "AI-powered" tag, four identical stat cards each with an icon chip and a "+2.46% vs last month" pill, a purple line chart that repeats the same balance as the first card, a glossy fake credit card, pastel status pills on every transaction, a rainbow donut, an "Unlock Premium" promo in the sidebar, a floating "Ask AI" button and a "New" badge.

The fixes, in the order the captions gave them:
1. **Lose the purple and lose the welcome.** The banner goes; the page title is just the page ("Your finances"). The colour drops to neutrals plus one accent.
2. **Group the cards.** Related numbers sit together in one panel (balance with its chart, cards with their limit) instead of a row of look-alike tiles.
3. **Bring the entire balance down into one place.** The balance appears once, next to the chart that explains it, not in a tile and again in the chart header.

The "after" also replaced the long sidebar with a short row of tabs, turned Deposit, Withdraw and Transfer into quiet pills with one dark primary button, made transactions plain rows, and turned the donut into a short list of categories with amounts.

The comments are the second lesson. "You forgot dark mode" and "Different kind of slop" both landed: the clean version lost the dark option people expected, and a clean screen that looks like every other clean screen is still a template. Unslop's rule holds: end with a screen only this product could have.

## Checklist for an Anna dashboard

Go through each line and write in the pull request which passed and which were changed.

**Remove**
- [ ] No greeting banner ("Welcome back, …", emoji, sparkles). The title names the page or the period.
- [ ] No "AI", "Smart", "New ✨" or "Pro" labels on ordinary features, and no floating "Ask AI" button competing with the page's main action.
- [ ] No upsell or promo card inside a working screen.
- [ ] No fake card art, logos or brand marks for banks or card networks. Name the card in text.
- [ ] No gradient, glow or purple-by-default. Colour comes from the tokens of the current look.

**Numbers**
- [ ] Each figure appears once per screen. If the chart explains the balance, the balance lives with the chart.
- [ ] A change pill ("+2.46% vs last month") only where the change matters to a decision, never on every tile by default.
- [ ] Every money figure has its source and date (CLAUDE.md). Sample figures in a design are labelled as samples and add up.
- [ ] Numbers use tabular figures and line up; cents only where they matter.
- [ ] A chart never relies on colour alone: label the series or the values.

**Structure**
- [ ] Related numbers grouped into one panel; no row of identical tiles just to fill the width.
- [ ] One primary action per screen, other actions quiet.
- [ ] Navigation as short as the product: tabs or a short list, not a long sidebar of every feature.
- [ ] Transactions as plain rows; status shown only when it is unusual (pending, failed), not a pill on every row.
- [ ] A breakdown is a short ranked list with amounts unless the shape is the point; a donut needs a reason.

**Keep**
- [ ] Dark and light both work (Anna's Display settings and the device setting), with text contrast of at least 4.5:1 in each look, glass included.
- [ ] One bright moment that only Anna has, such as the money check result or the stack of layers, with quiet chrome around it.
- [ ] Empty, loading and error states drawn, not left blank.
- [ ] French text fits wherever English does.

## Where the look is decided

Dimitri picks the look. This checklist removes generated tells and tidies structure inside whatever look is current. Changing palette, fonts or layout direction still waits for his pick (see `.claude/agents/design-prep.md`).
