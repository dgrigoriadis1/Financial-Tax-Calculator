# Anna build status

Read this first, update it last. Newest entry on top.

## Who is on what

Updated by the lead at the start and end of every cycle. Roles are described in docs/TEAM.md.

| Role | Current item | State |
| --- | --- | --- |
| Lead | Team roster, skills review, choosing the next item | Done Dec 14 |
| Builder | Basic personal amount fix (`anna/fix-basic-personal-amount`) | In review |
| Tester | Checking the basic personal amount fix against CRA; next, auditing 2025 figures for every province | In progress |
| Back end and security | Dependabot and CodeQL set up; stricter row-level security check | Done Dec 14 |
| Fixer | Waiting for the tester's 2025 figures audit | Idle |

## Backlog (top is next)

1. **Fix tax engine accuracy issues** found while porting (see Defects). One PR per issue, each with its official source. Basic personal amount: in review. Next: 2025 figures for every province, then union dues, then the federal credit rate.
2. **Credit card optimizer**: rebuild in `web/` from the original `credit-cards.html`. Blocked: that file is not in this repository; Dimitri needs to add it (or the repo that holds it).
3. **Feedback form** on every page, stored in Supabase with row-level security.
4. **Full French review** of all copy by a French reader.
5. **Accessibility pass** (keyboard, contrast, screen reader labels).
6. **Browser tests** (Playwright) that click through every page in English and French, run in CI.

## Waiting on Dimitri

- Confirm or change the Phase 1 list in docs/PHASE1.md.
- Upload `credit-cards.html` (or point to the repository that holds it).
- Add the preview address to Supabase Auth redirect URLs so email sign-in works on the preview (Supabase dashboard > Authentication > URL Configuration). No connected tool can change this setting.
- Protect `main` on GitHub so nothing reaches it without a pull request and green checks: repository Settings > Branches > Add branch ruleset, target `main`, turn on "Require a pull request before merging" and "Require status checks to pass" (pick `web` and `security`). Free.

## In review

- `anna/foundation`: Next.js app, accounts, saved estimates, ported tax calculator, team rules, CI.

## Defects

Found while porting the original calculator. The port keeps the original behaviour exactly (parity tests) so each fix is a deliberate, reviewed change.

- [major] Basic personal amount is subtracted from income before the brackets, instead of being a credit at the lowest rate. This shifts every bracket up and understates tax for anyone above the first bracket. Applies to federal and provincial.
- [major] Union and professional dues are entered but never deducted.
- [major] Ontario surtax: thresholds look like 2024 figures and the formula has an extra $12,000 tier; check against Ontario's 2025 surtax rules. Surtax should also apply after non-refundable credits.
- [minor] Federal non-refundable credits use 15%; check the 2025 rate (the lowest bracket rate changed mid-2025).
- [minor] Tax year is 2025; decide when to add 2026 figures.
- [major] Several provincial figures are from 2023 or 2024, not 2025 (found Dec 14 by the tester). Confirmed against CRA's 2025 payroll rates page: Alberta's 2025 lowest rate is 10% then 6% on the first $60,000 from July 1 (the calculator has 10% on the first $148,269), and PEI's lowest rate is 9.5% (calculator: 9.65%). Likely stale, to check against T4127 and Revenu Québec: Québec's basic personal amount (17,183 is the 2023 amount) and Ontario's first bracket (51,446 is the 2024 width). Audit every province's brackets and basic personal amount for 2025, one PR, every figure sourced.

## Log

### 2026-12-14
- Lead: wrote the team roster (docs/TEAM.md), added the lead role, a "Who is on what" table, and the official sources list (docs/SOURCES.md). Branch `anna/team-roster`.
- Back end and security: row-level security check now also requires a policy scoped to the signed-in user; added Dependabot (weekly) and CodeQL scanning.
- Builder: basic personal amount is now a credit at the lowest rate instead of an income deduction, with the federal reduction above $177,882; Ontario and PEI surtax now apply after credits. Branch `anna/fix-basic-personal-amount`.
- Tester: found that several provincial figures are from 2023 or 2024 (see Defects).

### 2026-12-13
- Reviewed GitHub: `Financial-Tax-Calculator` holds only the original single-page tax calculator (Feb 2026). The newer Anna pages (homepage, credit card optimizer) are not in any repository this team can reach.
- Built the foundation on `anna/foundation`: app, sign-in by email link, saved estimates, EN/FR, brand rules, tests (parity with the original calculator), CI, team rules in CLAUDE.md.
- Dimitri approved the setup: opened PR #1, created the free Supabase project `anna` (Canada Central) with the schema applied and the security advisor clean, and created the Vercel project `anna` (root directory `web`, previews protected by Vercel sign-in).
- Not done yet: credit card optimizer (needs the file).
