# What's in the preview, and where

The private preview runs the newest branch in review. Open it while signed in
to Vercel. Every pull request also gets its own preview link, posted on the
pull request by Vercel. Keep this file current whenever a page or feature
changes, so anyone asking "what does this part do?" gets the right answer.

Preview of main (everything merged): https://anna-git-main-dimitrios-projects1.vercel.app
Preview of the money check, until it merges: https://anna-git-anna-money-check-dimitrios-projects1.vercel.app

| Page | Path | What you can do | State |
| --- | --- | --- | --- |
| Home | `/` | Leads with the free money check; links to each tool and to sign in | Works |
| Your details | `/profile` | See what you've told Anna once (province, salary, RRSP plan, card spending, your card); clear it from this browser. Every tool fills in from it and saves changes to it | In review |
| Money check | `/check` | Enter province, salary, RRSP amount, monthly card spending and your card; see "Anna found $X a year", with each part (card gap, RRSP refund) opening to its math and source | In review |
| Tax calculator | `/tools/tax-calculator` | Pick a province, enter income, deductions and credits, see federal and provincial tax, refund or balance owing, effective and marginal rates | Works, with 2025 figures |
| Sign in | `/sign-in` | Get an emailed sign-in link | Redirect setting added by Dimitri Dec 14; not yet tested end to end |
| Your account | `/account` | See saved tax estimates and delete them | Works once signed in |
| Language switch | Header, every page | Switch between English and French | Works |
| Footer | Every page | "Not financial advice" notice and a Send feedback link | Works |
| Feedback | `/feedback` | Send a message to Dimitri (stored privately; nobody can read it back through the app) | Works |
| Credit card optimizer | `/tools/credit-cards` | Enter monthly spending, income and travel habits; see verified cards ranked by value after fees, with source and check date | Works; 2 verified cards so far |

