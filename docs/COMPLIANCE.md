# Privacy and security controls

Where Anna stands against Québec's Law 25, PIPEDA, SOC 2 and ISO 27001, and what's left.
Written Dec 20, 2026 by the back end and security role. **Not legal advice**: a privacy
lawyer reviews this before Anna is public. Anna is not incorporated yet (Dimitri, Dec 14),
so nothing here is a formal policy of a company.

## What each one is

| | What it is | Does Anna need it now? |
| --- | --- | --- |
| **Law 25** (Québec, [Act respecting the protection of personal information in the private sector](https://www.legisquebec.gouv.qc.ca/en/document/cs/P-39.1)) | The law that applies to Anna's users in Québec | Yes, before anyone outside the team uses it |
| **PIPEDA** ([Office of the Privacy Commissioner](https://www.priv.gc.ca/en/privacy-topics/privacy-laws-in-canada/the-personal-information-protection-and-electronic-documents-act-pipeda/)) | The federal law for the rest of Canada | Yes, same time |
| **SOC 2** (AICPA Trust Services Criteria) | An outside auditor's report on security controls. Type 2 covers months of evidence | Not yet. Banks and data partners ask for it. It costs money and needs a company |
| **ISO/IEC 27001** | A certified information security management system | Not yet. Same reasons |

The useful work now is building the controls the audits check, so a later audit is mostly
gathering the records.

## Controls in place

| Area | What Anna does | Where |
| --- | --- | --- |
| Access to data | Row-level security on every table; each person reads only their own rows; CI fails if a table lacks it | `scripts/check-rls.mjs`, migrations |
| Secrets | Only the publishable key reaches the browser; no service key in the app; CI blocks `.env` files and secrets | `docs/TECHNICAL.md` §6, CI |
| Sign-in | Email link only, no passwords stored | Supabase Auth |
| Data location | Database in Supabase's Canada (Central) region, Montréal | Supabase project settings |
| Data minimisation | Statement files and the Excel download stay in the browser; no bank logins; check counts are anonymous and opt-in | `/data` page |
| Change management | Every change is a pull request; `main` is protected; type check, tests, build, accessibility, browser tests, `npm audit`, RLS check and CodeQL run before merge; the tester retests `main` | `.github/workflows/`, `docs/TECHNICAL.md` §7 |
| Vulnerability management | CodeQL on every pull request; `npm audit` (high and above) blocks; security headers and CSP | `web/next.config.ts` |
| Security log | Account events (sign-in, sign-out, sharing, invites, calendar links) with time only; people see their own on My account; rows can't be changed or deleted through the app | `audit_events`, Dec 20, 2026 |
| Right of access and portability | Your details download as an Excel file | `/profile` |
| Correction | Every detail can be changed by the person | Each tool |
| Deletion | Delete my account removes the account and every row tied to it | `delete_my_account()`, `/account` |

## Gaps, in the order to close them

1. **Delete my account.** Done Dec 20, 2026 on Dimitri's yes: `delete_my_account()` removes the person's account and every row tied to it; My account has the button, with a 6-second Undo.
2. **Person in charge of personal information.** Law 25 s. 3.1: by default the person with the highest authority in the business. The `/data` page has a place for their full name and email (`web/lib/privacy.ts`), blank for now at Dimitri's request (Dec 20). Fill both in before launch.
3. **Privacy notice.** The `/data` page covers what's kept and where. Purposes, how long each thing is kept, rights, cookies and a place for the person in charge are in. Still to do: name that person, and a lawyer reviews it.
4. **Privacy impact assessment for data leaving Québec** (Law 25 s. 17). The database is in Montréal, but Vercel serves pages from outside Québec and GitHub holds code (no user data). Write the assessment before launch.
5. **Retention.** Done for invites, security log and feedback: a daily job deletes them by the rules in `docs/RETENTION.md`. Inactive accounts wait until Anna can send the warning email.
6. **Confidentiality incident plan** (Law 25 s. 3.5 to 3.8): runbook in `docs/INCIDENTS.md`. The register itself is kept privately by Dimitri.
7. **Vendor reviews.** Supabase, Vercel and GitHub: keep a note of each one's security reports and data processing terms. Confirm on their own trust pages before relying on any of it.
8. **Outside data connections** (banks, brokerages): the connections layer is built (`web/lib/connections/engine.ts`, `/connections`) with a made-up sample source only. A real provider charges per user and has its own data terms, so it needs Dimitri's yes and a privacy impact assessment.

## How this maps to SOC 2 and ISO 27001

| SOC 2 criteria (common criteria) | ISO 27001 Annex A theme | Anna today |
| --- | --- | --- |
| CC6 logical access | Technological: access control | Row-level security, email-link sign-in, protected `main` |
| CC7 system operations | Technological: logging and monitoring | Security log (new); CI and CodeQL |
| CC8 change management | Organisational and technological: change management | Pull requests and checks on every change |
| CC9 risk mitigation, vendors | Organisational: supplier relationships | Gap 7 |
| Privacy criteria (P series) | Organisational: privacy and protection of personal information | Gaps 1 to 5 |
| CC2 to CC5 governance | Organisational: policies, roles | Gap 2; written policies come once there's a company |
