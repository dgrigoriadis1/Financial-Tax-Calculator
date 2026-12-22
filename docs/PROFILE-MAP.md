# Profile map: where every figure lives

Backlog item 28. Dimitri, Dec 21, 2026: "everything is interconnected to one central source of truth, meaning numbers that are automatically pulled by API or by manual entry, all pulled back to one living financial profile".

The rule: a figure a person types, or a connection pulls, is kept once, in the shared profile (`web/lib/profile/`, read and written with `useProfile()`). It is stored in this browser (`anna_profile_v1`) when signed out and in `profiles.details` when signed in. Every tool reads it from there. `web/tests/one-profile.test.ts` fails if code adds a new browser key, cookie, table write or database function outside the allowed list below.

Audit of Dec 21, 2026. "Profile" means a field of the shared profile.

## Tools and pages

| Tool or page | Input | Where stored | Action taken |
| --- | --- | --- | --- |
| Money check `/check` | province, income, RRSP, monthly spending, current card, idle cash | Profile | Already in the profile |
| Tax calculator `/tools/tax-calculator` | province, employment income, RRSP | Profile (`province`, `income`, `rrsp`) | Already in the profile |
| Tax calculator | tax year, tax withheld, CPP/QPP, EI, QPIP, dues, self-employment, investment income, deductions, provincial credits | Was component state only (lost on reload) | **Moved** to profile `taxReturn`. Investment income left at 0 there is read from the net worth accounts, so it isn't typed twice |
| Tax calculator, "Save" | named estimate with its result | `tax_scenarios` table | Kept separate: a snapshot the person chose to save, with its result, listed on `/account`. The live figures are in the profile |
| Card optimizer `/tools/credit-cards` | spending, current card, travel, income | Profile | Already in the profile |
| Card optimizer | ranking method, 12 or 24 months, point value | Component state | Kept: how to view the results, not the person's money |
| Savings room `/tools/savings-room` | province, income, RRSP, RRSP/TFSA/FHSA room | Profile | Already in the profile |
| Savings room | year turned 18 | Was component state only | **Moved** to profile `turned18` |
| Account guard (savings room) | TFSA, RRSP, FHSA in and out, RESP per child | Profile (`guard`) | Already in the profile |
| Account guard | "what if I put in" amount and account | Component state | Kept: a what-if, not a fact about the person |
| Benefits check `/tools/benefits` | province, income, household, home costs, dental coverage | Profile | Already in the profile |
| Student loan check | monthly payment | Profile (`studentLoanPayment`) | Already in the profile |
| Rate change `/tools/rate-change` | variable-rate debt | Profile (`variableDebt`) | Already in the profile |
| Next $1,000 `/tools/next-1000` | debts, budget | Profile | Already in the profile |
| What your brokerage costs `/tools/brokerage-cost` (Dec 22) | brokerage, cash left uninvested, the rate it earns; conversions, savings rate, fund and account fees | Profile (`brokerage`; `fx`, `idleCash.savingsRate` and `assets` shared with net worth and the money check) | New field in the profile; the rest is read where it already lives |
| Credit picture `/tools/credit-score` (Dec 22) | missed payments, oldest account, applications in 12 months, own score with source and date; cards and limits | Profile (`credit`; cards and limits in `debts`) | New fields in the profile; nothing kept elsewhere |
| Rainy day fund `/tools/rainy-day` (Dec 22, idea 42) | how the target is set (months, share of costs or of take-home pay, a set amount, specific costs ahead), weekly amount, the account it sits in (`heldIn`, a name from `assets`; saved then follows that account); saved so far and by when | Profile (`rainyDay`; saved, target and month in the goal of kind `emergency` in `goals`) | New field for the settings only. What's saved stays in the goal, so the budget, Your goals and the dashboard count it once. Costs and pay are read from `budget` and `spend` |
| Next $1,000 | the amount to place ($1,000 by default) | Component state | Kept: a what-if |
| Pension timing `/tools/pension-timing` | CPP at 65, years in Canada, other retirement income, age to plan to | Was component state only | **Moved** to profile `pensions` |
| Capital gains `/tools/capital-gains` | trade file | Never stored, by design | Kept: read in the browser and dropped (privacy) |
| Living budget `/budget` | pay, regular costs, planned costs, changes, check-in answers | Profile (`budget`) | Already in the profile |
| Reminders | weekly email, heads-up days | Profile (`reminders`) | Already in the profile |
| Statement upload `/budget/statement` | statement file | Never stored, by design | Kept: only the monthly totals the person applies go to profile `spend` |
| Notice of assessment `/tools/tax-notice` (Dec 22, idea 41) | notice PDF or its pasted text | Never stored, by design | Kept: read in the browser; the SIN, access code and account numbers are removed first; pasted text is cleared once read |
| Notice of assessment | RRSP deduction limit, unused RRSP contributions | Profile (`rrspRoom`, `guard.rrspIn`) | Filled when the person presses Save; a figure they typed is replaced only if they pick the notice's |
| Notice of assessment | tax year, result, key summary lines, date used | Profile (`notice`) | New field in the profile: figures only |
| Statement upload | categories changed by merchant | Profile (`merchantCategories`) | Already in the profile |
| Shared budget `/budget/shared` | household costs, members, nicknames, invites | `households`, `household_members` tables | Kept separate: several people, each with their own row rules (RLS); not one person's profile |
| Signed-in profile freshness (Dec 22, backlog 35) | when this device last had the account's copy | This browser only (`anna_profile_checked`, written by `ProfileProvider`) | Kept: a time and the account id, no amounts; shown as "Last updated …" when the account can't be read |
| Shared budget, unsaved changes (Dec 22) | the shared items typed since the last Save | This browser only (`anna_shared_draft`, `lib/household/draft.ts`) | Kept: a draft of someone else's shared data, dropped once saved, discarded or access ends; offered back after a close or reload (docs/RESILIENCE.md cases 12 and 14) |
| Calendar feed | private feed token | `calendar_feeds` table | Kept separate: a secret link, not a figure |
| Net worth `/net-worth` | accounts, target mix, monthly history | Profile (`assets`, `targetMix`, `worthHistory`) | Already in the profile |
| Net worth | "where new money goes" amount, a past month being typed | Component state | Kept: a what-if and a form draft |
| Household net worth | net worth shared with a shared budget | `household_members.shared_worth`, by the person's choice | Kept separate: a copy the person sends to others; worked out from the profile each time |
| Currency cost (net worth page) | yearly spending in other currencies, typical transfer, own fee | Was component state only | **Moved** to profile `fx` |
| Family `/family` | children, RESP | Profile (`household`, `guard.resp`) | Already in the profile |
| Parental leave `/family/leave` | start date, plan, who's on leave, weeks, employer top-up | Was component state only | **Moved** to profile `leave`. "Add the gap to my budget" still writes the planned cost to profile `budget` |
| Dashboard `/dashboard` | which stacks show and their order | Profile (`stacks`) | Already in the profile |
| Goals: first run `/start` and Your goals on `/budget` (Dec 21) | each goal's name, kind, cost, saved so far, month, pace, and its write-in in a few words (`note`, Dec 22, idea 29) | Profile (`goals`) | New field; the budget, paycheque split, dashboard plan and savings room read it. Profiles saved before it load with no goals |
| First run `/start` | what you want help with, stacks to start | Profile (`stacks`); the answers themselves aren't kept | Only the stacks they start are saved |
| First run `/start` setup questions (Dec 21, step 3 part 2; Dec 22 change) | pays with a credit card, rents or owns (`setup.housing`: rent, mortgage, owned, family), investments or a work pension, shares costs | Profile (`setup`) | The dashboard's suggestions read it. `setup.housing` is new on Dec 22 and reads as unanswered for profiles saved before it (`parseSetup`). "Who lives with you" (`setup.family`) is no longer asked; old answers still read, and otherwise it comes from `household`, which Benefits and Family edit |
| Setup part 2, Home card and `/settings` (Dec 22) | what you want from Anna, how far ahead you plan, what's next and its cost, pace, done or put off | Profile (`aims`); a goal picked there goes to `goals`, the pace to each goal, the stack order to `stacks` | New field. The internal profile the answers point to is never stored: it's worked out from `aims` when the stacks are ordered |
| Quick tour after setup, Home and `/settings` (Dec 22, idea 33) | whether the four-tip tour is waiting or was seen | Profile (`tour`: `""`, `"due"`, `"seen"`) | New field, so the tour shows once on every device when signed in. Not a figure; nothing else is stored |
| One quick question on rate change, family, feedback, capital gains (Dec 22) | the answer picked | Not kept; capital gains' Yes sets profile `setup.invest` | The other answers only point to the page that adds the figure to the profile |
| First run `/start` | salary and province on the first look | Profile (`income`, `province`) | Same fields every tool reads |
| Profile `/profile`, summary `/summary`, data export `/data` | everything above | Profile | Read only; export now also lists tax slip, pension and currency figures |
| Connections `/connections` | accounts, debts, purchases from a provider | Not stored: the page shows a made-up sample | No real provider yet (Dimitri's pick, `docs/COMPLIANCE.md` gap 8). Added `connectionChange` in `lib/connections/engine.ts`: a real connection writes accounts and debts into the profile (same account gets the new balance and keeps what the person typed); purchases go through the statement sorter into `spend`. What it writes carries `linked` (the account and when it was read), so the figure's source line says "From <account>, linked, updated <date>"; typing over it makes it the person's own again |
| "Was this useful?" | the answer | `check_counts` table, only if counts are on | Kept separate: anonymous counts, no amounts. The on/off choice is in the profile (`countChecks`) |
| Feedback `/feedback` | message | `feedback` table | Kept separate: not a figure |

## Not profile data (allowed elsewhere)

| Where | What | Why it stays out of the profile |
| --- | --- | --- |
| Browser key `anna-look`, `anna-look-device`, `anna-style`, `anna-look-custom` | look and colours | Appearance, not money; read before the page paints |
| Browser key `anna-hide-amounts` | hide-amounts switch | A screen setting for this device |
| Browser key `anna_profile_unsaved` | the signed-in account's id, while this device holds profile changes that account hasn't saved yet | A flag, not a figure: the next visit sends those changes up instead of taking the older account copy (`lib/profile/sync.ts`) |
| Session key `anna-counted` | tools already counted this visit | Stops double counting; no amounts |
| Cookies | language, sign-in session, shared-budget invite while signing in | Not figures |
| `audit_events` table | account security log | Security record |
| `request_slots` table, through `take_request_slot` | a hash of the visitor's address and which form, under an hour | Abuse limit on sign-in, feedback and counts; nothing about money |

No tool had its own browser key for money figures, so there was nothing to migrate. Profiles saved before this change load as before: each new field has a default (`.catch`), tested in `web/tests/profile.test.ts`.
