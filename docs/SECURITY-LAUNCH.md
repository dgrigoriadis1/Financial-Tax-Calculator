# Security launch list (20 items)

From Dimitri, Dec 21, 2026, on a reel listing security items for apps built with AI: "And important list of security items, what do we have and not have". Status as checked in the code on Dec 21, 2026, and again on Dec 22 when the app-side gaps were closed. The back end and security role keeps this current; every item is done or has a reason before Anna goes public.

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
| 10 | Rate limits on sign-in, forms and AI | Have (Dec 22); migration applied to the live database Dec 22, 2026 (D1, Dimitri's yes) | Totals: database triggers cap the feedback form (30 per 10 minutes overall, 5 per person) and check counts (20,000 a day), so direct calls with the public key are limited too (`supabase/migrations/20261221120000_insert_rate_limits.sql`). Per visitor (Dec 22): `public.take_request_slot` allows 5 sign-in links, 3 feedback messages and 120 counts per visitor in any 10 minutes, kept in the database so it holds across serverless instances (`supabase/migrations/20261222090000_request_slots.sql`, `web/lib/security/limits.ts`, tests in `web/tests/security-limits.test.ts` and `supabase/tests/request-slots.sql`). This matters for sign-in: Supabase limits by address, but every link the app asks for comes from Vercel's address, so without it one script could use up everyone's share. Only a hash of the address mixed with the day is kept, for under an hour. People who hit it see "wait 10 minutes" in English or French. The migration was applied on Dec 22, 2026, so the per-visitor limit is on; if the function were ever missing, the limit lets everything through rather than blocking people. Supabase's own sign-in limits still apply to anyone calling it directly (see "Needs Dimitri"). Shared-budget invites were already capped. Any AI endpoint gets its own cap before it ships |
| 11 | Spending caps on paid APIs | Not needed yet | No paid APIs; Vercel and Firecrawl on free plans. Required before any paid service |
| 12 | CORS locked to Anna's domain | Not needed yet | No cross-site API; the one route (calendar feed) needs a secret link |
| 13 | HTTPS and security headers | Have (more Dec 22) | HSTS, CSP (now with `object-src 'none'`), frame, referrer, and (Dec 22) same-origin opener and resource policies in `web/next.config.ts`; server actions capped at 1 MB a request. Checked by `web/tests/security-limits.test.ts` |
| 14 | Bot protection on public forms | Have (Dec 22) | Free, no account, nothing sent to anyone: a hidden "website" field on feedback and sign-in (a bot that fills it gets a normal answer and nothing is saved or sent); feedback sent less than 2.5 seconds after the page was shown, or without the time the page put in the form, is refused with a "try again" and the words kept; both actions refuse posts from another site (origin check, on top of Next.js's own). Browser test in `web/e2e/flows.spec.ts`. A challenge such as Cloudflare Turnstile needs a new account, so it waits for Dimitri's yes if bots get past this |
| 15 | File uploads limited by type and size | Have | Statement and gains files: type and size checked, read in the browser, never uploaded |
| 16 | No raw errors shown to people | Have | `error.tsx`, `global-error.tsx`, `not-found.tsx`; no personal data in messages (`docs/RESILIENCE.md`) |
| 17 | Dependencies kept up to date | Have | Dependabot, `npm audit` and CodeQL in CI |
| 18 | Webhooks signature-checked | Not needed yet | No webhooks. Required for any future one |
| 19 | Two-step sign-in on GitHub, Vercel, Supabase and the domain | Dimitri's step | His accounts; before Anna goes public |
| 20 | Backups and traffic alerts | Plan written (Dec 21) | See "Backups and alerts" below. The database's shape is already safe in `supabase/migrations/`; people's data has no backup until Dimitri picks an option before going public |

Backlog item 26 closed the "Add" rows on Dec 21 and the app-side gaps on Dec 22. Anything that needs a new service account or costs money waits for Dimitri's yes.

## Needs Dimitri

Settings only Dimitri can change, or that need his yes. Each is a yes/no or a few clicks; the team can walk him through any of them.

| # | What | Exact setting | Why |
| --- | --- | --- | --- |
| D1 | Apply the per-visitor limit | **Done Dec 22, 2026:** Dimitri said yes and `supabase/migrations/20261222090000_request_slots.sql` was applied to the live database | Item 10. Additive: one new table and one function. The per-visitor limits are now on |
| D2 | Confirm Supabase's sign-in limits | Supabase > Authentication > Rate Limits: "Rate limit for sending emails", "Rate limit for sign ups and sign ins" and "Rate limit for token verifications" are on; note each number here. Authentication > Sign In / Providers > Email: the minimum time between emails to one address is set (Supabase suggests 60 seconds) | Item 10. These are the only limits on someone calling Supabase directly with the public key |
| D3 | Only Anna's addresses in sign-in links | Supabase > Authentication > URL Configuration: Site URL is Anna's live address; Redirect URLs list only Anna's live and preview addresses, no wildcards on other domains | Item 5. A sign-in link can only send people back to these addresses |
| D4 | Fixed site address for sign-in links | Vercel > Anna project > Settings > Environment Variables: `NEXT_PUBLIC_SITE_URL` = Anna's live address, Production only | Item 5. Without it the app builds the link's return address from the request; D3 still guards it, this removes the guesswork |
| D5 | A challenge on sign-in, only if bots get past items 10 and 14 | Supabase > Authentication > Attack Protection > CAPTCHA (Cloudflare Turnstile is free) plus a code change to send its token | Item 14. Needs a new Cloudflare account, so only with his yes |
| D6 | Emergency switch for a traffic flood | Vercel > Anna project > Firewall: Attack Challenge Mode. Know where it is; turn on only during an attack. Rate-limit rules in the Vercel Firewall: use only if the free plan includes them, never upgrade for it | Items 10 and 20 |
| D7 | Two-step sign-in | GitHub, Vercel, Supabase, the domain registrar and the Gmail that owns them | Item 19 |
| D8 | Backups | Pick option 1 or 2 under "Backups and alerts" | Item 20 |


## Review, Dec 22, 2026: provider sign-in and shared-budget refusals

Tester and security pass (TECHNICAL 3.44). Tests: `web/tests/sign-in-security.test.ts`, `web/tests/shared-security.test.ts`, `web/e2e/phone-sweep.spec.ts`.

- **Provider sign-in (`signInWithProvider`), fixed.** Refused every method unless `available` is true (good; all are off today). Gaps fixed: it followed whatever address Supabase's client returned, now only `<Supabase URL>/auth/v1/authorize?provider=<that provider>` over https (`providerRedirect`), so it can't become an open redirect; it allowed a post with no Origin, now the Origin must be there and match (`sameOrigin(h, true)`); it had no rate limit, now it takes a sign-in slot like the email link and sends people to `/sign-in?link=wait` ("wait 10 minutes") when they're used up.
- **Email link, hardened.** Supabase's `signup_disabled` answer (only given for an address with no account, if new accounts were ever switched off) now gets the same "sent" as every other address, so the form can't be used to check who has an account.
- **Shared-budget refusals, no leak found.** A made-up, used or expired invite gets the same sentence as a malformed one; changing access for someone outside your own shared budget is a plain error; someone in no shared budget only learns that they're in none. Invites go by link, never by email, so no message can reveal whether an address has an account.
- **Invite codes, fixed.** The database checks every code (hash, unused, not expired). The server action tested only the code's text form, so a list holding a valid-looking code passed the shape check; it now accepts text only (same for member ids and the remembered invite).
- **Drafts on the device, fixed.** The shared-budget draft holds only the budget id, the saved time and the cleaned shared items: no invite code, email or session. Deleting the account now also removes it and the feedback draft. Accepted as designed: after a plain sign-out both stay on the device (as Your details do) so an ended sign-in loses nothing; another account on the same device never sees them in the app.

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

