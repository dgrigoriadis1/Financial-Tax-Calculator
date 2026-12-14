# Anna build status

Read this first, update it last. Newest entry on top.

## Who is on what

Updated by the lead at the start and end of every cycle. Roles are described in docs/TEAM.md.

| Role | Current item | State |
| --- | --- | --- |
| Lead | Team roster, skills review, choosing the next item | Done Dec 14 |
| Builder | Credit card optimizer (`anna/credit-card-optimizer`); feedback form in review | In review; waiting for verified card data |
| Tester | CPP, QPP, EI and QPIP audit done; next, donation rates and refundable credits | Next |
| Back end and security | Feedback table: insert-only, nobody can read it back through the app; advisors clean | Done Dec 14 |
| Fixer | 2025 CPP, QPP, EI and QPIP (`anna/fix-2025-contributions`) | In review |
| Data steward | 2 cards loaded (Amex Cobalt, Tangerine Money-Back); next, the big-six banks | In progress |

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
2. **Credit card optimizer**: engine, database tables and page in review (`anna/credit-card-optimizer`). Next: the data steward loads the first verified cards (big-six banks, Amex, Desjardins, then the rest from the original list), each checked on the issuer's page.
3. **Feedback form**: in review (`anna/feedback-form`). Later: email Dimitri a daily digest of new feedback so he never has to open Supabase.
4. **Full French review** of all copy by a French reader.
5. **Accessibility pass** (keyboard, contrast, screen reader labels).
6. **Browser tests** (Playwright) that click through every page in English and French, run in CI.

## Waiting on Dimitri (his to-do list)

Only what the team can't do itself. Each item is a yes/no or at most three steps. Remove items once done.

1. **Merge the open pull requests** when you're ready: the 2025 CPP and EI fix, the feedback form and the credit card optimizer (each includes the one before it, so merging the newest brings all three). On GitHub: open it, click **Merge pull request**, then **Confirm merge**.
2. **Protect main** (GitHub refused the team's tools): repository **Settings** > **Rules** > **Rulesets** > **New branch ruleset**; name "Protect main", **Active**, target the **default branch**; tick **Require a pull request before merging** and **Require status checks to pass** (`web`, `security`), then **Create**.

## Data to check

- Amex Cobalt: does 5X "eats & drinks" include grocery stores, and is there a monthly cap? The card page doesn't say; check the footnote or Cardmember Agreement. Until then groceries earn 1X. The page copy read was dated Oct 27, 2026; re-check live.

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
- [fixed, in review] CPP, QPP and EI were 2024 figures; now 2025, with the enhanced share deducted (line 22215) and QPIP credited federally (line 31205).
- [minor] Still to audit for 2025: CPP2/QPP2 (second additional) contributions, the self-employed basic exemption, provincial medical thresholds, donation rates above $200, provincial refundable credits (Québec solidarity credit, work premium, Ontario Trillium), and the climate action credit input (the consumer carbon charge ended in 2025). Alberta's 2% supplemental credit (only for credits above $60,000) isn't modelled.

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
  - Tester and Fixer: CPP, QPP and EI updated to 2025 (CRA, Revenu Québec); enhanced contributions now a deduction; QPIP now a federal credit (`anna/fix-2025-contributions`, 48 tests).
  - Dimitri merged the union dues fix into the 2025 figures branch; the lead pointed the open pull requests at main.
  - Builder: feedback page in English and French, linked from every page's footer (`anna/feedback-form`, 53 tests). Security: feedback table added to the database, insert-only with row-level security; tested that a signed-out visitor can send but not read; advisors clean.
  - Dimitri approved Phase 1 and asked for the credit card optimizer now, with card data kept current. Lead: added the data steward role and the phase rule. Builder: optimizer engine ported from the original page with fixes (welcome bonus only if its minimum spend is reachable, earn caps), page in English and French (`anna/credit-card-optimizer`, 61 tests). Security: card tables added, public read-only, writes only through reviewed changes; advisors: one info note, intended (the change log has no app access).
- **On deck, by role:** Data steward loads the first verified cards; Tester checks them against issuers' pages; Tester audits donation rates and refundable credits; Builder plans a daily feedback digest by email.
- **Next 24 hours:** basic personal amount fix through review; 2025 figures audit done; feedback form started.
- **Resources used:** GitHub (branches, CI, CodeQL), Vercel preview builds, CRA and Revenu Québec web pages. No cost.
- **Needs from Dimitri:** see "Waiting on Dimitri".

### 2026-12-13
- Reviewed GitHub: `Financial-Tax-Calculator` holds only the original single-page tax calculator (Feb 2026). The newer Anna pages (homepage, credit card optimizer) are not in any repository this team can reach.
- Built the foundation on `anna/foundation`: app, sign-in by email link, saved estimates, EN/FR, brand rules, tests (parity with the original calculator), CI, team rules in CLAUDE.md.
- Dimitri approved the setup: opened PR #1, created the free Supabase project `anna` (Canada Central) with the schema applied and the security advisor clean, and created the Vercel project `anna` (root directory `web`, previews protected by Vercel sign-in).
- Not done yet: credit card optimizer (needs the file).
