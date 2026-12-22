# What's in the preview, and where

The private preview runs the newest branch in review. Open it while signed in
to Vercel. Every pull request also gets its own preview link, posted on the
pull request by Vercel. Keep this file current whenever a page or feature
changes, so anyone asking "what does this part do?" gets the right answer.

Preview of main (everything merged): https://anna-git-main-dimitrios-projects1.vercel.app

| Page | Path | What you can do | State |
| --- | --- | --- | --- |
| Home | `/` | Leads with the free money check; links to the dashboard, each tool and sign in | Works |
| Dashboard | `/dashboard` | One page that pulls every tool together: "Anna found $X a year" (the money check's total), pay per payday, this month's left over and next set-aside, savings room, and a dated "coming up" list (bills, planned expenses, RRSP and FHSA deadlines, TFSA increase), each linking to its tool; plus what's left to fill in | Works |
| Your details | `/profile` | See what you've told Anna once (province, salary, RRSP plan, card spending, your card, budget summary, savings room, household), each with a link to its tool; turn anonymous check counts on or off; clear it. Saved to your account when signed in. Every tool fills in from it and saves changes to it | Works |
| Settings | `/settings` | Every setting in one place, one card each: your details, display (the look), account (or sign in), connections and your data. The top bar's Settings link opens it | Works |
| Money check | `/check` | Enter province, salary, RRSP amount, monthly card spending and your card; see "Anna found $X a year", with each part (card gap, RRSP refund) opening to its math and source. Under the result (here and on the tax, card and benefits tools): "Was this useful?" Yes / No, and an opt-in to count checks anonymously | Works |
| Living budget | `/budget` | For the self-employed: business income, the share of each payment to set aside for tax, and steady monthly pay. Quick check-ins on costs due in the last two weeks (yes, or the real amount, which updates later months), pay after tax per payday (from the tax engine, with the math), regular costs (rent, phone, yearly insurance, lunches out), everyday spending shared with the card optimizer, things to plan for (gifts, birthdays, trips) spread over the paydays before them, "something changing?" (raise, new rent) that updates every later month, the next 60 days, a 12-month table, and a paycheque split (bills, Coming up, everyday, the rest to the account you pick) to set up as automatic transfers yourself, and (signed in) a private calendar link that puts Coming up and RRSP, TFSA and FHSA dates in your own calendar | Works; calendar apps can fetch the link only once the site is public |
| Shared budget | `/budget/shared` | Signed in: start a shared budget, make a one-time invite link to copy and send yourself, add shared costs and plans at their full amount, split equally or by percent, see your share (which then counts in your own budget, dashboard and savings room), leave. The invite link opens `/budget/shared/join`, which asks the other person to sign in, then join | Works; needs two accounts to try |
| Statement upload | `/budget/statement` | Add a CSV, OFX or QFX export from your bank or card; Anna sorts it by merchant into categories (fix any with a picker) and gives monthly averages you can use as your everyday spending. The file stays in the browser | Works |
| Reminders | `/budget` (bottom) | Turn on a weekly "what's coming" email and a heads-up before each bill; see a preview of this week's email. Sending is off for now | Works, no emails sent |
| Savings room | `/tools/savings-room` | Enter RRSP, TFSA and FHSA room; see the next deadline for each (RRSP March 1, 2027; FHSA December 31), the tax back from a contribution, the TFSA increase on January 1, and how much of it the budget can cover by the deadline. Works out TFSA room for someone who never contributed. Limits and dates from the CRA with links | Works |
| Benefits check | `/tools/benefits` | Enter province, income and household (partner, partner's income, children by age); see the government benefits and credits you may qualify for (Canada Groceries and Essentials Benefit, Canada workers benefit, Québec solidarity credit and work premium, Manitoba renters credit, and in Ontario the energy and property tax credit and sales tax credit, worked out from optional 2025 rent or property tax), each with its amount, official page and check date. Adds the Canada child benefit for families; for families, amounts Anna doesn't have yet point to the official page. Assumes everyone is under 64 | Works |
| Rate change cost | `/tools/rate-change` | Enter what you owe on a variable mortgage or line of credit; see the latest Bank of Canada change, the prime rate, and the extra interest a year, with sources. Also a dashboard card | Works |
| Where your next $1,000 goes | `/tools/next-1000` | The same amount in an RRSP, FHSA (when there is FHSA room), TFSA or on a card or loan, with tax back, the change in benefits and interest saved over the next year; room checks; "over time" line for each. Also a dashboard tile and a money check card | Works |
| Tax calculator | `/tools/tax-calculator` | Pick the tax year (2026, the return filed in spring 2027, or 2025) and province, enter income, deductions and credits, see federal and provincial tax, refund or balance owing, effective and marginal rates | Works, with 2026 and 2025 figures |
| Sign in | `/sign-in` | Get an emailed sign-in link | Redirect setting added by Dimitri Dec 14; not yet tested end to end |
| Your account | `/account` | See saved tax estimates and delete them | Works once signed in |
| Language switch | Header, every page | Switch between English and French | Works |
| Footer | Every page | "Not financial advice" notice and a Send feedback link | Works |
| Feedback | `/feedback` | Send a message to Dimitri (stored privately; nobody can read it back through the app) | Works |
| Credit card optimizer | `/tools/credit-cards` | Enter monthly spending, income, travel habits and the card you use; see the yearly gap to the best card and verified cards ranked by value after fees, with source and check date | Works; 27 verified cards (Dec 18) |

