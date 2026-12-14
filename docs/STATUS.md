# Anna build status

Read this first, update it last. Newest entry on top.

## Backlog (top is next)

1. **Fix tax engine accuracy issues** found while porting (see Defects). One PR per issue, each with its official source.
2. **Credit card optimizer**: rebuild in `web/` from the original `credit-cards.html`. Blocked: that file is not in this repository; Dimitri needs to add it (or the repo that holds it).
3. **Feedback form** on every page, stored in Supabase with row-level security.
4. **Full French review** of all copy by a French reader.
5. **Accessibility pass** (keyboard, contrast, screen reader labels).

## In review

- `anna/foundation`: Next.js app, accounts, saved estimates, ported tax calculator, team rules, CI.

## Defects

Found while porting the original calculator. The port keeps the original behaviour exactly (parity tests) so each fix is a deliberate, reviewed change.

- [major] Basic personal amount is subtracted from income before the brackets, instead of being a credit at the lowest rate. This shifts every bracket up and understates tax for anyone above the first bracket. Applies to federal and provincial.
- [major] Union and professional dues are entered but never deducted.
- [major] Ontario surtax: thresholds look like 2024 figures and the formula has an extra $12,000 tier; check against Ontario's 2025 surtax rules. Surtax should also apply after non-refundable credits.
- [minor] Federal non-refundable credits use 15%; check the 2025 rate (the lowest bracket rate changed mid-2025).
- [minor] Tax year is 2025; decide when to add 2026 figures.

## Log

### 2026-12-13
- Reviewed GitHub: `Financial-Tax-Calculator` holds only the original single-page tax calculator (Feb 2026). The newer Anna pages (homepage, credit card optimizer) are not in any repository this team can reach.
- Built the foundation on `anna/foundation`: app, sign-in by email link, saved estimates, EN/FR, brand rules, tests (parity with the original calculator), CI, team rules in CLAUDE.md.
- Not done yet: Supabase project and Vercel preview (need Dimitri's yes), credit card optimizer (needs the file).
