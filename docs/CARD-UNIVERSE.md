# Card universe: what Anna covers and what's missing

**Last checked:** December 21, 2026 (ten-card batch), and December 18, 2026 for the rest, reading each issuer's own page with Firecrawl. Updated after every card batch.

The universe is the 12 cards verified before Dec 18 plus the 28 cards of the original optimizer (`/mnt/project-files/anna-source`, overlapping on 5), plus ten widely held cards read Dec 21. 32 are loaded; the ten Dec 21 cards are in `supabase/data/2026-12-21-more-cards.sql`, checked in a rolled-back transaction and waiting for the security review before they run. Point values and their research: `docs/POINT-VALUES.md`.

## Status of every card

| Card | Status | Why / next step |
| --- | --- | --- |
| Amex Cobalt, Amex SimplyCash Preferred | Loaded (Dec 14) | Can't be rechecked: Amex's site is closed to the team's tools. Stays as last verified |
| Amex Gold Rewards, Amex Platinum, Amex Marriott Bonvoy | Not loaded | Same: Amex site closed to the team's tools |
| BMO CashBack, CIBC Dividend VI, Desjardins Cash Back WE, Desjardins Cash Back Visa, RBC Cash Back, Scotia Momentum VI, Simplii Cash Back, Tangerine Money-Back, Tangerine World, TD Cash Back VI | Loaded, checked Dec 18 | TD and Scotia welcome bonuses corrected |
| Rogers Red World Elite, RBC Cash Back Preferred WE, RBC Avion VI, RBC ION+ | Added Dec 18 | Conversion fee on the three RBC cards to confirm (2.5% used) |
| National Bank World Elite | Added Dec 18 | 0.83 cents a point (issuer); counted at the after-cap 2 points on groceries and dining |
| Desjardins Odyssey World Elite | Added Dec 18 | BONUSDOLLARS = $1, counted as cash back |
| Scotia Passport VI+, Scotia Gold Amex | Added Dec 18 | Scene+ at 1 cent (issuer); no foreign transaction fee |
| CIBC Aventura VI, BMO eclipse VI, BMO Blue Rewards World Elite, MBNA Rewards WE | Added Dec 18 | Aventura 1 cent (low end), BMO 0.667 and MBNA 1 cent (issuers). BMO welcome offers not counted (conditions not on the pages) |
| TD Aeroplan VI, TD Aeroplan Visa Platinum | Added Dec 18 | Aeroplan at 1 cent, the low end of Dimitri's 1 to 1.5 cent range. The Platinum card has an $89 fee (the original optimizer listed it as no-fee) |
| Desjardins Odyssey Gold Visa, Odyssey Visa Infinite Privilege | Added Dec 18 | Gold: one shared $6,000 cap for restaurants and pre-authorized payments (cautious reading). Privilege: $395 counted (members pay $295). Conversion fee not on either page, 2.5% used |
| National Bank Allure, National Bank Syncro | Read, held | Allure's page gives both 1 point per $2 and up to 1% cash back; Syncro is a low-interest card with no rewards (future "lowest interest" view) |
| National Bank ECHO Cashback, National Bank Platinum, Desjardins Bonus Visa | Added Dec 18 | ECHO: 1.5% gas, groceries, online, no cap shown. Platinum: counted at 1.5 points on groceries and dining (2 only on the first $1,000 a month). Bonus Visa: BONUSDOLLARS = $1; one shared $3,600 cap, as for the Cash Back Visa |
| Brim World Elite | Added Dec 18 | 1 point per $1 at 1 cent; page shows both 1.5% and 0% foreign fees, 1.5% used |
| PC Financial World Elite | Read, held | 30 points per $1 only at Loblaw-family stores; needs store-level categories |
| CIBC Costco Mastercard | Read, held | Needs a Costco membership; needs a membership field |
| Neo World Elite | Read, held | Rates depend on partner stores; base rate to confirm |
| Scotia Value Visa | Not added | Low-interest card with no rewards; belongs in a future "lowest interest" view, not the rewards optimizer |
| HSBC World Elite | Retired | HSBC Canada's clients moved to RBC in 2024 (RBC's migrated clients page) |
| CIBC Dividend Visa, CIBC Aeroplan Visa Infinite, CIBC Aeroplan Visa | Read Dec 21, ready to load | Aeroplan VI fee goes from $139 to $159 on Jan 12, 2027 (on CIBC's page): update that day. Aeroplan bonus caps ($80,000 and $40,000) counted on groceries and gas together, as for TD's Aeroplan cards |
| BMO CashBack World Elite | Read Dec 21, ready to load | Per-statement limits $500 groceries, $300 transit, $300 gas, $500 bills (bills counted as utilities only). Welcome offer not counted (spend tiers not on the page) |
| TD Cash Back Visa, Scotia Momentum No-Fee Visa, Scotiabank Scene+ Visa, RBC ION Visa | Read Dec 21, ready to load | TD: $5,000 a year per 1% category. Momentum No-Fee: one shared $15,000 limit; welcome counted as the $80 bonus part only. Scene+ store-specific 2x not counted |
| MBNA Rewards Platinum Plus, Rogers Red Mastercard | Read Dec 21, ready to load | MBNA: new program row at 0.5 cents (cash, 200 points = $1), 1 cent for travel. Rogers: 1% without a Rogers service, as for Red World Elite |

## Foreign transaction fees (checked Dec 18 and 19)

Every figure below is already what Anna uses; nothing changed in the data.

| Issuer | Fee | Source |
| --- | --- | --- |
| BMO (eclipse VI, Blue Rewards WE, CashBack) | 2.5% | [BMO's fee sheet](https://www.bmo.com/pdf/PDF_MC%207613%20COB_insert_E.pdf), valid as of Nov 2, 2026. Only eclipse Visa Infinite Privilege is 0% (not loaded). The same sheet confirms the $120 and $150 annual fees |
| National Bank (all its cards) | 2.5% | [National Bank help centre](https://www.nbc.ca/personal/help-centre/credit-card/fees-rates-limits/fees-foreign-currency-credit-card.html) |
| TD Cash Back VI, TD Aeroplan VI | 2.5% | TD's application forms: [Cash Back VI](https://www.td.com/content/dam/tdct/document/pdf/personal-banking/cbi-roc-en.pdf), [Aeroplan VI](https://www.td.com/content/dam/tdct/document/pdf/personal-banking/aeroplan-roc-en.pdf). TD Aeroplan Platinum still to confirm |
| Desjardins Cash Back Visa | 2.5% | Desjardins contract effective Oct 19, 2026 (loaded in PR 80) |
| RBC Avion VI | 2.5% | [RBC Avion information box](https://www.rbcroyalbank.com/cards/cardapp/_assets-custom/pdf/avion_p.pdf), read Dec 19 |
| CIBC (all its cards, Dividend VI and Aventura VI included) | 2.5% | [CIBC summary of annual interest rates and fees](https://www.cibc.com/content/dam/cibc-public-assets/personal-banking/credit-cards/documents/cibc-creditcard-annual-interest-rate-fees-11995-en.pdf), read Dec 19 |
| Desjardins Odyssey WE, Odyssey Gold, Odyssey VIP | 2.5% | [Odyssey WE information form](https://www.desjardins.com/content/dam/pdf/en/personal/credit-cards/EI-Form-OWE_A.pdf); Gold and VIP from [Desjardins' travel FAQ](https://www.desjardins.com/en/credit-cards/faq/travel.html), which gives 2.5% for its cards generally. Read Dec 19 |
| RBC ION+ | 2.5% | [RBC ION+ co-applicant form](https://www.rbcroyalbank.com/credit-cards/travel/ion-plus/co-app-ion-plus-en.pdf): 2.5% over RBC's benchmark rate, read Dec 19 |
| Rogers Red WE | 2.5% | [Rogers Bank card page](https://www.rogersbank.com/en/rogers_red_worldelite_mastercard_details) (0% only for Red World Legend, not loaded), read Dec 19 |
| Still to confirm (2.5% used) | | RBC Cash Back, Cash Back Preferred WE (no fee sheet found on rbcroyalbank.com, Dec 19); MBNA Rewards WE (only the Amazon.ca card's sheet found, 2.5%); TD Aeroplan Platinum (its cardholder agreement is a long PDF, next to read). Dec 21 batch: TD Cash Back Visa, Scotia Momentum No-Fee, Scene+ Visa, RBC ION Visa, MBNA Rewards Platinum Plus (pages don't state it). Rogers Red Mastercard's 2.5% is stated on its page; CIBC and BMO cards follow their fee sheets above |

## Gaps, ranked (what to add first)

1. **Done Dec 18: point values.** All the big programs now have a value with its source (`docs/POINT-VALUES.md`). Next: a range view for travel programs, if Dimitri wants it.
2. **Québec issuers.** Dec 18: National Bank has three cards (World Elite, Platinum, ECHO Cashback) and Desjardins six (Cash Back Visa, Cash Back WE, Bonus Visa, Odyssey Gold, Odyssey WE, Odyssey Visa Infinite Privilege). Next: Laurentian Bank and Québec credit unions.
3. **Card types missing entirely.** Student cards, secured cards (for building credit), U.S. dollar cards, low-interest cards and business cards. Student and secured cards serve the people Anna most wants to help first.
4. **Data fields the optimizer can't hold yet.** A membership cost (Costco, Amazon Prime), store-specific earn (PC Optimum at Loblaw stores, Rogers purchases), tiered or monthly-threshold earn (National Bank), U.S. dollar earn (first-year fee rebates done Dec 18), and Québec-specific fees (Amex charges less in Québec).
5. **Issuers not covered at all.** Read Dec 18: Canadian Tire's Triangle Mastercard (1.5% on groceries up to $12,000 a year, 4% at Canadian Tire stores; base rate not on the page, and CT Money only spends at Canadian Tire stores) and Home Trust's Secured Visa (no rewards; $0 at 19.99% or $59 at 14.90%), both held for a store-only rewards field and a credit-building view. Canadian Tire Triangle, Home Trust, KOHO and other fintech cards, Walmart Rewards, Amazon.ca Mastercard (MBNA), Laurentian, ATB, Vancity and credit unions.
6. **Amex.** Five cards depend on Amex's site, which the team's tools can't open; Dimitri could check them in his own browser if he wants them current.

## How a card gets in

Every field from the issuer's own page or disclosure, read the same day, with the link and date in `supabase/data/<date>-*.sql` and a row in `card_data_changes`. Point values only from an issuer's stated redemption rate; when there isn't one, the card waits.
