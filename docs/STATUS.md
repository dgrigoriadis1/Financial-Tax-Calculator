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

## Daily log format

Each cycle's log entry (newest on top, under "Log") has these parts, so the 7 PM update can be built from it:

- **Done, by role:** what each role finished.
- **On deck, by role:** each role's next item.
- **Next 24 hours:** the goals.
- **Resources used:** services and tools (GitHub, CI minutes, Vercel builds, Supabase, web sources) and any cost.
- **Needs from Dimitri:** the exact step and any cost.

Keep docs/PREVIEW.md current whenever a page or feature changes.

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
- **Done, by role:**
  - Lead: wrote the team roster (docs/TEAM.md), added the lead role, the "Who is on what" table, the daily log format and the preview map (docs/PREVIEW.md).
  - Back end and security: row-level security check now also requires a policy scoped to the signed-in user; added Dependabot (weekly) and CodeQL scanning.
  - Builder: basic personal amount is now a credit at the lowest rate instead of an income deduction, with the federal reduction above $177,882; Ontario and PEI surtax now apply after credits. Branch `anna/fix-basic-personal-amount`. Effect on the sample scenarios: tax rises for anyone above the first bracket, for example +$2,046 for an Ontario employee at $120,000; nothing changes at low incomes.
  - Tester: 33 tests pass, including hand-checked federal figures; found that several provincial figures are from 2023 or 2024 (see Defects).
- **On deck, by role:** Tester audits 2025 brackets and basic personal amounts for every province; Fixer updates them once the audit lists them; Builder starts the feedback form; Security reviews the feedback form's table.
- **Next 24 hours:** basic personal amount fix through review; 2025 figures audit done; feedback form started.
- **Resources used:** GitHub (branches, CI), CRA web pages for sources. No cost.
- **Needs from Dimitri:** see "Waiting on Dimitri".

### 2026-12-13
- Reviewed GitHub: `Financial-Tax-Calculator` holds only the original single-page tax calculator (Feb 2026). The newer Anna pages (homepage, credit card optimizer) are not in any repository this team can reach.
- Built the foundation on `anna/foundation`: app, sign-in by email link, saved estimates, EN/FR, brand rules, tests (parity with the original calculator), CI, team rules in CLAUDE.md.
- Dimitri approved the setup: opened PR #1, created the free Supabase project `anna` (Canada Central) with the schema applied and the security advisor clean, and created the Vercel project `anna` (root directory `web`, previews protected by Vercel sign-in).
- Not done yet: credit card optimizer (needs the file).
