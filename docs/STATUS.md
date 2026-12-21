# Anna build status

Read this first, update it last. Newest entry on top.

## Who is on what

Updated by the lead at the start and end of every cycle. Roles are described in docs/TEAM.md.

| Role | Current item | State |
| --- | --- | --- |
| Lead | Team roster, skills review, choosing the next item | Done Dec 14 |
| Builder | Card optimizer and feedback form merged; next, each card's value as pre-tax income, then the card gap | Next |
| Tester | Medical thresholds fixed for 7 provinces; retests main after every merge; Québec medical credit rate confirmed at 20% (Dec 17, Revenu Québec's 2025 return, line 389); Québec tuition credit rate corrected to 8% (not yet used in any calculation); next, check the other provinces' tuition rates before any tuition credit is built, since several provinces have ended theirs | Working |
| Back end and security | Feedback table: insert-only, nobody can read it back through the app; advisors clean | Done Dec 14 |
| Fixer | 2025 CPP, QPP, EI and QPIP merged | Done Dec 14 |
| Data steward | 32 cards loaded (Dec 18: Brim, National Bank ECHO and Platinum, Desjardins Bonus Visa, Odyssey Gold and Odyssey Visa Infinite Privilege) (Dec 18: Rogers, four RBC, two TD Aeroplan, two Scotia Scene+, CIBC Aventura, MBNA, National Bank, Desjardins Odyssey, two BMO); next, the rest of docs/CARD-UNIVERSE.md | In progress |

## Daily log format

Each cycle's log entry (newest on top, under "Log") has these parts, so the 7 PM update can be built from it:

- **Done, by role:** what each role finished.
- **On deck, by role:** each role's next item.
- **Next 24 hours:** the goals.
- **Resources used:** services and tools (GitHub, CI minutes, Vercel builds, Supabase, web sources) and any cost.
- **Needs from Dimitri:** the exact step and any cost.

Keep docs/PREVIEW.md current whenever a page or feature changes.

## Backlog (top is next)

1. **Money check: "Anna found $X a year"** (Dec 17: a benefits card links to the benefits check and stays out of the total) (Dimitri, Dec 14: "Lead with the check"). In main (Dec 14). One free result, no sign-in, that adds up what Anna finds across tax and cards: the card gap and the RRSP refund first, other parts as they're built. Each part opens to its math and its official source with date. The home page leads with it. Keep the look functional and token-based; Dimitri decides the final design later.
2. **Fix tax engine accuracy issues** found while porting (see Defects). One PR per issue, each with its official source. Basic personal amount, 2025 provincial figures, union dues, federal credits and 2025 CPP/QPP/EI: merged. CPP2 deduction, donation rates, refundable credits and self-employed CPP: merged. Provincial medical thresholds: done for every province (Dec 14 and 15). Still open: Québec's medical credit rate (20% in the code; Revenu Québec's line pages don't state it).
3. **Credit card data** (universe and gaps in `docs/CARD-UNIVERSE.md`, point values in `docs/POINT-VALUES.md`): 26 verified cards (Dec 18 later: TD Aeroplan VI and Platinum, Scotia Passport VI+ and Gold Amex, CIBC Aventura VI, MBNA Rewards WE, National Bank WE, Desjardins Odyssey WE, BMO eclipse VI, BMO Blue Rewards WE; Dec 18: Rogers Red World Elite, RBC Cash Back Preferred World Elite, RBC Avion Visa Infinite, RBC ION+ Visa; Amex Cobalt, Tangerine Money-Back, Tangerine Money-Back World Mastercard (Dec 17), Simplii Cash Back Visa and Desjardins Cash Back Visa (Dec 18), Scotia Momentum Visa Infinite, CIBC Dividend Visa Infinite, TD Cash Back Visa Infinite, RBC Cash Back Mastercard, BMO CashBack Mastercard, plus Amex SimplyCash Preferred and Desjardins Cash Back World Elite Mastercard, in review), with shared yearly caps. The data steward loads the rest (more Amex, other Desjardins cards, then the original list), each checked on the issuer's page.
4. **Shared profile** (MVP core, see docs/MVP.md). In main (Dec 14): kept in the browser and, for signed-in users, in their own account row; read and updated by the money check, tax calculator, card optimizer, budget and savings room, with a "Your details" page. Signed-in profiles are private to you (RLS).
5. **Card gap**: in the money check and on the card optimizer page (Dec 14). It shows the yearly dollars between the user's own card and the best-ranked one, after fees and as pre-tax income, with a visible "no affiliate links, nobody pays for placement" line. (Strategy review, Dec 14.)
6. **RRSP, TFSA and FHSA room and deadlines** (MVP tool 4). First version in main (Dec 14, `/tools/savings-room`), reading the budget's monthly leftover. Original plan: room left from the notice of assessment, deadlines, and "Putting $X in your RRSP before the deadline gets about $Y back" from the tax engine's marginal rate, and "your TFSA room grows on Jan 1". The RRSP deadline and 2027 limits are looked up live on CRA. (Strategy review.)
7. **Living budget: a budget that builds itself** (Dimitri, Dec 14: budgets fail because people stop updating them; Anna should make changes effortless and keep it current). First version in main (Dec 14, `/budget`): take-home pay per payday from the tax engine with 2025 CPP/QPP, CPP2/QPP2, EI and QPIP; regular costs; everyday spending shared with the card optimizer; a change (raise, new rent) carries into every later month with a "what changed" list; 12-month table. Free.
8. **Coming up**: in the same version: add a gift, birthday, trip or outing (once or every year) and see what to set aside each payday until it's due, plus the next 60 days. Free. The savings room already reads the monthly leftover.
8a. **Paycheque split plan** (Dimitri said yes, Dec 14). In main (Dec 14, on `/budget`). Anna turns the budget into one instruction per payday, like "each pay: $X to bills, $Y to Coming up, $Z to your TFSA", which you set up yourself as automatic transfers at your bank. Anna gives the numbers only and moves no money. Builds on the living budget and savings room. Free.
8b. **Benefits and credits check** (Dimitri said "Add both", Dec 14). First version in main (Dec 14, `/tools/benefits`), for one adult with no children. Ontario energy and property tax credit and Ontario sales tax credit added Dec 14 (CRA 2026 sheets). Household (partner, partner's income, children by age) added to the profile Dec 14, with the Canada child benefit and family amounts for the groceries benefit and workers benefit. Québec family figures added Dec 14: the work premium for 2026 is worked out for every household (couple, single parent, couple with children, using both partners' work income) and the solidarity credit shows the family's maximum. Ontario sales tax credit for couples and single parents added Dec 14 ($378 per person, reduced above $36,309). Ontario energy and property tax credit for couples and single parents added Dec 15 (CRA 2026 sheets modified 2026-07-30: same steps, reduced above $36,309; a single parent who shares care of all children gets a note to check the CRA page). Seniors (64 or older) added Dec 15 with a tick box (CRA 2026 senior sheets: property part $617 plus 10% capped at $581, up to $1,488, reduced above $36,309 single or $43,571 couple); rent and property tax now also show for families. Northern Ontario energy credit added Dec 15 with a tick box (CRA 2026 NOEC sheets: $189 single, reduced 1% above $50,833; $290 couple or single parent, reduced 1% above $65,356). Alberta child and family benefit and B.C. family benefit added Dec 20 (CRA Alberta page modified 2026-05-11; gov.bc.ca updated 2026-06-17): B.C. is worked out in full; Alberta shows the most it pays because neither page gives its reduction rates. Saskatchewan, Nova Scotia, New Brunswick, Newfoundland and Labrador and PEI added Dec 20 from each CRA provincial page: worked out in full where the page gives the rule (NS affordable living, NB HST credit, PEI child and essentials benefits), otherwise the most and where it starts to shrink. From details already in the shared profile, list the government benefits and credits the person may qualify for (GST/HST credit, Canada Workers Benefit, Ontario Trillium, Québec solidarity credit and work premium, Manitoba renters credit), each linked to the official CRA, Revenu Québec or provincial page with its date. Worded as "you may qualify", not advice. Benefits paid outside the tax return (GST/HST credit, Trillium, solidarity) belong here, not in the tax balance. Free.
8c. **Calendar feed for Coming up** (Dimitri said "Add both", Dec 14). One private subscribe link (iCal) per user that puts bills, planned expenses and RRSP, TFSA and FHSA deadlines into their own Google or Apple calendar. The link is secret and the user can turn it off or make a new one. Free. Built Dec 14 on `/budget` (signed in). Calendar apps can only fetch it once the site is public, because the preview sits behind Vercel sign-in.
9. **Reminders**: a weekly "what's coming" email and a heads-up a few days before each bill. Opt-in only. Free. Settings and the email content in main (Dec 14, on `/budget`), with a preview; sending is off because Dimitri said "Not yet" to an email service (Dec 14). Switching it on needs an email service account in his name and his yes.
10. **One-tap check-ins**: "Did Hydro come out at $X?" instead of logging every expense. Free. First version in main (Dec 14, on `/budget`): monthly, quarterly and yearly costs due in the last two weeks; "Yes" closes the question, a different amount becomes a change from that month on.
11. **Statement upload**: sort an uploaded bank statement file into categories in under a minute. The file is processed, not kept, unless the user chooses to save it. Free. First version in main (Dec 14, `/budget/statement`, linked from everyday spending): CSV only, read in the browser and never uploaded; merchants sorted by keyword with a category picker per merchant; the monthly averages can replace everyday spending. OFX and QFX (Quicken) files read too since Dec 18, in the same way: in the browser, never uploaded. French-language exports read since Dec 18: day-first dates (when the file shows a day above 12), full French month names and the "−" minus sign. Next: more bank layouts as people try it. Category corrections remembered since Dec 14: when the person uses the totals, the categories they changed are kept by merchant name (up to 100, in their profile) and applied to their next statement, with a "Forget them" button.
12. **Shared budget** with a partner or roommate, each with their own sign-in. Free. First version Dec 14 (`/budget/shared`): start a shared budget, make a one-time invite link (7 days, only its hash is stored, Anna doesn't send it), the other person signs in and joins (up to 4 people, one shared budget each). Members add shared costs and plans at their full amount and split them equally or by percent; each person's share is added to their own months, payday split, dashboard and savings room, while their own budget stays private. Leaving keeps your own budget; the last person out deletes the shared items. Access rules tested with three test accounts (`supabase/tests/households.sql`). Since #50 the private calendar link and the reminder email preview include your share too. Not yet: two people saving at the same moment means the later save wins.
13. **Uneven-income mode** for the self-employed. Free. First version in main (Dec 14, on `/budget`): business income after expenses; Anna shows the share of each payment to set aside for tax and CPP/QPP (worked out on top of any salary), the steady monthly pay left, which the budget then uses, and the CRA instalment rule when it likely applies. Not yet: Québec QPIP for the self-employed, GST/HST.
14. **Dashboard**: first version in main (Dec 14, `/dashboard`): the money check's total, pay, this month, savings room and a dated "coming up" list, each linking to its tool. Look stays functional until the design conversation.
15. **2027 tax year and take-home pay**: a 2027 switch and a take-home pay view. Use 2027 figures only once CRA and Revenu Québec publish them, each with link and date. (Strategy review.) 2026 tax year added Dec 14 (`web/lib/tax/years.ts`): the tax calculator opens on 2026 with 2025 still selectable, and take-home pay, the money check, the savings room and the self-employed set-aside use 2026. 2027 figures added the same day (CRA T4127 124th edition, CRA indexation page, Revenu Québec 2027 changes): each budget month uses its own tax year, so months from January 2027 get 2027 pay, including the lower CPP rate. The calculator offers 2026 and 2025 only. 2026 credits checked Dec 14 against each government's page: Québec work premium (up to $1,207.33, reduced above $12,808), Manitoba renters credit ($625), and the medical thresholds and donation rates for Ontario, B.C., Saskatchewan and N.L. Manitoba's medical threshold ($1,728) and donation rates confirmed unchanged for 2026 (credits page plus Budget 2026 bulletin). Alberta's medical threshold now applied: $2,884 for 2025 from CRA's AB428, then up 2% a year as Alberta announced ($2,942 for 2026, $3,001 for 2027); before this, Alberta used only 3% of income, which under-counted the credit above about $96,000. New Brunswick's medical threshold added Dec 15: $2,798 for 2025 (CRA form NB428 2025, line 43), indexed like its brackets to $2,854 for 2026 and $2,928 for 2027 (to confirm against the NB428 forms when CRA publishes them). Still open: the Amex SimplyCash Preferred foreign exchange fee (2.5% kept; the issuer's pages give the amount only in an information box Anna can't read).
16. **Rate-hike cost card**: the user enters variable debts by hand; show the yearly cost of the latest prime change, from the Bank of Canada and the banks' published prime. No bank sign-in. (Strategy review.) First version in main (Dec 14, `/tools/rate-change`, and a dashboard card once a balance is entered): Bank of Canada Dec 9, 2026 rise of 0.25 to 2.75%, prime 4.95% from Dec 10. The data steward updates it after each announcement (next Jan 27, 2027).
17. **Measure checks**: count checks run, with consent and no personal data, and a one-tap "Was this useful?" on results, tied to the feedback form. No pricing questions for now (Dimitri, Dec 14: everything free, MVP first). (Strategy review.) First version Dec 14: "Was this useful? Yes / No" under the money check, tax calculator, card optimizer and benefits check (a No links to the feedback form for that page), and an opt-in, off by default, to count checks run (also on `/profile`). Counts go to `check_counts` with only the tool, the answer, the language and the date: no user id, no amounts, insert-only, nobody can read them back through the app. Team reads weekly totals with `supabase/queries/check-counts.sql`; `scripts/check-rls.mjs` enforces insert-only for anonymous count tables.
18. **Feedback digest**: email Dimitri a daily digest of new feedback so he never has to open Supabase.
19. **Full French review** of all copy by a French reader.
20. **Accessibility pass** (keyboard, contrast, screen reader labels). First pass Dec 14: every page scanned in English and French with axe-core (WCAG 2.1 A and AA) on each pull request (`npm run a11y`, in CI); colour tokens checked for contrast in `tests/contrast.test.ts`. Fixed: darker shades for small red and gold text and for form field edges, a visible focus outline everywhere, a "Skip to content" link, and Remove buttons that say what they remove. Not yet: the scan sees each page as first loaded, so results that appear after typing get checked by the browser tests (item 21).
21. **Browser tests** (Playwright) that click through every page in English and French, run in CI. First version Dec 14 (`web/e2e/`, `npm run e2e`, a separate CI job): all 15 pages in both languages load, show a heading, throw no errors and pass axe in Chromium with colour contrast measured; plus flows for the skip link, the money check with "Was this useful?", answers carrying over to the tax calculator, adding and removing a budget cost, the benefits check and the language switch. Runs in GitHub Actions only (this workspace can't download Chromium).

22. **French pages on their own addresses, for search** (from the `seo-hreflang` skill, Dec 17). Today the language comes from a cookie on the same address, so a search engine sees only one language. Before Anna goes public: give French pages their own addresses (for example `/fr/...`), add `hreflang` links for `en-CA` and `fr-CA` plus `x-default`, and keep the language switch. Not urgent while the site is private. Depends on: Dimitri's yes to go public. Size: M.
23. **Resilience pass** (Dimitri, Dec 19, 2026: "Security and crashing fixes, should be accounted for in back end always"). Goal: no lost work, crash or blank screen when the network, a service or a sign-in fails. Done when: every case in `docs/RESILIENCE.md` that applies today (1 to 10) is handled on the budget, profile, shared budget, money check and card optimizer, each with its test in CI (unit or browser), and the security role has signed it off. Size: L, so the lead splits it into S and M parts first.
24. **Design system tokens** (Dimitri, Dec 21, 2026: a design system "starting from design systems that already work so it feels like a sleep and expensive Apple app"). Goal: every page uses one spacing, type, radius and motion scale. Done when: the scales in `docs/design/system.md` are tokens in `web/app/globals.css` alongside each look's colours, today's one-off px values in the app's CSS are moved onto them, a test fails on new raw px values outside the token file, and every tap shows feedback at once (press state, optimistic save with Undo). Size: L, so the lead splits it first. Works with the design thread's Stack looks. **Tokens done Dec 21 (tokens-pass PR):** spacing, type, weight, radius, line, motion and size scales in the token block of `globals.css`; every rule and inline style moved onto them; `web/tests/design-tokens.test.ts` fails on raw px, colours, fonts, type sizes, radii or durations outside the tokens. Left: every tap's feedback (press state everywhere, optimistic save with Undo), with item 28.
25. **The 18 not-AI-made checks** (Dimitri, Dec 21, 2026: "Design hacks that should be used"). Goal: every screen passes all 18 checks in `docs/design/system.md`. Done when: the "add" and "partly" rows are done (one icon set, one card component, grouped Settings, human dates everywhere including saved scenario names, status bar colour per look, keyboard-safe forms, one-line titles and short labels, fewer lines, same image crop), each with a browser test or a checklist line in its pull request. Size: L, so the lead splits it first; goes with item 24 and the Stack looks.
26. **Security launch gaps** (Dimitri, Dec 21, 2026: "important list of security items"). Goal: close the "Add" rows in `docs/SECURITY-LAUNCH.md`. Done when: rate limits on the feedback form, check counts and any sign-in path Supabase doesn't already limit (confirmed in its settings); bot protection on the feedback form and sign-in (a free option, with Dimitri's yes before any new account); and a written backup and alert plan (what the free plan keeps, an export if needed, alerts on errors and traffic), each tested where it can be. Size: M. Security owns it. **Done Dec 21:** rate-limit triggers on feedback and check counts, hidden-field bot trap on sign-in (feedback already had one), backup and alert plan written; payment rules P1 to P13 added for later. Left: the daily health check and Dimitri's backup choice before going public.
27. **Release test** (Dimitri, Dec 21, 2026: "Check the captions here to see what is needed"). Goal: before going public, the tester runs the release test in `docs/RESILIENCE.md` over the whole app and the builder handles the three new cases (12 permissions changed mid-page, 13 huge or odd input, 14 app closed mid-action). Done when: all six areas tried with evidence, every finding written as Scenario, Expected, Actual, Risk, Test, and no P0 or P1 open. Size: M. Tester owns it; builder and fixer fix.
28. **One living financial profile** (Dimitri, Dec 21, 2026: "everything is interconnected to one central source of truth ... all pulled back to one living financial profile"). Goal: every figure, typed or pulled by a connection, lives once in the shared profile and every tool reads it from there. Done when: an audit lists every tool's inputs and where each is stored, anything kept outside the profile (a tool's own form state, a separate table or browser key) is moved into it or read from it, and a test fails if a tool stores a profile figure anywhere else. Size: M. **Done Dec 21 (in review):** audit in `docs/PROFILE-MAP.md`; the tax calculator's slip figures, pension timing, year turned 18, currency cost and the leave plan moved from form state into the profile (old profiles still load); `connectionChange` writes what a connection pulls into the profile; `web/tests/one-profile.test.ts` fails on a new browser key, cookie, table write or database function outside the allowed list.
28. **Small transitions** (Dimitri, Dec 21, 2026: reel "20 high craft transitions"). Goal: build the 11 "Add" rows and finish the toast in `docs/design/transitions.md`, with the motion tokens and Reduce motion. Done when: each one works in every look, a unit or browser test covers the state change behind it (for example `aria-invalid` and the message on an error), and nothing moves except after a tap, type or hover. Size: M. Design prep sets the look per colourway; builder builds; tester checks Reduce motion.
29. **First run** (Dimitri, Dec 21, 2026: "Great point about on-boarding this will be crucial"). Goal: build the five-screen first run in `docs/design/onboarding.md` (mockup linked there): ask what they want help with, start the matching stacks, show the money check result, then offer to save with an email. Done when: a new visitor goes from the first screen to a result in under a minute with no account, the answers set the starting stacks, skipping saving works, and a Playwright test covers the flow in English and French. Size: L. Design prep finishes the look; builder builds; growth and user research check it with the 10 interviews.

Not started without Dimitri's yes: any pricing, paywall or subscription work (Dimitri, Dec 14: free first, MVP first; freemium much later); automatic spending sync through a bank data feed (it costs money per user). The living budget ideas came from the strategy review; its buyer-test results are simulated, not confirmed with real people.

## Waiting on Dimitri (his to-do list)

Only what the team can't do itself. Each item is a yes/no or at most three steps. Remove items once done.

- **Context7 (kept Dec 17):** added to the repo as a connector. The team's cloud sessions block its address (mcp.context7.com), and this session's network can't be changed from here. It works in Claude Code on Dimitri's own computer. Nothing for him to do now; the team reads library docs online meanwhile.
- **Claude Mem (kept Dec 17, on hold):** only keeps memory across the team's cloud sessions with its Cloud Sync, free for 30 days then $12 USD a month, on an account in Dimitri's name. Yes or no.

Nothing right now. (Dec 14: he merged the CPP fix, feedback form and card optimizer, and protected main; the team checked the ruleset is active with a pull request and the web and security checks required.)

## Data to check

- CIBC Aeroplan Visa Infinite (Dec 21): annual fee goes from $139 to $159 on Jan 12, 2027 (CIBC's page). Update that day.
- Dec 21 cards with no conversion fee on their pages, 2.5% used: TD Cash Back Visa, Scotia Momentum No-Fee, Scene+ Visa, RBC ION Visa, MBNA Rewards Platinum Plus.
- Québec QPIP for the self-employed (Dec 18): not yet in the uneven-income set-aside. A news article gives 0.764% for 2026; Revenu Québec's QPIP page lists only the employee and employer rates, and no official page with the self-employed rate turned up. Added once an official source shows it.
- Brim World Elite (Dec 18): Brim's page says both "1.5% foreign transaction fee" and "0% foreign transaction fees"; 1.5% used. Income and welcome offer not on the page.
- Conversion fees not on the card pages, 2.5% used: TD Aeroplan Platinum, CIBC Dividend VI and Aventura VI, MBNA Rewards WE, Desjardins Odyssey Gold, Odyssey WE and Odyssey Visa Infinite Privilege, Rogers Red WE. Confirmed at 2.5% on Dec 18 at the source: BMO (fee sheet valid Nov 2, 2026), National Bank (help centre), TD Cash Back VI and TD Aeroplan VI (application forms); see docs/CARD-UNIVERSE.md. BMO's two welcome offers aren't counted: their conditions aren't on the pages.
- RBC Cash Back Preferred World Elite, RBC Avion Visa Infinite, RBC ION+ Visa (Dec 18): conversion fee not on the card pages; 2.5% used until RBC's disclosure confirms. ION+ welcome points (14,000) not counted: the spending condition isn't on the page.
- Desjardins Cash Back Visa and Bonus Visa (Dec 18): each page's "Annual cap" box names restaurants and pre-authorized payments together for the first $3,600 a year, but its note says "in this category". Anna counts one shared $3,600 cap, the cautious reading, until the cardholder contract settles it.
- CIBC Costco Mastercard (Dec 18): read, not loaded. It needs a paid Costco membership, which the optimizer can't count yet; add a membership field before loading it.
- Amex SimplyCash Preferred: settled Dec 14 from the Cardmember Agreement: the $30,000 yearly cap is on groceries only ($1,200 cash back), gas has no cap. Still open: the 2.5% conversion fee, which is in the information box, not the agreement file.
- BMO CashBack Mastercard: conversion fee confirmed Dec 14 at 2.50% from BMO's credit card disclosure (CC190-COB, valid Nov 2, 2026). Its welcome offer amount didn't load on the page, so none is counted.

- Amex Cobalt: settled Dec 14 from the Cobalt FAQ and terms page: 5X includes stand-alone grocery stores, with dining and groceries sharing $2,500 a month (modelled as $30,000 a year). Groceries now earn 5X.

## In review

- `design-step1`: design step 1 (Dimitri's yes, Dec 21): hand-off tokens, fonts and logo on the shared parts; pages one at a time next.
- `anna/backlog-strategy`: compliance rules and the strategy review's backlog items.

## Defects

Found while porting the original calculator. The port keeps the original behaviour exactly (parity tests) so each fix is a deliberate, reviewed change.

- [fixed] Basic personal amount is now a credit at the lowest rate, not subtracted from income (merged Dec 14).
- [fixed, in review] Union and professional dues are now deducted federally, and give Québec's 10% credit instead.
- [fixed, in review] Ontario surtax: now 2025 thresholds ($5,710 and $7,307) and worked out after credits.
- [fixed, in review] Federal non-refundable credits now use 14.5% for 2025. Also added: the Canada employment amount ($1,471) and the $2,834 cap on the federal medical threshold.
- [minor] Tax year is 2025; decide when to add 2026 figures.
- [fixed, in review] Provincial brackets and basic personal amounts are now the full-year 2025 figures for every province (CRA T4127 2025, Revenu Québec). Alberta's new 8% bracket, Manitoba's reduction above $200,000, PEI with no surtax.
- [fixed, in review] CPP, QPP and EI were 2024 figures; now 2025, with the enhanced share deducted (line 22215) and QPIP credited federally (line 31205).
- [fixed Dec 17] Québec's medical credit rate confirmed at 20% (TP-1.D-V 2025, line 389, #76). Québec's tuition rate corrected to 8% for fees since 2014 (line 398 help page); not yet used in any calculation.
- [settled Dec 17] Québec's line 414 credit now covers only contributions to municipal parties and candidates (Revenu Québec guide TP-1.G-V 2025, page 57; maximum $155), so leaving it out affects few people. Low priority.
- [minor] Still to audit: the Québec tax credit for political contributions (left out until its formula is confirmed; Revenu Québec gives a $155 maximum, line 414). Alberta's 2% supplemental credit (only for credits above $60,000) isn't modelled.
- [fixed Dec 18] Every province's donation rates now have an official source: Ontario, Manitoba and Saskatchewan confirmed Dec 14, Alberta's 60% and 21% from its 2022 amending Act, and Nova Scotia's 8.79% and 21% from its Income Tax Act s. 7 and s. 11 (lowest and highest bracket rates). The work premium has handled couples and families since the household questions were added Dec 14.

## Log

### 2026-12-21 (design team's fix list: one scale, colour roles, figures with their source)
- **Done, by role:** Builder worked the design team's step 2 list (`anna-design/handoff/step2-consistency.md`). Type now uses the design team's nine sizes (12, 13, 15, 17, 20, 28, 40, 56, 72 px, in rem): headings 40/28/20, one step smaller on phones, the home heading at 56. Spacing uses their eight steps (4 to 64; 20 and 40 snapped to 16, 24 or 48). The old colour names (`--cream`, `--forest`, `--forest-soft`, `--gold`, `--gold-text`) are gone: role names `--page`, `--accent`, `--accent-soft`, `--header-hover`, `--label-ink`, `--owed`, set by every look and the colour wheel; a colour-wheel look saved with the old names still loads (`renameOldVars`, run before paint). New `components/Figure.tsx`: headline figures and stat tiles on the dashboard, money check, net worth, budget summary and tax calculator show the amount in JetBrains Mono with one source line, "From your profile, entered by you" or "From <account>, linked, updated <date>" when a connection wrote it (`linked` on accounts and debts, `lib/profile/source.ts`). One money format (`lib/ui/money.ts`). Commas, not dots, in the source line (no-slop sign 2). Hard-coded styles: none left in pages; chart labels in `WorthChart.tsx` stay as SVG units.
- **Next:** tester checks every page in every look at 320 px (CI browser job), and that headings and figures read well at the new sizes.

### 2026-12-21 (design tokens, Dimitri's "consistent fonting, spacing colouring")
- **Done, by role:** Builder put the design system's scales into `web/app/globals.css` (spacing 4 to 48, Apple type sizes 34 to 12 in rem, weights, radius 4/8/14/22, motion 120/200/250 ms) and moved every one-off size, colour, font and duration in the CSS and in page inline styles onto them: same gaps between sections, cards, form rows and buttons, headings in Unbounded, figures in JetBrains Mono (tables and list amounts too). New test `web/tests/design-tokens.test.ts`. Backlog item 24, tokens part.
### 2026-12-21 (one living financial profile, Dimitri's "do it right away")
- **Done, by role:** Builder audited every tool's inputs (`docs/PROFILE-MAP.md`). Five tools kept figures only in the page, lost on reload: tax calculator slip and deduction figures, pension timing, year turned 18 (savings room), currency cost, parental leave plan. All five now live in the shared profile (`taxReturn`, `pensions`, `turned18`, `fx`, `leave`), with defaults so older saved profiles load. Connections get `connectionChange` for when a real provider is picked. New test `one-profile.test.ts` guards the rule. No database change.
- **Next:** tester checks the five tools keep their figures after a reload, in both languages.

### 2026-12-21 (first run)
- **Done, by role:** Scout (Reels & Repos) turned Dimitri's onboarding reel into a five-screen first run and a mockup in the Stack Liquid and Stack Glass looks: ask their problem, a plan built from it, the money check result before any account, then save with an email. `docs/design/onboarding.md`; backlog item 29.

### 2026-12-21 (small transitions)
- **Done, by role:** Scout (Reels & Repos) checked the 20 transitions from Dimitri's reel against the design system and slop signs: 1 have (loading placeholders), 1 partly (toast), 11 to add, 2 later, 5 skipped (3D tilt, confetti, text reveal and both shimmers). `docs/design/transitions.md`; backlog item 28.

### 2026-12-21 (parental leave pay planner, Dimitri's yes)
- **Done, by role:** Builder added the parental leave pay planner to the family stack (`/family/leave`): EI standard or extended outside Québec, QPIP basic or special in Québec, month-by-month take-home, the gap, what to set aside each payday, and "Add the gap to my budget". Figures read Dec 21 from Service Canada, the ESDC digest and Québec.ca, each with its date. Partner sharing shown as a note only.
- **Next:** tester checks the page in both languages once CI is green; re-check the EI maximum when Service Canada publishes 2027 claims.

### 2026-12-21 (release test)
- **Done, by role:** Scout (Reels & Repos) turned Dimitri's release-test reel into team rules: three new resilience cases (permissions changed, huge input, app closed mid-action), a six-area release test with P0, P1 and P2 severity, and the tester's "try to break it" step. `docs/RESILIENCE.md`; backlog item 27.

### 2026-12-21 (security gaps and payment rules)
- **Done, by role:** Security added database rate limits on the feedback form (30 per 10 minutes, 5 per person) and check counts (20,000 a day), tested 30 allowed and the 31st refused; a hidden-field bot trap on sign-in; a backup and alert plan; and 13 payment rules for when Anna takes money (`docs/SECURITY-LAUNCH.md`). Backlog item 26.
- **Needs from Dimitri:** before going public, pick a backup option (Supabase Pro about $25 USD a month, or a free encrypted weekly export to private storage he owns).

### 2026-12-21 (security launch list)
- **Done, by role:** Scout (Reels & Repos) checked the 20 security items from Dimitri's Dec 21 reel: 13 in place, 3 not needed yet (no paid APIs, no cross-site API, no webhooks), 3 to add (rate limits, bot protection, backups and alerts), 1 his (two-step sign-in on his accounts). `docs/SECURITY-LAUNCH.md`; backlog item 26.
- **Needs from Dimitri:** before going public, two-step sign-in on GitHub, Vercel, Supabase and the domain.

### 2026-12-21 (18 not-AI-made checks)
- **Done, by role:** Scout (Reels & Repos) checked the app against the 18 checks in Dimitri's Dec 21 reel: 4 already met (left-aligned text, no gradients, pressed states, a real app icon), 7 partly, 7 to add. Recorded in `docs/design/system.md`; backlog item 25 does the rest.
- **Needs from Dimitri:** nothing.

### 2026-12-21 (design system rule, from Dimitri's reel on premium apps)
- **Done, by role:** Scout (Reels & Repos) wrote `docs/design/system.md` from Dimitri's three points (one token system from Apple's guidelines, fast and in the background, familiar layout), added it to CLAUDE.md, the builder, design prep and tester files and the moment map, and added backlog item 24 to build the token scales.
- **On deck:** Lead: split item 24 and start it with the design thread's looks.
- **Needs from Dimitri:** nothing.

### 2026-12-21 (three builders side by side, Dimitri's "Start them")
- More cards: ten widely held cards read from each issuer's page and loaded after the security review, 42 in all (PR 155, `web/tests/card-data.test.ts` checks the data file).
- Card statement dates: each card's next statement shows in the budget's next 60 days, dashboard Coming up, the reminder preview and the calendar feed for 12 months, with no amounts (PR 154).
- Ready for testers: every page checked for errors, empty states and headings; a full-page error screen, an expired sign-in link message, a helper that keeps one failed load from breaking a page, and tables that wrap to the screen with no sideways scrolling (PR 156). Left for later: table styling, a message when a sync fails, large live regions read aloud, cramped check-in rows, "use a different email" on sign-in.

### 2026-12-21 (card payment timing, Dimitri's "Both")
- Cards and lines take a credit limit, cards a statement day. Anna shows the share of each limit in use, the overall share, and the next statement date to pay before (Equifax Canada on credit utilization, June 19, 2025). No target percentage, because Equifax gives none. The statement dates now show in Coming up and the calendar feed (PR 154).

### 2026-12-21 (rate watcher first step and dental care plan, Dimitri's "Both")
- Money check: regular savings rates posted by EQ Bank, RBC, CIBC, Tangerine, Scotiabank and BMO, from each bank's page, read Dec 21. Watching them for changes needs a scheduled check (main chat).
- Benefits check: Canadian Dental Care Plan, with a tick box for private dental coverage (Canada.ca, modified 2026-12-17).

### 2026-12-20 (from the strategy plan's ranked list, on Dimitri's "keep building")
- Benefits check: Alberta child and family benefit and B.C. family benefit (PR 143).
- Benefits for Saskatchewan, Nova Scotia, New Brunswick, Newfoundland and Labrador and PEI, so every province now has its own benefits.
- What buying US dollars costs (net worth page): yearly conversion cost at Wealthsimple, RBC Direct Investing and National Bank Direct Brokerage from their own pricing pages, plus the person's own rate.
- When to start CPP and OAS (`/tools/pension-timing`): every start age 60 to 70 by month and total to a chosen age, OAS recovery tax and residence share, break-even for waiting to 70; Québec gets a pointer to Retraite Québec. Figures from Canada.ca, read Dec 20.

### 2026-12-19 (evening: AI slop rules built into the code)
- **Done, by role:** Scout (Reels & Repos), on Dimitri's answer: the design team sets page backgrounds within the looks until the redesign with a logo (CLAUDE.md brand rules, `signs-20.md`); `web/tests/no-slop.test.ts` now fails CI on the slop signs a test can catch in copy and styles; one copy line changed ("real paydays" to "actual paydays"). `npm run check` passed locally.
- **On deck:** Builder and design prep: run `signs-20.md` on every screen.
- **Needs from Dimitri:** nothing.

### 2026-12-19 (resilience checklist, from Dimitri's reel on what breaks apps)
- **Done, by role:** Scout (Reels & Repos) turned Dimitri's reel into `docs/RESILIENCE.md` (eleven real-life failures: lost or slow network, a network that returns a sign-in page, slow or failing services, double requests, expired sign-in, failed images, blank error screens, links to deleted items, payments later), added it to the security checklist, CLAUDE.md, the builder and tester files, the moment map and the PR template, and added backlog item 23 to work through it. Ten UX laws team rule merged (PR #117).
- **On deck:** Lead: split backlog item 23 and start it; security: check every PR against the resilience list.
- **Needs from Dimitri:** nothing.

### 2026-12-19 (ten UX laws and design galleries, from Dimitri's reels)
- **Done, by role:** Scout (Reels & Repos) read Dimitri's reel on ten app design laws and turned it into a team rule on his word ("must be take into account"): `docs/design/ux-laws.md` with what each law means at Anna and how it's checked; builder, design prep and tester check every screen. Also listed 12 design galleries for design prep (PR #116).
- **On deck:** Builder and design prep: apply the laws to the next screens in the design batch; tester checks them.
- **Resources used:** Firecrawl about 41 credits; GitHub Actions for two pull requests.
- **Needs from Dimitri:** nothing.

### 2026-12-19 (code map trial, from Dimitri's Graphify reel)
- **Done, by role:** Scout (Reels & Repos) checked Graphify (Apache-2.0, open source, code parsing local with no Claude usage) and set up the trial on Dimitri's "Try it": `docs/CODEMAP.md`, the moment map row in `docs/SKILLS.md`, one line in CLAUDE.md and in the builder, fixer, tester and security files. The map of `web/` builds in about 3 seconds (781 parts, 2,318 links).
- **On deck:** Every code job: build the map, query it first, note map use and code files opened under "Resources used". Lead: after a week, report whether it cut usage.
- **Resources used:** Firecrawl about 20 credits; GitHub Actions for one pull request.
- **Needs from Dimitri:** nothing.

### 2026-12-18 (evening: Where your next $1,000 goes, PRs 99 and 100)
- **Done, by role:** Builder (test first) built "Where your next $1,000 goes" (Dimitri: "Next $1,000"): `/tools/next-1000` compares an RRSP, FHSA, TFSA or a card or loan, counting tax back, the change in benefits and interest saved, with room checks, a dashboard tile and a money check card (#99). The benefits engine now works out the GST/HST credit (Income Tax Act s. 122.5(3)) and the Canada workers benefit (s. 122.7(2)) in full. The brief's four cases match hand calculations (`docs/NEXT-1000.md`). Then each option got a button that sends what's left each payday to it, and the paycheque split can now send it to cards and loans (#100). Data steward confirmed foreign fees at 2.5% from the issuers' own documents for RBC Avion VI, CIBC (all cards), Desjardins Odyssey and Rogers Red WE; no data changed. Docs: refresh times corrected to 6:33 AM.
- **On deck:** Data steward: foreign fees for RBC Cash Back, Cash Back Preferred WE and ION+, MBNA Rewards WE and TD Aeroplan Platinum. Builder: pass rent from the budget into the Ontario energy and property credit for Next $1,000.
- **Resources used:** Firecrawl about 21 credits; GitHub Actions and Vercel Hobby builds for two pull requests.
- **Needs from Dimitri:** nothing.

### 2026-12-18 (evening: team rules trim, from Dimitri's prompt-audit reel)
- **Done, by role:** Scout (Reels & Repos) checked Dimitri's reel on Claude Code's `/doctor prompt-audit` against Claude Code's own docs and changelog (v2.1.283, Sep 25, 2026) and ran the same checks by hand. Lead trimmed CLAUDE.md from 26 KB to 19 KB on his yes ("Do both"): repeats removed, "build cycle runs twice a day" corrected to every 3 hours, the agentic loop and "How a job runs" merged, the skill moment map moved to `docs/SKILLS.md`, the official-documents routine to `lead.md`, Firecrawl detail to `tester.md`, Reels & Repos intake added to `scout.md`. Every rule Dimitri gave kept word for word.
- **On deck:** Scout: next R&R post and the Wednesday scouting run, now part of R&R.
- **Resources used:** Firecrawl about 17 credits; GitHub Actions for one pull request.
- **Needs from Dimitri:** nothing.

### 2026-12-18 (late morning batch: PRs 87 to 91)
- **Done, by role:** Builder (test first) showed how many days ago each card was checked (#87, first step of the refresh plan) and taught the statement upload to read OFX and QFX files (#88). Tester's new browser test found five places showing "{anna}" instead of the name; fixer corrected them and added a unit test that fails if it happens again (#89). Data steward confirmed foreign fees at the source (BMO, National Bank, TD Cash Back and Aeroplan VI at 2.5%, matching the data), added five Québec cards (#90 National Bank ECHO Cashback and Platinum, Desjardins Bonus Visa; #91 Desjardins Odyssey Gold and Odyssey Visa Infinite Privilege; 32 cards), held National Bank Allure and Syncro, and confirmed Nova Scotia's donation rates in its Income Tax Act. Québec's QPIP rate for the self-employed stays out: only a news article gives it.
- **On deck, by role:** lead: the end-of-day data review with Dimitri (all the data, ideas for what's next, the refresh plan). Data steward: foreign fees still to confirm (RBC, CIBC, MBNA, Desjardins Odyssey, Rogers, TD Aeroplan Platinum).
- **Resources used:** Firecrawl about 275 credits today of the free 1,000 a month (corrected Dec 19 from "about 300"); GitHub Actions and Vercel Hobby builds, within free limits.
- **Needs from Dimitri:** the three decisions at the end of `docs/DATA-REFRESH.md`.

### 2026-12-18 (first-year fee rebates)
- **Done, by role:** Builder (test first) counted first-year fee rebates in the optimizer's first-year value and its 12 and 24-month view, with a line on each card that has one; back end and security added `cards.first_year_fee_waived` (not null, default false; RLS unchanged); data steward set it on 8 cards from their pages (TD three, CIBC two, Scotia Momentum, BMO two).

### 2026-12-18 (Brim and the refresh plan)
- **Done, by role:** Data steward added Brim World Elite (27 cards) and read Canadian Tire's Triangle Mastercard and Home Trust's Secured Visa (held: store-only rewards, no rewards). Lead drafted `docs/DATA-REFRESH.md`, the plan for keeping data current (Dimitri: "come up with a plan for refreshing data"), for his review at the end of the day.
- **Needs from Dimitri:** the three decisions at the end of `docs/DATA-REFRESH.md`.

### 2026-12-18 (travel points range)
- **Done, by role:** Builder (test first) added the point value range Dimitri asked for ("Show the range"): the optimizer asks how you use travel points; flights values Aeroplan, Avion, Aventura and Amex points at 1.5 cents, the default stays at 1 cent. Back end and security added the nullable `reward_programs.cents_per_point_high` column (additive, check that it's never below the base value; RLS unchanged) and set it for the four travel programs.

### 2026-12-18 (point values and ten more cards)
- **Done, by role:** Data steward researched point values (issuers' own rates plus Milesopedia's Nov 2026 reference, `docs/POINT-VALUES.md`) after Dimitri set Aeroplan at 1 to 1.5 cents, and added ten cards: TD Aeroplan Visa Infinite and Platinum, Scotia Passport VI+ and Gold Amex, CIBC Aventura VI, MBNA Rewards WE, National Bank WE, Desjardins Odyssey WE, BMO eclipse VI and BMO Blue Rewards WE (26 cards, 10 point programs).
- **Needs from Dimitri:** whether to show travel programs as a range (1 cent default, 1.5 cents for people who book flights).

### 2026-12-18 (card universe)
- **Done, by role:** Data steward read 19 more card pages with Firecrawl (Dimitri: "try to get updates on all the cards in our universe"): added Rogers Red World Elite, RBC Cash Back Preferred World Elite, RBC Avion Visa Infinite and RBC ION+ Visa (16 cards) and the two Avion point values RBC states. Lead wrote `docs/CARD-UNIVERSE.md`: every card's status and the gaps, ranked.
- **On deck, by role:** data steward: Scene+ and National Bank point values, then the Scotia, National Bank and Desjardins Odyssey cards.
- **Resources used:** Firecrawl about 55 credits (about 80 today of the free 1,000 a month).
- **Needs from Dimitri:** a value rule for Aeroplan points, when he's ready (Aeroplan has no fixed value).

### 2026-12-18 (security and team map)
- **Done, by role:** Lead and back end/security added security to every job loop (Dimitri: "I think the security aspect mentioned is truly important"): security review for sign-in, data, Supabase, headers, dependencies and `.github/`; least privilege for roles and sub-agents; no new tool without his yes. CI's secrets scan now also catches tokens and private keys. Lead wrote `docs/TEAM-ARCHITECTURE.md`, the map of roles, threads, routines, tools, checks and memory, from idea to merged pull request.
- **Needs from Dimitri:** nothing.

### 2026-12-18 (Firecrawl batch)
- **Done, by role:** Data steward checked every card it can reach against the issuer's own page with Firecrawl (Dimitri: "Check all the cards"): BMO, CIBC, Desjardins World Elite, RBC, Tangerine (both) matched; TD Cash Back Visa Infinite welcome bonus $350 to $245 and Scotia Momentum Visa Infinite $200 to $120, because their 10% replaces the regular earn rather than adding to it (`supabase/data/2026-12-18-card-checks.sql`). Amex cards not read (site closed to the team's tools). Lead added "How a job runs" to CLAUDE.md from Dimitri's orchestrator reel: goal and done-when on every job, check and send back at most twice, parallel workers only for independent jobs, smaller context. Fixer made the Ctrl+K browser test wait for the page to be ready (it failed once in CI on a docs-only change). Lead added the Firecrawl rule to CLAUDE.md and the data steward's file (free plan, one scrape per page, a blocked site stays blocked). Data steward read the Desjardins Cash Back Visa page (modified Oct 19, 2026) and Desjardins' cardholder contract (effective Oct 19, 2026, 2.50% conversion fee) with Firecrawl and loaded the card: 12 verified cards. Line 414 (Québec political contributions): Revenu Québec's Work Chart 414 isn't published as a page or found by search; the credit stays out (municipal only, $155 maximum).
- **On deck, by role:** data steward: more Desjardins cards, then the original list; builder: a membership field so cards like the CIBC Costco Mastercard can be counted fairly.
- **Resources used:** Firecrawl about 25 credits of the free 1,000 a month; GitHub Actions; Supabase free.
- **Needs from Dimitri:** nothing.

Older entries: [`docs/status-log/2026-12.md`](status-log/2026-12.md).
