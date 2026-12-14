# Anna build status

Read this first, update it last. Newest entry on top.

## Who is on what

Updated by the lead at the start and end of every cycle. Roles are described in docs/TEAM.md.

| Role | Current item | State |
| --- | --- | --- |
| Lead | Team roster, skills review, choosing the next item | Done Dec 14 |
| Builder | Basic personal amount fix (`anna/fix-basic-personal-amount`) | In review |
| Tester | 2025 figures audit done; next, auditing pension, EI, donation and refundable-credit figures | Next |
| Back end and security | Dependabot and CodeQL set up; checked the database after its move to its own organization | Done Dec 14 |
| Fixer | 2025 provincial figures; union dues and federal credits (`anna/fix-dues-and-federal-credits`) | In review |

## Daily log format

Each cycle's log entry (newest on top, under "Log") has these parts, so the 7 PM update can be built from it:

- **Done, by role:** what each role finished.
- **On deck, by role:** each role's next item.
- **Next 24 hours:** the goals.
- **Resources used:** services and tools (GitHub, CI minutes, Vercel builds, Supabase, web sources) and any cost.
- **Needs from Dimitri:** the exact step and any cost.

Keep docs/PREVIEW.md current whenever a page or feature changes.

## Backlog (top is next)

1. **Fix tax engine accuracy issues** found while porting (see Defects). One PR per issue, each with its official source. Basic personal amount, 2025 provincial figures, union dues and federal credits: in review. Next: pension, EI, donation and refundable-credit figures.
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
- [fixed, in review] Union and professional dues are now deducted federally, and give Québec's 10% credit instead.
- [fixed, in review] Ontario surtax: now 2025 thresholds ($5,710 and $7,307) and worked out after credits.
- [fixed, in review] Federal non-refundable credits now use 14.5% for 2025. Also added: the Canada employment amount ($1,471) and the $2,834 cap on the federal medical threshold.
- [minor] Tax year is 2025; decide when to add 2026 figures.
- [fixed, in review] Provincial brackets and basic personal amounts are now the full-year 2025 figures for every province (CRA T4127 2025, Revenu Québec). Alberta's new 8% bracket, Manitoba's reduction above $200,000, PEI with no surtax.
- [minor] Still to audit for 2025: CPP/QPP and EI maximums, donation rates above $200, provincial refundable credits (Québec solidarity credit, work premium, Ontario Trillium), and the climate action credit input (the consumer carbon charge ended in 2025). Alberta's 2% supplemental credit (only for credits above $60,000) isn't modelled.

## Log

### 2026-12-14
- **Done, by role:**
  - Lead: wrote the team roster (docs/TEAM.md), added the lead role, the "Who is on what" table, the daily log format and the preview map (docs/PREVIEW.md).
  - Back end and security: row-level security check now also requires a policy scoped to the signed-in user; added Dependabot (weekly) and CodeQL scanning.
  - Builder: basic personal amount is now a credit at the lowest rate instead of an income deduction, with the federal reduction above $177,882; Ontario and PEI surtax now apply after credits. Branch `anna/fix-basic-personal-amount`. Effect on the sample scenarios: tax rises for anyone above the first bracket, for example +$2,046 for an Ontario employee at $120,000; nothing changes at low incomes.
  - Tester: 33 tests pass, including hand-checked federal figures; found that several provincial figures are from 2023 or 2024 (see Defects).
  - Tester: audited every province's 2025 brackets and basic personal amounts against CRA and Revenu Québec; Fixer: updated them (`anna/fix-2025-provincial-figures`, 39 tests). At $75,000 of employment income, tax drops by $0 (Manitoba) to $885 (Alberta).
  - Back end and security: confirmed the Anna database left the DJ-D organization and the preview still builds against the same database address.
  - Fixer: union dues now deducted (Québec: 10% credit), federal credits at 14.5%, Canada employment amount and the medical threshold cap added (`anna/fix-dues-and-federal-credits`, 44 tests).
  - Lead: added Dimitri's rules to CLAUDE.md (every figure from the latest official source with link and date; the final look is decided with him later). Dimitri merged the foundation into main.
- **On deck, by role:** Tester audits pension, EI, donation and refundable-credit figures; Builder starts the feedback form; Security reviews the feedback form's table.
- **Next 24 hours:** basic personal amount fix through review; 2025 figures audit done; feedback form started.
- **Resources used:** GitHub (branches, CI, CodeQL), Vercel preview builds, CRA and Revenu Québec web pages. No cost.
- **Needs from Dimitri:** see "Waiting on Dimitri".

### 2026-12-13
- Reviewed GitHub: `Financial-Tax-Calculator` holds only the original single-page tax calculator (Feb 2026). The newer Anna pages (homepage, credit card optimizer) are not in any repository this team can reach.
- Built the foundation on `anna/foundation`: app, sign-in by email link, saved estimates, EN/FR, brand rules, tests (parity with the original calculator), CI, team rules in CLAUDE.md.
- Dimitri approved the setup: opened PR #1, created the free Supabase project `anna` (Canada Central) with the schema applied and the security advisor clean, and created the Vercel project `anna` (root directory `web`, previews protected by Vercel sign-in).
- Not done yet: credit card optimizer (needs the file).
