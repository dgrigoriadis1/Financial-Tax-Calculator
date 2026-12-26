# Keeping Anna's data current: draft plan

**Status:** approved. Dimitri asked for the plan on Dec 18, 2026 ("come up with a plan for refreshing data so it's up to date when people use it but data changes") and chose "Start all three" the same day at 5:27 PM. The rules in section 3 are built; the weekly sweep and offer alerts run as described in section 6.

## 1. What Anna holds, and how often it changes

| Data set | Where | How often it changes | Official source |
| --- | --- | --- | --- |
| Card welcome offers | `cards.welcome_*` | Every few weeks (most have end dates) | Issuer's card page |
| New-client offers from banks and institutions | `bank_offers` | Monthly sweep; hidden the day after `ends_on` | Institution's own terms page |
| Card fees, earn rates, caps, perks | `cards`, `card_earn_rates`, `card_cap_groups`, `card_perks` | A few times a year per card | Issuer's card page and disclosure |
| Point values | `reward_programs` | When a program changes its redemption rate (rare); reference values quarterly | Issuer's redemption page; Milesopedia reference |
| Tax brackets, basic amounts, credits | `web/lib/tax/years.ts`, `provinces.ts` | Each January (indexation) and each budget | CRA T4127, Revenu Québec, provincial finance |
| CPP, QPP, EI, QPIP | `web/lib/tax/years.ts` | Each November for the next year | CRA, Retraite Québec, CGAP |
| Benefits and refundable credits | `web/lib/benefits/engine.ts` | Each July (benefit year), budgets | CRA, Revenu Québec, provinces |
| TFSA, RRSP, FHSA limits | `web/lib/room/limits.ts` | Each November | CRA |
| Bank of Canada rate and prime | `web/lib/rates/prime.ts` | 8 set dates a year | Bank of Canada, banks' prime releases |

## 2. Three ways data gets refreshed

1. **On a calendar, for dates we know.** Bank of Canada announcements, November (CPP, EI, TFSA, RRSP for next year), January (indexation), July (benefit year), and each federal and provincial budget. The lead puts each re-check on the backlog the day it lands; most are a one-file pull request with the source and date.
2. **A weekly card sweep.** Once a week the data steward reads every card page in one Firecrawl batch, compares fees, rates, caps and offers with the database, and loads any change through a reviewed SQL file with a `card_data_changes` row. With 27 cards that's about 30 pages, roughly 90 credits a week, about 400 a month, inside the free 1,000.
3. **Change alerts between sweeps.** Firecrawl can compare a page with its last read ("change tracking"). Pointing it at the card pages with the most frequent changes (welcome offers) would flag a change in a day or two instead of a week, for a few credits each.

## 3. What a person sees, so stale data never misleads

- Every result already shows its source and the date it was checked. Done Dec 18: each card also says how many days ago it was checked ("checked X days ago"), counted in Toronto time.
- Welcome offers with an end date stop counting the day after they end. Built Dec 18: an offer with no end date that hasn't been rechecked in 30 days stops counting until it's checked again (`offerCounts` in `web/lib/cards/engine.ts`).
- Built Dec 18: a card not rechecked in more than 60 days shows a "being rechecked" note and is never the money check's best card (it stays visible in the optimizer, marked; `isStale`).
- Tax figures: the calculator already says which tax year it uses; in January, show next year's figures only once CRA and Revenu Québec publish them.

## 4. Who does it and what it costs

