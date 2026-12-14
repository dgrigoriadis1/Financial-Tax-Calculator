# Anna build status

Read this first, update it last. Newest entry on top.

## Who is on what

Updated by the lead at the start and end of every cycle. Roles are described in docs/TEAM.md.

| Role | Current item | State |
| --- | --- | --- |
| Lead | Team roster, skills review, choosing the next item | Done Dec 14 |
| Builder | Card optimizer and feedback form merged; next, each card's value as pre-tax income, then the card gap | Next |
| Tester | Medical thresholds fixed for 7 provinces; retests main after every merge; next, Alberta and New Brunswick thresholds and the Québec medical credit rate | Working |
| Back end and security | Feedback table: insert-only, nobody can read it back through the app; advisors clean | Done Dec 14 |
| Fixer | 2025 CPP, QPP, EI and QPIP merged | Done Dec 14 |
| Data steward | 2 cards loaded (Amex Cobalt, Tangerine Money-Back); next, the big-six banks | In progress |

## Daily log format

Each cycle's log entry (newest on top, under "Log") has these parts, so the 7 PM update can be built from it:

- **Done, by role:** what each role finished.
- **On deck, by role:** each role's next item.
- **Next 24 hours:** the goals.
- **Resources used:** services and tools (GitHub, CI minutes, Vercel builds, Supabase, web sources) and any cost.
- **Needs from Dimitri:** the exact step and any cost.

Keep docs/PREVIEW.md current whenever a page or feature changes.

## Backlog (top is next)

