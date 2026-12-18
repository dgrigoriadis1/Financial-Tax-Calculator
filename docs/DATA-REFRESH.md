# Keeping Anna's data current: draft plan

**Status:** draft for Dimitri's review (asked for Dec 18, 2026: "come up with a plan for refreshing data so it's up to date when people use it but data changes"). Nothing here runs until he agrees.

## 1. What Anna holds, and how often it changes

| Data set | Where | How often it changes | Official source |
| --- | --- | --- | --- |
| Card welcome offers | `cards.welcome_*` | Every few weeks (most have end dates) | Issuer's card page |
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
- Welcome offers with an end date already stop counting the day after they end. Add: an offer with no end date that hasn't been rechecked in 30 days stops counting until it's checked again.
- A card not rechecked in 60 days shows a "being rechecked" note and drops out of the money check (it stays visible in the optimizer, marked).
- Tax figures: the calculator already says which tax year it uses; in January, show next year's figures only once CRA and Revenu Québec publish them.

## 4. Who does it and what it costs

- Data steward: weekly sweep and change alerts; lead: calendar re-checks; tester: checks each refresh against its source; security: reviews each SQL file.
- Cost: Firecrawl stays within its free plan (about 400 to 500 credits a month at today's card count). If the card list grows past about 60 cards, the weekly sweep would pass the free plan; at that point the options are a two-week rhythm for stable cards or a paid plan, which is Dimitri's call.

## 5. Decisions for Dimitri

1. Start the weekly card sweep (one routine, free plan).
2. Turn on change alerts for welcome offers.
3. The 30-day and 60-day staleness rules in section 3.
