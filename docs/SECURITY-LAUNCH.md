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
| 10 | Rate limits on sign-in, forms and AI | Add | Shared-budget invites are capped; sign-in emails rely on Supabase's own limits (to confirm); the feedback form and check counts have none. No AI endpoint yet |
| 11 | Spending caps on paid APIs | Not needed yet | No paid APIs; Vercel and Firecrawl on free plans. Required before any paid service |
| 12 | CORS locked to Anna's domain | Not needed yet | No cross-site API; the one route (calendar feed) needs a secret link |
| 13 | HTTPS and security headers | Have | HSTS, CSP, frame and referrer headers in `web/next.config.ts` |
| 14 | Bot protection on public forms | Add | Feedback form and sign-in have none |
| 15 | File uploads limited by type and size | Have | Statement and gains files: type and size checked, read in the browser, never uploaded |
| 16 | No raw errors shown to people | Have | `error.tsx`, `global-error.tsx`, `not-found.tsx`; no personal data in messages (`docs/RESILIENCE.md`) |
| 17 | Dependencies kept up to date | Have | Dependabot, `npm audit` and CodeQL in CI |
| 18 | Webhooks signature-checked | Not needed yet | No webhooks. Required for any future one |
| 19 | Two-step sign-in on GitHub, Vercel, Supabase and the domain | Dimitri's step | His accounts; before Anna goes public |
| 20 | Backups and traffic alerts | Add | Not set up; check what Supabase's free plan keeps, and alert on unusual traffic or errors |

Items marked "Add" are backlog item 26. Anything that needs a new service account or costs money waits for Dimitri's yes.