- Data steward: weekly sweep and change alerts; lead: calendar re-checks; tester: checks each refresh against its source; security: reviews each SQL file.
- Cost: Firecrawl stays within its free plan (about 400 to 500 credits a month at today's card count). If the card list grows past about 60 cards, the weekly sweep would pass the free plan; at that point the options are a two-week rhythm for stable cards or a paid plan, which is Dimitri's call.

## 5. Decisions for Dimitri

All three approved Dec 18, 2026 ("Start all three"): the weekly card sweep, change alerts for welcome offers, and the 30-day and 60-day rules in section 3.

## 6. How the sweep and the alerts run

Both are scheduled tasks set from the main channel; each wakes the build thread, which runs them as the data steward in the agentic loop (CLAUDE.md).

**Weekly card sweep, Mondays at 6:33 AM Toronto.**
1. Find the work: run `supabase/queries/card-sweep.sql` for what Anna holds, oldest check first.
2. Do it: read every card's `source_url` in one Firecrawl batch (`firecrawl_job_create` with scrape operations, main content only). Compare the annual fee, earn rates and caps, foreign fee, minimum income, welcome offer and end date with the baseline.
3. Check it: a change counts only when the issuer's own page shows it. Write each change into a dated SQL file in `supabase/data/` with a `card_data_changes` row, set `checked_on` to the sweep date for every card read (changed or not), and have security review the file before it runs.
4. Remember it: one pull request for the sweep, STATUS log line, task update. A page that won't load is retried once; after that the card keeps its old date, so the 60-day rule eventually flags it.
5. Cost: about 105 credits a sweep at 32 cards, about 450 a month.

**Welcome-offer alerts, Thursdays at 6:33 AM Toronto.**
The same steps for cards that have a welcome offer, read with Firecrawl's change tracking so only pages that changed since the last read are compared in detail. About 15 credits a run. A changed offer is updated the same day, so offers are never more than about 3 days behind.

**Monthly new-client offers sweep (idea 56; the main chat sets the routine).**
1. Find the work: every row in `public.bank_offers`, oldest `checked_on` first, plus each bank in `BANK_IDS` (`web/lib/accounts/banks.ts`) for offers Anna doesn't hold yet: chequing sign-up bonuses, savings rate boosts, card welcome boosts, brokerage and transfer bonuses, bundles.
2. Do it: read each offer on the institution's own terms or offer page only (its own domain or help centre), one Firecrawl scrape per page, main content only. An ad, a news story, a comparison site or a referral page is a pointer, never the source.
3. Check it: enter only what the terms state: what you get, eligibility, the cap and what it caps, the length, the first and last day a new client can join, the terms link, and the read date. An offer with no stated end date gets `ends_on` null; the app shows it only while it was read in the last 40 days, so every sweep sets `checked_on` on each offer read, changed or not. An offer whose window has closed is set `active = false` (or never loaded). New rows and changes go in a dated file in `supabase/data/`, reviewed by security before it runs.
4. Hide after the end date: the app already hides an offer the day after `ends_on` (Toronto's date, `activeOffers` in `web/lib/accounts/offers.ts`), so a lapsed offer never shows even before the sweep marks it inactive.
5. Remember it: one pull request, a `docs/SOURCES.md` row per offer, a STATUS log line. Cost: about one credit per page read.

Nothing in any of these runs is published, sent or paid for; a refresh with nobody there opens the pull request and the merge waits for the next turn that allows it.

## 7. Calendar re-checks done

- **Dec 22, 2026, year-end check before Jan 1, 2027 (data steward):** about 32 Firecrawl page reads. Confirmed every 2027 tax figure (CRA indexation page, T4127 124th edition, CPP, CPP2 and EI pages, Revenu Québec 2027 changes, Québec Finance 2027 parameters), the 2026 figures, the 2027 TFSA, RRSP and FHSA limits and the RRSP deadline, and the benefit figures first read Dec 14. Corrected one: the 2027 Québec work premium ($1,207.33 to $1,244.91, threshold $12,808 to $13,132). Not yet published, so carried or worked out: 2026 NB428 and AB428 medical thresholds, 2027 medical thresholds for Ontario, Saskatchewan and NL. The CRA CWB page's tables didn't come through the reader; its 2025 amounts were confirmed on the CRA indexation page. Next: in January, read the 2026 NB428 and AB428 and each province's 2027 amounts.
