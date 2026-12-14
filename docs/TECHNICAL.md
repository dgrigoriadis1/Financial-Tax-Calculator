# Anna: Technical Documentation

**Version 2.0 (living document)**
**Last updated:** December 14, 2026
**Based on:** Anna Technical Build Specification v1.0 (May 2026, "Document 3 of 4") and the code in this repository as of `main` on Dec 14, 2026.
**Kept current by:** every pull request that changes how Anna works or is built, and the daily plan-docs update (see the end of this file).

This describes Anna as it is built, not as it was first imagined. Where the
May 2026 spec planned something different, section 9 says what changed and
why. Rules for working in the repo are in `CLAUDE.md`; what each page does is
in `docs/PREVIEW.md`; the build log and backlog are in `docs/STATUS.md`.

---

## 1. Summary

Anna is a bilingual (English and French) web app for Canadian personal
finance. Users get tools (tax calculator, credit card optimizer, money check)
that work without an account, and can sign in by email link to save results.
All money logic is pure TypeScript with tests; the database enforces
row-level security on every table.

## 2. Stack

| Layer | What we use | Notes |
| --- | --- | --- |
| App | Next.js (App Router), React, TypeScript | In `web/`; server actions for writes |
| Validation | zod | Every browser input is validated on the server and results are recomputed there |
| Hosting | Vercel, project `anna`, root directory `web` | Production branch is `main`; every deployment is behind Vercel sign-in until launch |
| Database and sign-in | Supabase (Postgres, Auth), project `anna`, Canada Central region | In its own Supabase organization, separate from Dimitri's other projects |
| Tests | Vitest | 73 tests on `main` (Dec 14, 2026) |
| Code scanning | GitHub CodeQL, Dependabot (weekly) | Security role triages alerts |
| Legacy | `index.html` at the repo root on GitHub Pages | The original calculator; untouched until Dimitri says otherwise |

Cost: $0. Every service is on a free plan.

## 3. Repository layout

| Path | What lives there |
| --- | --- |
| `web/app/` | Pages and server actions: home `/`, money check `/check`, `/tools/tax-calculator`, `/tools/credit-cards`, `/sign-in`, `/auth/callback`, `/account`, `/feedback` |
| `web/app/layout.tsx` | The one navigation bar and footer (with "not financial advice" and the feedback link) |
| `web/app/globals.css` | Design tokens: every colour, font, spacing and radius |
| `web/lib/tax/` | Tax engine (`engine.ts`), province tables with sources (`provinces.ts`), input schema |
| `web/lib/cards/` | Card optimizer engine and the database loader |
| `web/lib/check/` | Money check engine, built on the tax and card engines |
| `web/lib/feedback/` | Feedback schema |
| `web/lib/i18n/` | Every user-facing string in English and French (`dictionaries.ts`); a test fails if one language is missing |
| `web/lib/supabase/` | Supabase clients (publishable key only) |
| `web/tests/` | Unit tests and parity fixtures from the original calculator |
| `supabase/migrations/` | Database schema; the only way the schema changes |
| `supabase/data/` | Dated, reviewed SQL loads of card data, each row traceable to the issuer's page |
| `scripts/check-rls.mjs` | CI check: every table has row-level security and a policy scoped to the user |
| `.claude/agents/` | Briefs for each agent role (see `docs/TEAM.md`) |

## 4. The engines

All money logic is pure functions in `web/lib/`, with no React and no network
calls, so it can be tested and reused by any page (or, later, an assistant).
This keeps the v1 spec's "API-first" principle.

- **Tax engine** (`lib/tax/engine.ts`): federal and provincial income tax for
  all ten provinces (territories not yet), 2025 tax year. Basic personal amount as a
  credit at the lowest rate (with the federal reduction at high incomes),
  2025 brackets for every province, Ontario surtax, union dues, CPP/QPP/EI
  with the enhanced share deducted, QPIP credited. Every figure carries its
  CRA or Revenu Québec source and check date in `provinces.ts`; the list of
  sources and when each set was last checked is in `docs/SOURCES.md`. Known
  gaps (donation rates, refundable credits, CPP2/QPP2) are in
  `docs/STATUS.md` under Defects.
- **Card engine** (`lib/cards/engine.ts`): yearly value of a card from
  monthly spending by category, after the annual fee. Handles earn caps,
  shared yearly caps across categories, chosen bonus categories, welcome
  bonuses only when the minimum spend is reachable, and perks weighted by
  travel habits. `preTaxEquivalent` turns a dollar gap into the salary you'd
  need to earn the same, using the marginal rate.
- **Money check** (`lib/check/engine.ts`): "Anna found $X a year". Parts so
  far: the card gap (best eligible card minus your current card) and the RRSP
  refund (tax with and without the contribution). Each part keeps its own
  math and source so the page can open it.

## 5. Data model (Supabase)

| Table | Holds | Who can read or write |
| --- | --- | --- |
| `profiles` | One row per signed-in user (language) | Only that user |
| `tax_scenarios` | Saved tax estimates | Only that user; deleted with the account |
| `feedback` | Messages from the feedback form | Anyone can send; nobody can read it back through the app |
| `reward_programs`, `cards`, `card_earn_rates`, `card_perks`, `card_cap_groups` | Verified card data with source link and check date | Public read-only; written only by reviewed SQL loads |
| `card_data_changes` | Log of every card data change | No app access |

