# What's in the preview, and where

The private preview runs the newest branch in review. Open it while signed in
to Vercel. Every pull request also gets its own preview link, posted on the
pull request by Vercel. Keep this file current whenever a page or feature
changes, so anyone asking "what does this part do?" gets the right answer.

Preview (newest branch): https://anna-git-anna-foundation-dimitrios-projects1.vercel.app

| Page | Path | What you can do | State |
| --- | --- | --- | --- |
| Home | `/` | Read what Anna is; go to the tax calculator or sign in | Works |
| Tax calculator | `/tools/tax-calculator` | Pick a province, enter income, deductions and credits, see federal and provincial tax, refund or balance owing, effective and marginal rates | Works. Basic personal amount fix in review; 2025 provincial figures being audited |
| Sign in | `/sign-in` | Get an emailed sign-in link | Needs the Supabase redirect setting before links work on the preview |
| Your account | `/account` | See saved tax estimates and delete them | Works once signed in |
| Language switch | Header, every page | Switch between English and French | Works |
| Footer | Every page | "Not financial advice" notice | Works |

Not built yet: credit card optimizer, feedback form.
