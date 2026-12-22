# Twenty quick signs of AI slop (Anna addition, Dec 19, 2026)

**Dec 22, 2026 (Dimitri, on the same list in a new reel):** "I want to make sure none of these are anywhere in the platform, they need to be purged, and I've seen some in our design bases and in the MVP videos, so make sure you get there and completely cleanse it to be AI proof". So: zero signs, not "fewer than three", in the app, the design canvases and mockups, the MVP videos and the website. The table below is the bar for all four.

From a reel Dimitri sent on Dec 19, 2026, "for making sure things aren't looking AI based". The list is the reel's; the wording and the Anna fixes are the team's. As the reel says, none of these is bad alone; the pile-up is what reads as AI-made. Run this list with `signs.md` on every screen before it ships: the builder before building, design prep when reviewing. Any hit goes back (Dec 22, 2026).

| # | Sign | Anna fix |
| --- | --- | --- |
| 1 | An arrow on every button | Arrows only where the button moves you forward (Next, Continue); never on Save or Add |
| 2 | Little dots between words (Fast · Free · Private) | Write a sentence, or drop it |
| 3 | Eyebrow labels over every heading | None: no small uppercase label above a heading. A step count ("Step 2 of 4") is plain muted text, not an eyebrow |
| 4 | Cream backgrounds | None (Dimitri, Dec 22, 2026): no cream or off-white beige page background in any look, mockup or video; the design team picks a replacement from the chosen looks |
| 5 | One italic word in the headline | No italics for emphasis; weight or colour instead |
| 6 | Sparkle icons | None, Anna has no AI feature to decorate |
| 7 | Everything inside a card | Cards only for things you can act on as a unit (a stack, a result); plain sections otherwise |
| 8 | The word "quiet" (quiet luxury, quiet confidence) | Say what it does |
| 9 | Numbered sections (01, 02, 03) | None as decoration, video captions included; real steps say "Step 2 of 4" in plain text |
| 10 | Pulsing green "live" dots | Only on something that is truly live; loading skeletons are fine |
| 11 | Blurry glows behind the hero | None, including radial glows behind logos or hubs in videos; depth from surfaces in the chosen look (glass blur on a surface is fine) |
| 12 | Instrument Serif and other trend fonts | One font everywhere, Manrope (Dimitri, Dec 21), videos included: no Instrument Serif, no monospace labels |
| 13 | Coloured left borders on cards or callouts | A plain surface or a heading instead |
| 14 | Three icon cards in a row | Show the product or the result; vary widths when cards are needed |
| 15 | Pills above the headline | None |
| 16 | The word "real" (real results, real people) | Say the fact with its source |
| 17 | Made-up stats | Every number has an official source and date (CLAUDE.md); never invent social proof |
| 18 | Two-word sentences for effect ("No fees. No catch.") | Whole sentences |
| 19 | Sections fading in on scroll | Static content; motion only on interaction, with reduce-motion respected |
| 20 | Dithering effects | None in the app |

Built into the code (Dec 19, 2026): `web/tests/no-slop.test.ts` fails CI on the signs a test can catch in copy and styles (1, 2, 6, 8, 12, 13, 16, 17, 19). The rest are checked by the builder and design prep on every screen.

Dec 22, 2026 purge (Dimitri: none of these anywhere in the platform): the app was audited against all 20 and `signs.md`. Fixed: uppercase tracked labels (`.eyebrow`, the opening phone's screen title) are now sentence case with no tracking; the home page's row of four equal tool cards (signs 7 and 14) is a plain list; the home page keeps one primary and one secondary button; middle dots between words and links are gone from components too (Design step 14); French copy drops "vrai" and "réel". `no-slop.test.ts` now also fails on `text-transform: uppercase`, italic emphasis (sign 5), middle dots or arrows in components, "vrai" or "réel" in French copy, pulse, ping, glow or shimmer keyframes (sign 10) and a card row on the home page. The signs from Dimitri's Dec 22 reel are added here when R&R shares the list.

One exception (Dimitri, Dec 22, 2026, "Keep it"): Stack Liquid keeps its soft coloured light behind the page; it is what makes the look liquid. No other look has a glow (`tests/looks.test.ts`).
