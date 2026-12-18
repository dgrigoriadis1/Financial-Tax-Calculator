# What a point is worth: Anna's values and the research behind them

**Last checked:** December 18, 2026. Asked for by Dimitri (Dec 18, 2026): "The official figure is 1 to 1.5 cents a point based on opportunities and what exists … find the research to prove it".

## The rule Anna follows

1. Use the issuer's own stated redemption rate when it publishes one (for example "100 points = $1").
2. When it doesn't, use the low end of the published range, so Anna never overstates what a card earns.
3. Record the source and the date for every value (`reward_programs.value_basis`).

## The research

Sources: each issuer's own page (read Dec 18, 2026) and Milesopedia's "Points and miles values in Canada" (values updated Nov 3, 2026, https://milesopedia.com/en/points-miles-value-canada/). Milesopedia is a published reference, not an issuer, so Anna uses it only where an issuer states no rate.

| Program | Issuer's stated rate | Milesopedia range (low to reference) | Anna uses |
| --- | --- | --- | --- |
| Aeroplan | None | 1.5 (economy flight) to 2.0, up to 2.8 in first class | 1.0 (Dimitri's 1 to 1.5 range, low end) |
| RBC Avion (Avion Elite) | 100 points = $1 for travel | 1.0 (bookings) to 1.7 | 1.0 |
| RBC Avion (ION) | 14,000 points = $100 in gift cards | 0.7 (gift cards) | 0.714 |
| Amex Membership Rewards | 1,000 points = $10 | 1.0 (statement credit) to 1.7 | 1.0 |
| CIBC Aventura | None (airline chart only) | 1.0 (bookings) to 2.3 (chart) | 1.0 |
| Scene+ | 100 points = $1 | 0.8 (statement credit) to 1.0 | 1.0 |
| MBNA Rewards | 100 points = $1 for travel | 0.83 (cash) to 1.0 | 1.0 |
| National Bank À la carte | 10,000 points = $83 in travel | 0.83 to 1.0 | 0.83 |
| BMO Rewards and Blue Rewards | 150 points = $1 for travel | 0.67 | 0.667 |
| TD Rewards | Not loaded yet | 0.25 to 0.5 | |
| PC Optimum | Not loaded yet | 0.1 | |
| Desjardins BONUSDOLLARS | 1 BONUSDOLLAR = $1 | $1 | Counted as cash back |

## What it shows

- **Travel and transfer programs** (Aeroplan, Avion, Amex Membership Rewards, Aventura) are worth 1 to 1.5 cents or more when points go to flights, as Dimitri said; the references put them at 1.7 to 2 cents.
- **Fixed-value bank programs** (Scene+, MBNA, National Bank, BMO, TD Rewards, PC Optimum) are capped by the issuer's own rate, from 1 cent down to 0.1 cent. For these, 1 to 1.5 cents would overstate what a person gets.

So the 1 to 1.5 cent range holds for the travel programs, and Anna uses its low end there; for the fixed-value programs, the issuer's own rate wins.

## The range in the optimizer (Dimitri, Dec 18, 2026: "Show the range")

The card optimizer asks "How do you use travel points?". The default, bookings, credits or gift cards, values every program at its base value above. Choosing flights values Aeroplan, RBC Avion (Avion Elite), CIBC Aventura and Amex Membership Rewards at 1.5 cents (`reward_programs.cents_per_point_high`); fixed-value programs don't change. The money check and the card gap keep the cautious base value.
