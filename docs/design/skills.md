# Design skills at Anna

Dimitri sent two reels on Dec 14, 2026 with design skills for Claude. The scout tracked each one to its GitHub source and checked its license and what it needs. The ranking from the second reel (a tier list for "same budgeting app home screen, same prompt") sets the order the design prep agent uses them in.

## In the team now (text copies in `.claude/skills/`)

| Order | Skill | Source | License | Used for at Anna |
|---|---|---|---|---|
| 1 | frontend-design (Anthropic) | [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | Apache 2.0 | Lead skill: direction, type, colour and layout thinking for the look conversation and new screens |
| 2 | Impeccable | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Apache 2.0 | Audit, critique, harden, clarify and polish passes; craft floor before any UI edit |
| 3 | Hallmark | [Nutlope/hallmark](https://github.com/Nutlope/hallmark) | MIT | "The Floor" checklist; its themes are options for the look conversation |
| 4 | Unslop | [heydamir/unslop](https://github.com/heydamir/unslop) | CC BY 4.0 (credit kept) | signs.md audit of AI-looking UI; polish pass order; `references/dashboards.md` (Anna addition, Dec 18) for every dashboard-style screen |
| 5 | Taste (tasteskill) | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | MIT | Public pages only (home, FAQ): copy voice, sections, finish |
| 6 | UI UX Pro Max | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | MIT | Already in design-prep.md since Dec 14 as the usability check order (adapted, not copied) |

Each copy has an `ANNA-NOTES.md` saying what was left out. In short: only text was copied. No scripts, hooks, launchers, linters or image generators were brought in, and none run. Running any of them needs Dimitri's yes.

When skills disagree: Anna's CLAUDE.md first, then frontend-design, then the order above.

## Candidates that wait on Dimitri

| Plugin | Source | License | Why it waits |
|---|---|---|---|
| Astryx (Meta) | [meta/astryx](https://github.com/meta/astryx) | MIT | A whole design system and component library (React + StyleX, in beta). Adopting it changes Anna's UI stack, which is a look decision, and its CLI is an install. |
| Hairline | [lucasmarkes/hairline](https://github.com/lucasmarkes/hairline) | MIT | Animated line figures that follow the pointer. Adding it is an npm dependency and a look choice. Good fit for one "bright moment" (for example the money check result) if Dimitri likes the style. |
| 21st (Magic MCP) | [21st-dev/magic-mcp](https://github.com/21st-dev/magic-mcp) | ISC | Searches 10,000+ React components, but it needs a 21st.dev account sign-in or API key, and some components and the generator are paid. A new account needs Dimitri's yes. |

## First audit against these checklists (Dec 15, 2026)

Done by reading `web/app/globals.css` and the components, inside the current look:

- Passes: every colour and font goes through tokens; no hard-coded colours in components; no `transition: all` or layout animations; every control has a visible focus style; no emoji used as icons; no gradients; no invented numbers.
- For the look conversation: the `.eyebrow` label (small capitals with wide letter spacing) is flagged by Hallmark (Floor 9) and Unslop as a generated-UI tell. Changing it is a look decision, so it is listed for Dimitri rather than changed.
- Done Dec 15: `overflow-x: clip` on `html` and `body` (Hallmark Floor 4), so a wide table can never make the whole page scroll sideways on a phone.

## Home screen layouts from Dimitri's design session (Dec 15, 2026)

Dimitri ran a separate design session asking for "the least like an AI generated budget dashboard". It put three home-screen layouts on a canvas: https://claude.ai/artifact/Qpfz4C5T7YZcu5HifThDVq

- **A. The note:** the month as a few plain sentences ("After rent and bills, you have $640 left"), each number tappable to show the math and the official source.
- **B. The slip:** a tax-slip or statement look, with ruled boxes and a "What Anna found" list that adds up to a total.
- **C. The timeline:** a line from today to tax day with what's coming.

These are layouts, not colours, so any of them can be drawn in the Glass direction he leans toward. All three already pass the skills' main tests (one idea per screen, no invented numbers, quiet chrome with one bright moment), which is why design prep brings them to the look conversation next to the Glass themes. Whatever he picks, every number keeps its source link, as CLAUDE.md requires.

Dimitri on Dec 15, 2026: "The glass related ones are very nice as well especially Liquid Glass". Design prep puts Liquid Glass first among the Glass options, with the three layouts above drawn in it.

## Dashboard unslop checklist (Dec 18, 2026)

Dimitri sent a reel on unslopping an AI-generated finance dashboard and asked for it as a skill for the design agents. It is now `.claude/skills/unslop/references/dashboards.md`, run by the builder before building and by design prep when reviewing any dashboard-style screen (CLAUDE.md, "When each skill is used").

## Design hand-off for the build team

`docs/design/build-handoff-2026-12.md` collects what came out of Dimitri's saved reels (Dec 17) and the one-base-look-with-variants picker (Dec 18), with the colour sets in `docs/design/look-tokens.json`. These are options for the look conversation, not decisions.

## Inspiration galleries (from Dimitri's Dec 19, 2026 reel)

Dimitri sent a reel listing design galleries for the design team. Design prep browses these for ideas when preparing options for his look conversation. They are for looking, not copying: no code, images or fonts are taken from them, and each idea is rebuilt in Anna's own tokens and run through the unslop checklist.

| Site | Best for at Anna |
| --- | --- |
| minimal.gallery, siteinspire.com, httpster.net | Clean layouts and spacing for app pages |
| hoverstat.es | Hover and interaction ideas ("How Anna moves") |
| fontsinuse.com | Type pairings; any font still needs a licence check and Dimitri's yes |
| darkmodedesign.com | The dark variants (Stack Liquid, Night, Ember); dark is not the default |
| land-book.com, lapa.ninja, landing.love, onepagelove.com, bestwebsite.gallery | A future marketing page (growth), not the app |
| designmadeingermany.de | Restrained, structured layouts |


## Meng To skills (Dec 21, 2026)

Eight text-only skills from Meng To (DesignCode), MIT: motion, shadows, progressive blur, border edges, dark glass, landing page, product proof and score-to-target. They polish inside the chosen look and never choose it. Which to use when: `docs/SKILLS.md`.