1. **Money check: "Anna found $X a year"** (Dimitri, Dec 14: "Lead with the check"). In main (Dec 14). One free result, no sign-in, that adds up what Anna finds across tax and cards: the card gap and the RRSP refund first, other parts as they're built. Each part opens to its math and its official source with date. The home page leads with it. Keep the look functional and token-based; Dimitri decides the final design later.
2. **Fix tax engine accuracy issues** found while porting (see Defects). One PR per issue, each with its official source. Basic personal amount, 2025 provincial figures, union dues, federal credits and 2025 CPP/QPP/EI: merged. CPP2 deduction, donation rates, refundable credits and self-employed CPP: merged. Next: provincial medical thresholds.
3. **Credit card data**: 9 verified cards (Amex Cobalt, Tangerine Money-Back, Scotia Momentum Visa Infinite, CIBC Dividend Visa Infinite, TD Cash Back Visa Infinite, RBC Cash Back Mastercard, BMO CashBack Mastercard, plus Amex SimplyCash Preferred and Desjardins Cash Back World Elite Mastercard, in review), with shared yearly caps. The data steward loads the rest (more Amex, other Desjardins cards, then the original list), each checked on the issuer's page.
4. **Shared profile** (MVP core, see docs/MVP.md). In main (Dec 14): kept in the browser and, for signed-in users, in their own account row; read and updated by the money check, tax calculator, card optimizer, budget and savings room, with a "Your details" page. Signed-in profiles are private to you (RLS).
5. **Card gap**: in the money check and on the card optimizer page (Dec 14). It shows the yearly dollars between the user's own card and the best-ranked one, after fees and as pre-tax income, with a visible "no affiliate links, nobody pays for placement" line. (Strategy review, Dec 14.)
6. **RRSP, TFSA and FHSA room and deadlines** (MVP tool 4). First version in main (Dec 14, `/tools/savings-room`), reading the budget's monthly leftover. Original plan: room left from the notice of assessment, deadlines, and "Putting $X in your RRSP before the deadline gets about $Y back" from the tax engine's marginal rate, and "your TFSA room grows on Jan 1". The RRSP deadline and 2027 limits are looked up live on CRA. (Strategy review.)
7. **Living budget: a budget that builds itself** (Dimitri, Dec 14: budgets fail because people stop updating them; Anna should make changes effortless and keep it current). First version in main (Dec 14, `/budget`): take-home pay per payday from the tax engine with 2025 CPP/QPP, CPP2/QPP2, EI and QPIP; regular costs; everyday spending shared with the card optimizer; a change (raise, new rent) carries into every later month with a "what changed" list; 12-month table. Free.
8. **Coming up**: in the same version: add a gift, birthday, trip or outing (once or every year) and see what to set aside each payday until it's due, plus the next 60 days. Free. The savings room already reads the monthly leftover.
8a. **Paycheque split plan** (Dimitri said yes, Dec 14). In main (Dec 14, on `/budget`). Anna turns the budget into one instruction per payday, like "each pay: $X to bills, $Y to Coming up, $Z to your TFSA", which you set up yourself as automatic transfers at your bank. Anna gives the numbers only and moves no money. Builds on the living budget and savings room. Free.
8b. **Benefits and credits check** (Dimitri said "Add both", Dec 14). First version in main (Dec 14, `/tools/benefits`), for one adult with no children. Ontario energy and property tax credit and Ontario sales tax credit added Dec 14 (CRA 2026 sheets). Household (partner, partner's income, children by age) added to the profile Dec 14, with the Canada child benefit and family amounts for the groceries benefit and workers benefit. Next: family figures for the Québec solidarity credit and work premium and Ontario's Trillium sheets for couples and parents, seniors (64+), and the Northern Ontario energy credit. From details already in the shared profile, list the government benefits and credits the person may qualify for (GST/HST credit, Canada Workers Benefit, Ontario Trillium, Québec solidarity credit and work premium, Manitoba renters credit), each linked to the official CRA, Revenu Québec or provincial page with its date. Worded as "you may qualify", not advice. Benefits paid outside the tax return (GST/HST credit, Trillium, solidarity) belong here, not in the tax balance. Free.
8c. **Calendar feed for Coming up** (Dimitri said "Add both", Dec 14). One private subscribe link (iCal) per user that puts bills, planned expenses and RRSP, TFSA and FHSA deadlines into their own Google or Apple calendar. The link is secret and the user can turn it off or make a new one. Free. Built Dec 14 on `/budget` (signed in). Calendar apps can only fetch it once the site is public, because the preview sits behind Vercel sign-in.
9. **Reminders**: a weekly "what's coming" email and a heads-up a few days before each bill. Opt-in only. Free. Settings and the email content in main (Dec 14, on `/budget`), with a preview; sending is off because Dimitri said "Not yet" to an email service (Dec 14). Switching it on needs an email service account in his name and his yes.
10. **One-tap check-ins**: "Did Hydro come out at $X?" instead of logging every expense. Free. First version in main (Dec 14, on `/budget`): monthly, quarterly and yearly costs due in the last two weeks; "Yes" closes the question, a different amount becomes a change from that month on.
11. **Statement upload**: sort an uploaded bank statement file into categories in under a minute. The file is processed, not kept, unless the user chooses to save it. Free. First version in main (Dec 14, `/budget/statement`, linked from everyday spending): CSV only, read in the browser and never uploaded; merchants sorted by keyword with a category picker per merchant; the monthly averages can replace everyday spending. Next: OFX/QFX files and French-only bank layouts as people try it.
12. **Shared budget** with a partner or roommate, each with their own sign-in. Free. First version Dec 14 (`/budget/shared`): start a shared budget, make a one-time invite link (7 days, only its hash is stored, Anna doesn't send it), the other person signs in and joins (up to 4 people, one shared budget each). Members add shared costs and plans at their full amount and split them equally or by percent; each person's share is added to their own months, payday split, dashboard and savings room, while their own budget stays private. Leaving keeps your own budget; the last person out deletes the shared items. Access rules tested with three test accounts (`supabase/tests/households.sql`). Not yet: the private calendar link and the reminder email don't include shared items; two people saving at the same moment means the later save wins.
13. **Uneven-income mode** for the self-employed. Free. First version in main (Dec 14, on `/budget`): business income after expenses; Anna shows the share of each payment to set aside for tax and CPP/QPP (worked out on top of any salary), the steady monthly pay left, which the budget then uses, and the CRA instalment rule when it likely applies. Not yet: Québec QPIP for the self-employed, GST/HST.
14. **Dashboard**: first version in main (Dec 14, `/dashboard`): the money check's total, pay, this month, savings room and a dated "coming up" list, each linking to its tool. Look stays functional until the design conversation.
15. **2027 tax year and take-home pay**: a 2027 switch and a take-home pay view. Use 2027 figures only once CRA and Revenu Québec publish them, each with link and date. (Strategy review.) 2026 tax year added Dec 14 (`web/lib/tax/years.ts`): the tax calculator opens on 2026 with 2025 still selectable, and take-home pay, the money check, the savings room and the self-employed set-aside use 2026. 2027 figures added the same day (CRA T4127 124th edition, CRA indexation page, Revenu Québec 2027 changes): each budget month uses its own tax year, so months from January 2027 get 2027 pay, including the lower CPP rate. The calculator offers 2026 and 2025 only. 2026 credits checked Dec 14 against each government's page: Québec work premium (up to $1,207.33, reduced above $12,808), Manitoba renters credit ($625), and the medical thresholds and donation rates for Ontario, B.C., Saskatchewan and N.L. Still carried from 2025: Manitoba's medical threshold and donation rates (its page shows 2025 only) and Alberta's and New Brunswick's medical thresholds.
16. **Rate-hike cost card**: the user enters variable debts by hand; show the yearly cost of the latest prime change, from the Bank of Canada and the banks' published prime. No bank sign-in. (Strategy review.) First version in main (Dec 14, `/tools/rate-change`, and a dashboard card once a balance is entered): Bank of Canada Dec 9, 2026 rise of 0.25 to 2.75%, prime 4.95% from Dec 10. The data steward updates it after each announcement (next Jan 27, 2027).
17. **Measure checks**: count checks run, with consent and no personal data, and a one-tap "Was this useful?" on results, tied to the feedback form. No pricing questions for now (Dimitri, Dec 14: everything free, MVP first). (Strategy review.) First version Dec 14: "Was this useful? Yes / No" under the money check, tax calculator, card optimizer and benefits check (a No links to the feedback form for that page), and an opt-in, off by default, to count checks run (also on `/profile`). Counts go to `check_counts` with only the tool, the answer, the language and the date: no user id, no amounts, insert-only, nobody can read them back through the app. Team reads weekly totals with `supabase/queries/check-counts.sql`; `scripts/check-rls.mjs` enforces insert-only for anonymous count tables.
18. **Feedback digest**: email Dimitri a daily digest of new feedback so he never has to open Supabase.
19. **Full French review** of all copy by a French reader.
20. **Accessibility pass** (keyboard, contrast, screen reader labels).
21. **Browser tests** (Playwright) that click through every page in English and French, run in CI.

Not started without Dimitri's yes: any pricing, paywall or subscription work (Dimitri, Dec 14: free first, MVP first; freemium much later); automatic spending sync through a bank data feed (it costs money per user). The living budget ideas came from the strategy review; its buyer-test results are simulated, not confirmed with real people.

## Waiting on Dimitri (his to-do list)

Only what the team can't do itself. Each item is a yes/no or at most three steps. Remove items once done.

Nothing right now. (Dec 14: he merged the CPP fix, feedback form and card optimizer, and protected main; the team checked the ruleset is active with a pull request and the web and security checks required.)

## Data to check

- Amex SimplyCash Preferred: settled Dec 14 from the Cardmember Agreement: the $30,000 yearly cap is on groceries only ($1,200 cash back), gas has no cap. Still open: the 2.5% conversion fee, which is in the information box, not the agreement file.
- BMO CashBack Mastercard: conversion fee confirmed Dec 14 at 2.50% from BMO's credit card disclosure (CC190-COB, valid Nov 2, 2026). Its welcome offer amount didn't load on the page, so none is counted.

- Amex Cobalt: settled Dec 14 from the Cobalt FAQ and terms page: 5X includes stand-alone grocery stores, with dining and groceries sharing $2,500 a month (modelled as $30,000 a year). Groceries now earn 5X.

## In review

- `anna/backlog-strategy`: compliance rules and the strategy review's backlog items.

## Defects

Found while porting the original calculator. The port keeps the original behaviour exactly (parity tests) so each fix is a deliberate, reviewed change.

- [major] Basic personal amount is subtracted from income before the brackets, instead of being a credit at the lowest rate. This shifts every bracket up and understates tax for anyone above the first bracket. Applies to federal and provincial.
- [fixed, in review] Union and professional dues are now deducted federally, and give Québec's 10% credit instead.
- [fixed, in review] Ontario surtax: now 2025 thresholds ($5,710 and $7,307) and worked out after credits.
- [fixed, in review] Federal non-refundable credits now use 14.5% for 2025. Also added: the Canada employment amount ($1,471) and the $2,834 cap on the federal medical threshold.
- [minor] Tax year is 2025; decide when to add 2026 figures.
- [fixed, in review] Provincial brackets and basic personal amounts are now the full-year 2025 figures for every province (CRA T4127 2025, Revenu Québec). Alberta's new 8% bracket, Manitoba's reduction above $200,000, PEI with no surtax.
- [fixed, in review] CPP, QPP and EI were 2024 figures; now 2025, with the enhanced share deducted (line 22215) and QPIP credited federally (line 31205).
- [minor] Still to audit for 2025: the medical expense thresholds for Alberta and New Brunswick (no cap applied yet), Québec's medical credit rate (20% in the code), and the Québec tax credit for political contributions (left out until its formula is confirmed; Revenu Québec gives a $155 maximum, line 414). The work premium assumes a person living alone; couples and families need a household question in the profile. Alberta's 2% supplemental credit (only for credits above $60,000) isn't modelled. Donation rates for Ontario, Manitoba, Saskatchewan and Nova Scotia, and Alberta's 21% above $200, still need an official source (a secondary summary agrees with them).

## Log

### 2026-12-14
- **Done, by role:**
  - Builder: benefits and credits check (`/tools/benefits`, branch `anna/benefits-check`): from the shared profile's province and income, lists the Canada Groceries and Essentials Benefit (formerly the GST/HST credit), Canada workers benefit, Québec solidarity credit and work premium, and Manitoba renters credit as "you may qualify", each with its amount, official page and check date. In the menu. 4 new tests.
  - Builder: card gap on the credit card optimizer page (branch `anna/card-gap-optimizer`): pick the card you use (shared with the money check), and the page shows how much more a year the best card gets you after fees, as pre-tax salary too, with the "no affiliate links" line. Your card is marked in the list.
  - Tester: retested `main` after the team merged #28 to #31 (Dimitri's new rule): 124 tests pass, CI green, the private site shows the new CPP2 field and benefits note.
  - Tester: provincial medical expense thresholds for 2025 (branch `anna/medical-thresholds`): expenses now count above the lesser of 3% of net income and ON $2,885, BC $2,689, SK $2,681, MB $1,728, NL $2,410, PEI $1,678, NS $1,637; Québec has no cap. Before, no province had a cap, so higher earners got too little credit. 3 new tests (127 pass).
  - Tester: self-employed CPP and QPP fixed (branch `anna/se-cpp-exemption`): the $3,500 basic exemption now applies, employment earnings use the exemption and ceiling first, and self-employed CPP2/QPP2 (8% up to $81,200, max $792) is added and deducted. Someone with $50,000 of business income was charged $416.50 too much CPP. 4 new tests (124 pass after the other tax merges).
  - Tester: refundable credits fixed (branch `anna/refundable-credits`): the Québec solidarity credit is out of the tax balance (it's paid from July 2026 to June 2027, outside the return); the work premium now follows the 2025 rules (11.6% above $2,400, up to $1,185.52, less 10% of income above $12,620) instead of up to $817 at any income; Manitoba's renters credit is up to $575; the Ontario Trillium and BC climate credit inputs, which changed nothing, are gone (the BC credit ended in April 2025). 6 new tests (120 pass after the CPP2 and donation merges).
  - Lead: added the benefits and credits check and the calendar feed to the backlog (Dimitri said "Add both" to the strategy agent's two ideas).
  - Tester: donation credits fixed for 2025 (branch `anna/donation-rates`): federal 33% and Québec 25.75% on the part of income in the top bracket; BC 16.8% (20.5% top); Alberta 60% on the first $200; NB 17.95%, PEI 19%, NL 21.8% above $200. Each from the law or the government's own page. 6 new tests (114 pass after the CPP2 merge).
  - Tester: CPP2/QPP2 now deducted for income tax (CRA line 22215, boxes 16A/17A, up to $396 for 2025), in the tax calculator (new field) and the budget's take-home pay (branch `anna/cpp2-deduction`). 2 new tests (108 pass).
  - Data steward: loaded Amex SimplyCash Preferred and Desjardins Cash Back World Elite Mastercard (9 verified cards in the database), each from the issuer's page read Dec 14; Desjardins conversion fee from its disclosure form in effect Oct 13, 2026.
  - Builder: 2027 figures (`anna/tax-year-2027`) for every province, federal and Québec, used for budget months in 2027; `taxYearFor(month)` picks each month's year. 3 new tests (169 pass).
  - Builder + tester: 2026 tax year (`anna/tax-year-2026`): engine now takes a tax year; 2026 federal figures from CRA's indexation page (modified 2026-11-26), CPP/CPP2/EI 2026 from CRA, provincial brackets and basic amounts from T4127 123rd edition with the full-year mid-year changes (B.C. 5.60%, N.L. $13,094, P.E.I. 20% bracket), Québec 2026 from Revenu Québec. Calculator has a tax-year picker (2026 first); saved estimates record their year. 5 new tests (166 pass).
  - Builder: uneven-income mode (`anna/uneven-income`, backlog 13): "I'm self-employed" on the budget's pay section takes business income after expenses; the set-aside share, steady monthly pay and instalment note come from the tax engine (2025) and CRA's instalment pages (modified 2026-01-20). The budget, dashboard, savings room and calendar now work with business income alone. 4 new tests (161 pass).
  - Builder + data steward: rate change cost (`anna/rate-change`, backlog 16): a person enters what they owe on debts that follow prime; Anna shows the latest Bank of Canada change (Dec 9, 2026, +0.25 to 2.75%) and prime (4.95%, National Bank's own release) and the extra interest a year and a month, with both sources dated. Balance saved in the profile; card on the dashboard. Data steward's role now includes updating it after each announcement. 3 new tests (157 pass).
  - Builder: reminders with sending off (`anna/reminders`, backlog 9): opt-in weekly "what's coming" email and a heads-up 1, 3 or 7 days before each bill or planned expense, saved in the profile; the budget page previews this week's email and today's heads-ups from the same agenda as the dashboard. Nothing is sent (Dimitri: not yet to an email service). 4 new tests (154 pass).
  - Builder + back end/security: statement upload (`anna/statement-upload`, backlog 11): a CSV from a bank or card statement is read in the browser only (2 MB cap, nothing sent or kept), handles header and headerless exports, single amount or debit/credit columns, either sign for purchases, French decimals; leaves out pay, transfers, cash and refunds; sorts merchants into Anna's categories with a picker to fix any; "Use these for my everyday spending" saves the monthly averages to the profile. 6 new tests (150 pass).
  - Builder: one-tap check-ins on the budget page (`anna/check-ins`, backlog 10): asks about each monthly, quarterly or yearly cost due in the last two weeks; a different amount is saved as a change from that month, so every later month updates. Answers are kept with the budget (up to 40, a year back). 4 new tests (144 pass).
  - Data steward: Amex Cobalt groceries now 5X with the shared $2,500 a month cap; Amex SimplyCash Preferred cap is groceries only (gas uncapped); BMO CashBack 2.50% conversion fee confirmed on BMO's disclosure. Applied to Supabase and saved in `supabase/data/2026-12-14-card-checks.sql`, each change logged.
  - Builder + back end/security: household in the shared profile (`anna/household`): married or common-law, partner's income, children under 6 and 6 to 17 (up to 10), saved with the rest of the profile and shown on Your details. The benefits check now uses family income, adds the Canada child benefit (worked out, CRA July 2026 to June 2027 figures) and family amounts for the groceries benefit and workers benefit; where Anna has no family figure yet (Québec solidarity and work premium, Ontario Trillium for families) it shows no amount and points to the official page. 5 new tests (140 pass).
  - Builder: Ontario Trillium benefit in the benefits check (`anna/ontario-trillium`): the energy and property tax credit worked out from 2025 rent or property tax with the CRA 2026 calculation sheet for a single person under 64 (2% reduction above $29,047), and the sales tax credit ($378, 4% reduction above $29,047). Rent and property tax are optional fields shown only for Ontario. 2 new tests (136 pass).
  - Builder + back end/security: private calendar feed (`anna/calendar-feed`, 8c): one secret 64-character link per signed-in user (table `calendar_feeds`, RLS own-row only), an `.ics` feed of the next 12 months of bills and planned costs plus RRSP, FHSA and TFSA dates, with subscribe, copy, new link and turn off on `/budget`. Lookup by token goes through one security definer function that only the no-session feed route can call. Migration applied to Supabase; advisor warnings for that function are expected. 3 new tests (130 pass).
  - Builder: paycheque split plan on the budget page (`anna/paycheque-split`): each payday split into bills, Coming up savings, everyday spending and the rest (to chequing, TFSA, RRSP or FHSA, your pick), adding up to the pay; shows how many paydays the chosen account's room lasts. Anna moves no money. 3 new tests (106 pass).
  - Builder: "Your details" page now shows the budget and savings room, each with a link, and points to the dashboard (branch `anna/details-page`).
  - Builder: dashboard (`/dashboard`, branch `anna/dashboard`), in the menu and on the home page; home page now lists the budget and savings room too. 3 new tests (103 pass).
  - Lead: brought the TD, RBC and BMO cards change up to date with main after Dimitri merged the profile, budget and savings room.
  - Builder: living budget first version (`/budget`, branch `anna/living-budget`): take-home pay from the tax engine, regular costs, everyday spending shared with the card optimizer, planned expenses spread over paydays, changes that carry forward, next 60 days, 12-month table. 16 new tests (93 pass).
  - Data steward: checked the 2025 payroll figures on CRA and Revenu Québec (CPP basic exemption $3,500; CPP2 and QPP2 4% up to $81,200, max $396; QPIP 0.494% up to $98,000, max $484.12).
  - Builder: savings room (`/tools/savings-room`, branch `anna/savings-room`): RRSP, TFSA and FHSA room, deadlines, tax back, TFSA growth on January 1, and how much the budget covers by each deadline. 7 new tests (100 pass).
  - Data steward: checked on CRA: RRSP limits $33,810 (2026) and $35,390 (2027), TFSA $7,000 (2026) and $7,500 (2027) with every year since 2009, RRSP deadline March 1, 2027 for 2026, FHSA $8,000 a year and $40,000 lifetime.
  - Back end and security: profile size cap raised from 8 KB to 32 KB so a full budget fits (migration applied; RLS unchanged, check passes on all 9 tables).
  - Lead: wrote the team roster (docs/TEAM.md), added the lead role, the "Who is on what" table, the daily log format and the preview map (docs/PREVIEW.md).
  - Back end and security: row-level security check now also requires a policy scoped to the signed-in user; added Dependabot (weekly) and CodeQL scanning.
  - Builder: basic personal amount is now a credit at the lowest rate instead of an income deduction, with the federal reduction above $177,882; Ontario and PEI surtax now apply after credits. Branch `anna/fix-basic-personal-amount`. Effect on the sample scenarios: tax rises for anyone above the first bracket, for example +$2,046 for an Ontario employee at $120,000; nothing changes at low incomes.
  - Tester: 33 tests pass, including hand-checked federal figures; found that several provincial figures are from 2023 or 2024 (see Defects).
  - Tester: audited every province's 2025 brackets and basic personal amounts against CRA and Revenu Québec; Fixer: updated them (`anna/fix-2025-provincial-figures`, 39 tests). At $75,000 of employment income, tax drops by $0 (Manitoba) to $885 (Alberta).
  - Back end and security: confirmed the Anna database left the DJ-D organization and the preview still builds against the same database address.
  - Fixer: union dues now deducted (Québec: 10% credit), federal credits at 14.5%, Canada employment amount and the medical threshold cap added (`anna/fix-dues-and-federal-credits`, 44 tests).
  - Lead: added Dimitri's rules to CLAUDE.md (every figure from the latest official source with link and date; the final look is decided with him later). Dimitri merged the foundation into main.
  - Tester and Fixer: CPP, QPP and EI updated to 2025 (CRA, Revenu Québec); enhanced contributions now a deduction; QPIP now a federal credit (`anna/fix-2025-contributions`, 48 tests).
  - Dimitri merged the union dues fix into the 2025 figures branch; the lead pointed the open pull requests at main.
  - Builder: feedback page in English and French, linked from every page's footer (`anna/feedback-form`, 53 tests). Security: feedback table added to the database, insert-only with row-level security; tested that a signed-out visitor can send but not read; advisors clean.
  - Dimitri approved Phase 1 and asked for the credit card optimizer now, with card data kept current. Lead: added the data steward role and the phase rule. Builder: optimizer engine ported from the original page with fixes (welcome bonus only if its minimum spend is reachable, earn caps), page in English and French (`anna/credit-card-optimizer`, 61 tests). Security: card tables added, public read-only, writes only through reviewed changes; advisors: one info note, intended (the change log has no app access).
- **On deck, by role:** Data steward loads the first verified cards; Tester checks them against issuers' pages; Tester audits donation rates and refundable credits; Builder plans a daily feedback digest by email.
- **Next 24 hours:** basic personal amount fix through review; 2025 figures audit done; feedback form started.
- **Resources used:** GitHub (branches, CI, CodeQL), Vercel preview builds, CRA and Revenu Québec web pages. No cost.
- **Needs from Dimitri:** see "Waiting on Dimitri".

### 2026-12-13
- Reviewed GitHub: `Financial-Tax-Calculator` holds only the original single-page tax calculator (Feb 2026). The newer Anna pages (homepage, credit card optimizer) are not in any repository this team can reach.
- Built the foundation on `anna/foundation`: app, sign-in by email link, saved estimates, EN/FR, brand rules, tests (parity with the original calculator), CI, team rules in CLAUDE.md.
- Dimitri approved the setup: opened PR #1, created the free Supabase project `anna` (Canada Central) with the schema applied and the security advisor clean, and created the Vercel project `anna` (root directory `web`, previews protected by Vercel sign-in).
- Not done yet: credit card optimizer (needs the file).
