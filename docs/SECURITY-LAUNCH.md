# Security launch list (20 items)

From Dimitri, Dec 21, 2026, on a reel listing security items for apps built with AI: "And important list of security items, what do we have and not have". Status as checked in the code on Dec 21, 2026. The back end and security role keeps this current; every item is done or has a reason before Anna goes public.

| # | Item | Status Dec 21 | Where |
| --- | --- | --- | --- |
| 1 | No API keys in front-end code | Have | Only the Supabase publishable key reaches the browser (CLAUDE.md security rules) |
| 2 | Secrets in environment variables, `.env` ignored by git | Have | `web/.gitignore`; CI scans every push for secrets |
| 3 | Row-level security on | Have | Every table; `scripts/check-rls.mjs` in CI |
| 4 | Service role key never reaches the browser | Have | Not used in the app at all |
| 5 | Sign-in checked on the server for every route | Have | Server actions check the user (security checklist) |
| 6 | People see only their own data | Have | RLS policies on `auth.uid()`; tested in `supabase/tests/` |
| 7 | Every input validated on the server | Have | zod on every server action |
| 8 | Parameterized queries | Have | supabase-js and database functions only; no SQL built from text |
| 9 | User content made safe before display | Have | React escapes text; the only raw HTML is Anna's own theme style and script in `layout.tsx` |
| 10 | Rate limits on sign-in, forms and AI | Have (Dec 21) | Database triggers cap the feedback form (30 per 10 minutes overall, 5 per person) and check counts (20,000 a day), so direct calls with the public key are limited too (`supabase/migrations/20261221120000_insert_rate_limits.sql`, test in `supabase/tests/insert-rate-limits.sql`). Sign-in emails use Supabase's own limits, and the sign-in page shows a calm message when Supabase says to wait. Shared-budget invites were already capped. Any AI endpoint gets its own cap before it ships |
| 11 | Spending caps on paid APIs | Not needed yet | No paid APIs; Vercel and Firecrawl on free plans. Required before any paid service |
| 12 | CORS locked to Anna's domain | Not needed yet | No cross-site API; the one route (calendar feed) needs a secret link |
| 13 | HTTPS and security headers | Have | HSTS, CSP, frame and referrer headers in `web/next.config.ts` |
| 14 | Bot protection on public forms | Have (Dec 21) | Hidden "website" field on the feedback form and on sign-in: a bot that fills it gets a normal answer and nothing is saved or sent. A challenge such as Cloudflare Turnstile needs a new account, so it waits for Dimitri's yes if bots get past this |
| 15 | File uploads limited by type and size | Have | Statement and gains files: type and size checked, read in the browser, never uploaded |
| 16 | No raw errors shown to people | Have | `error.tsx`, `global-error.tsx`, `not-found.tsx`; no personal data in messages (`docs/RESILIENCE.md`) |
| 17 | Dependencies kept up to date | Have | Dependabot, `npm audit` and CodeQL in CI |
| 18 | Webhooks signature-checked | Not needed yet | No webhooks. Required for any future one |
| 19 | Two-step sign-in on GitHub, Vercel, Supabase and the domain | Dimitri's step | His accounts; before Anna goes public |
| 20 | Backups and traffic alerts | Plan written (Dec 21) | See "Backups and alerts" below. The database's shape is already safe in `supabase/migrations/`; people's data has no backup until Dimitri picks an option before going public |

Backlog item 26 closed the "Add" rows on Dec 21. Anything that needs a new service account or costs money waits for Dimitri's yes.

## Backups and alerts

Checked Dec 21, 2026 against Supabase's backups page (https://supabase.com/docs/guides/platform/backups): Supabase backs up Pro, Team and Enterprise projects daily (Pro keeps 7 days). Free projects get no automatic backup; Supabase recommends a regular `supabase db dump` kept somewhere else.

- **What is safe today:** every table, policy and function is rebuilt from `supabase/migrations/` in git. Card data and tax figures live in the repo too.
- **What is not:** people's own saved data (budgets, goals, notes). Fine while only Dimitri and testers use Anna; not fine once real people sign up.
- **Options before going public (Dimitri picks):**
  1. Supabase Pro, about $25 USD a month: daily backups kept 7 days, restore from the dashboard. Simplest.
  2. Free: a weekly `supabase db dump`, encrypted, kept in private storage Dimitri owns. Needs a database password saved as a secret and a private place to keep the file. Never in this public repo or its Actions files, because those are public.
- **Alerts (free, in place or ready):** Supabase emails the owner when the project nears a free-plan limit; CI reports failed builds and deploys; `error.tsx` keeps crashes from showing raw errors. Still to add: a daily health check that opens a GitHub issue if the live site or database stops answering, and a weekly look at Supabase's logs for spikes in refused inserts (the rate-limit triggers say "feedback rate limit" or "check counts rate limit").

## Payments (for later)

From Dimitri, Dec 21, 2026: "Ana will have payments one day so I would add anything payment related for security here and what we've seen in the past". Anna takes no money today. Everything here is required before the first paid feature, and the security role checks each line before that pull request merges. Starting a payment provider account is Dimitri's step and needs his yes.

| # | Rule | Where it came from |
| --- | --- | --- |
| P1 | Never see or store card numbers. Use a provider's hosted checkout (such as Stripe Checkout) so card details go straight to the provider | Standard practice (PCI); item 1 |
| P2 | The server sets every price and amount; never trust an amount, plan or discount sent from the browser | Item 7, server-side validation |
| P3 | A payment counts only when the provider's signed webhook says so, checked on the server. Check the signature, reject old or replayed events, and handle each event id once | Item 18, webhook signatures |
| P4 | Never charge twice: one idempotency key per checkout, the pay button locked while it runs, and a second tap returns the first result | `docs/RESILIENCE.md` case 6 |
| P5 | Lost signal right after paying: show the payment's real status from the server when the person comes back, never "failed" by guess, and never ask them to pay again until the provider says it did not go through | `docs/RESILIENCE.md` case 11 |
| P6 | Provider secret keys only in server environment variables; only the publishable key in the browser; separate test and live keys | Items 1, 2 and 4 |
| P7 | Rate limits and bot protection on checkout and on any coupon or refund request | Items 10 and 14 |
| P8 | Spending caps and alerts on the provider account, plus an alert on unusual refunds or disputes | Item 11 |
| P9 | Two-step sign-in on the payment provider account, and on the email that owns it | Item 19 |
| P10 | A record of every payment, refund and dispute (who, when, amount, provider id), kept for the time the law requires, with no card details | Item 20; Law 25 records |
| P11 | Refunds and cancellations only by the account owner or Dimitri, checked on the server, and easy to find (cancel as easy as sign-up) | Item 5; consumer rules |
| P12 | Payment errors in plain words with no provider codes or personal data shown | Item 16 |
| P13 | Taxes on sales (GST, QST, HST) worked out by the provider or checked against CRA and Revenu Québec, with link and date | CLAUDE.md official sources rule |