Migrations, in order: initial schema, lock new-user function, feedback,
credit cards, chosen card categories, card cap groups (all Dec 14, 2026).

## 6. Security and privacy

- Sign-in by email link (Supabase OTP); Anna stores no passwords.
- The browser only ever gets the Supabase publishable key. No service role key in the app.
- Row-level security on every table, checked in CI.
- Security headers in `web/next.config.ts`: Content-Security-Policy, HSTS, X-Frame-Options DENY, nosniff, strict referrer policy, camera/microphone/location turned off. Loosening the CSP needs the security role's sign-off.
- No personal financial data in logs. Opt-in only; nothing pre-ticked.
- Québec Law 25 and PIPEDA are the privacy baseline (from the v1 spec and the strategy). A written privacy notice and consent checklist come before public launch.

## 7. How work gets built and checked

- Agent roles (Lead, Builder, Tester, Back end and security, Fixer, Data steward) are in `docs/TEAM.md`; a strategy agent works alongside them on the plan.
- One branch and one pull request per item (`anna/<short-name>`). `main` is protected: a pull request plus the `web` and `security` checks are required, and the lead merges once checks pass, with the tester retesting `main` after each merge (Dimitri's rule, Dec 14, 2026).
- CI on every pull request: type check, tests, build, `npm audit` (high and above), row-level security check, no secrets or `.env` files. CodeQL runs separately. Vercel builds a private preview for each pull request.
- A build cycle runs twice a day; Dimitri gets a progress update at 7 PM Toronto time.

## 8. What's next (planned architecture)

The MVP map (`docs/MVP.md`, in review on Dec 14, 2026) sets the order:

1. **Shared profile.** One profile every tool reads: province, income and pay
   frequency, employment type, household. Stored per user with row-level
   security when signed in; kept in the browser when not. This is the v1
   spec's "shared data layer", rebuilt as a typed profile.
2. **Tools read the profile:** tax calculator, money check, card optimizer.
3. **Living budget** built on the profile: take-home pay from the tax engine,
   bills that roll forward, planned expenses spread over paydays, opt-in
   reminders, one-tap check-ins.
4. **TFSA, RRSP and FHSA room,** using the tax engine's marginal rate.
5. **Dashboard** with the money check and a "coming up" list.

**Tool standard (adapted from the v1 spec's seven-component anatomy).** A
new tool is an Anna tool only if it: has a pure engine in `web/lib/<tool>/`
with tests; validates its inputs with zod; reads what it needs from the
shared profile instead of asking again; passes at least one output to
another tool or the dashboard; shows its math and sources; shows the
"not financial advice" notice; and has every string in English and French.

## 9. Changes from the v1 spec (May 2026)

| v1 planned | Built instead | Why |
| --- | --- | --- |
| HTML/CSS/JS, React in phase 2 | Next.js + TypeScript from the start | One codebase for pages, server logic and tests |
| Cloudflare Workers backend | Next.js server actions on Vercel | Fewer moving parts; Vercel already hosts the app |
| Google, Apple, email/password sign-in | Email link only | No passwords to store; simplest safe start |
| localStorage behind a DB abstraction | Supabase Postgres with row-level security | Real accounts from day one |
| i18next | Own dictionaries with a completeness test | Small, typed, and a test catches missing French |
| 2026 tax figures from secondary sources | 2025 figures from CRA and Revenu Québec, each with link and date | Dimitri's official-source rule (Dec 13, 2026); 2026/2027 added once published officially |
| Flinks bank data (phase 2), Stripe payments (phase 2) | Not built | Free first, MVP first (Dec 14, 2026); both cost money and wait on Dimitri |
| Plausible analytics, Sentry errors, Resend email | Not yet | Added only when needed, with consent and privacy review |
| Bento dashboard with five tiles | Money check first; dashboard after the living budget | Lead with the check (Dec 14, 2026) |
| Brand palette and four UX laws | Kept as tokens and rules; final look decided with Dimitri later | The look is his call |

Kept from v1: pure-function engines, Canadian-first terms, privacy by design,
bilingual from launch, identical nav and footer, event handlers instead of
inline `onclick`, "not financial advice" on every insight, and every account
record designed to carry a data source (manual now; bank data later).

---

## How this document is kept current

- Any pull request that adds a page, table, engine, service or rule updates
  the matching section here in the same pull request, bumps "Last updated"
  and adds a change log line.
- The daily plan-docs update checks the day's merged pull requests against
  this file and opens a small docs pull request for anything missed.
- The business plan and strategy plan are confidential, so they are kept
  privately in the project's shared files (`anna-plan/`), not in this public
  repository. They are updated daily the same way.

## Change log

| Date | Version | Change |
| --- | --- | --- |
| Dec 14, 2026 | 2.0.2 | Paycheque split plan (`web/lib/budget/split.ts`): splits each pay into bills, Coming up, everyday and the rest, from the living budget; `budget.splitTo` added to the profile. Instructions only, no money movement. |
| Dec 14, 2026 | 2.0.1 | Team rule (CLAUDE.md, Workflow): the lead fixes merge conflicts on open pull requests after every merge; updates list pull requests as linked bullets with their state. |
| Dec 14, 2026 | 2.0 | Rebuilt from the v1 Technical Build Specification (May 2026) to match what is built: stack, layout, engines, data model, security, workflow, the MVP plan, and what changed from v1 and why. |
