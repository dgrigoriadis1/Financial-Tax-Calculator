# Capital gains tracker

Page: `/tools/capital-gains`. Engine: `web/lib/gains/engine.ts`. Tests: `web/tests/gains.test.ts`.

The person loads a brokerage trade history (CSV). It is read in the browser and never sent or saved.
Anna works out the adjusted cost base (ACB) per symbol with CRA's average cost method, the gain or loss
on each sale, yearly totals and the taxable half.

## Rules and sources (checked 2026-12-19)

| Rule | Source |
| --- | --- |
| Average cost of identical properties, commissions in the cost; reinvested distributions add to ACB; return of capital lowers it, below zero is a gain | [CRA, special rules and other transactions](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12700-capital-gains/special-rules-other-transactions.html) |
| Gain = proceeds − outlays and expenses − ACB | [CRA, line 12700](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12700-capital-gains.html) |
| Superficial loss: same property bought 30 days before or after and still held 30 days after | [CRA, capital losses](https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12700-capital-gains/capital-losses-deductions.html) |
| Inclusion rate of one-half | [CRA tax tip](https://www.canada.ca/en/revenue-agency/news/newsroom/tax-tips/tax-tips-2025/update-cra-administration-proposed-capital-gains-taxation-changes.html) |

Tests reproduce CRA's example 1 ($18.00, then $20.63 a share, no gain on the 2008 sale) and the last step of its mutual fund example ($18.38 a unit).

## Limits

- Superficial losses are flagged, not adjusted; affiliated persons' trades aren't seen.
- Trades in another currency are left out and counted; they need converting at each day's rate.
- Re-check the inclusion rate after each federal budget.
