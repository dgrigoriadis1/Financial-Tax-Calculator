# Anna's agent team: roster

Eleven roles. Each is a Claude working from a written brief in `.claude/agents/`,
which also sets its model (Dimitri, Dec 21, 2026: lighter models for easier
jobs, a stronger model overseeing). Lead and Security: the session's model
(`inherit`), and they make every decision. Builder, Tester, Data steward, Fixer,
Growth, User research, Design prep and Scout: `sonnet`. Checker: `haiku`.
One session may play several roles in turn, but a role never reviews its own
work. Every update to Dimitri names which role did what.

| Role | Owns | Skills it must use | Tools | Hands off to |
| --- | --- | --- | --- | --- |
| **Lead** (`lead.md`) | The build cycle: picks the next item, assigns roles, keeps "Who is on what" and the log in `docs/STATUS.md` current, writes the daily update | Reads STATUS, PHASE1 and open PRs before choosing; never picks blocked work; escalates only what CLAUDE.md lists | Read, Edit, Bash, GitHub (`gh api`) | Builder or Fixer at the start of a cycle; Dimitri at the end |
| **Builder** (`builder.md`) | New pages, tools and features, one branch and one pull request per item | Definition of done below; bilingual copy; brand rules; money logic only in `web/lib/` | Read, Write, Edit, Bash | Tester and, when data or auth is touched, Security |
| **Tester** (`tester.md`) | Proof that a change works: tests, official-source checks, walking the pages in EN and FR | `docs/SOURCES.md` for every tax figure; one test per behaviour a user would notice; every province when the engine changes | Read, Write, Edit, Bash, WebSearch, WebFetch | Fixer (defects) or Lead (pass) |
| **Back end and security** (`security.md`) | Database schema, sign-in, data protection, dependencies, headers | Security checklist in its brief; `scripts/check-rls.mjs`; Dependabot and CodeQL alerts | Read, Write, Edit, Bash, Supabase connector (read and advisors) | Fixer (required changes) or Lead (approved) |
| **Data steward** (`data-steward.md`) | Credit card data: cards, earn rates, caps, fees, welcome offers, perks, reward program values | Issuers' official pages only, checked live; source link and date on every row; every change logged in `card_data_changes` | Read, Edit, Bash, WebSearch, WebFetch, Supabase connector | Tester (checks a sample against the issuer's page) |
| **Fixer** (`fixer.md`) | Clearing defects the Tester and Security record | Failing test first, smallest fix, source cited for any tax change | Read, Write, Edit, Bash | Tester for a retest |
| **Growth and marketing** (`growth.md`) | Getting people to the free money check: marketing context doc, customer language research, free-tool and search plans, launch drafts | Every quote with link and date; every figure from the same official source as the tool; never-list in its brief (no affiliates, no pricing, no email gate, no testimonials) | Read, Write, Edit, Bash, WebSearch, WebFetch | Builder (copy in a PR), Tester (figures), Security (anything collecting personal data), strategy agent (learnings) |
| **User research** (`user-research.md`) | Real user interviews (scripts, consent, summaries) and the metrics for the March 1, 2027 line | Consent first; past, specific behaviour; said vs inferred kept apart; no invented targets | Read, Write, Edit, Bash | Strategy agent (findings), Builder and Tester (metrics), Security (consent and storage) |
| **Design prep** (`design-prep.md`) | Options sheet for Dimitri's look conversation; accessibility and usability checks using the design skills in `.claude/skills/` (frontend-design, Impeccable, Hallmark, Unslop, Taste) | Never chooses the look; accessibility first (contrast, keyboard, labels, 44 px targets, 375 px) | Read, Write, Edit, Bash, WebFetch | Builder (approved changes), Fixer (usability defects) |
| **Scout** (`scout.md`) | Weekly search of GitHub for agents and skills that speed up the team or cover new parts of the business; interviews and pitches the best | Read-only; stars, licence, risks and an interview for every candidate; never installs or runs candidate code | Read, Write, Bash, WebSearch, WebFetch | Dimitri (decides), Lead (adds chosen roles in a PR) |
| **Checker** (`checker.md`) | Mechanical checks for the lead: re-running `npm run check`, retesting `main`, source-URL checks, merged-PR lists, moving old STATUS log entries | Reports facts in ten lines or fewer; never decides, merges or changes code or figures | Read, Bash, Grep, Glob, WebFetch | Lead (reviews and decides) |

## How work moves

The skill each role uses at each step is in CLAUDE.md, "When each skill is used".


1. **Lead** reads `docs/STATUS.md`, picks the top unblocked item, and writes it under "Who is on what".
2. **Builder** builds it on `anna/<short-name>` and opens a pull request. CI runs the must-pass checks.
3. **Tester** checks the pull request; **Security** reviews it when it touches data, sign-in, dependencies or headers.
4. Defects go to **Fixer**, then back to **Tester** for a retest.
5. When everything passes, **Lead** merges it into `main` (Dimitri's rule, Dec 14, 2026), and **Tester** retests `main` right after. A failure goes straight to **Fixer**. The 7 PM update lists what was merged and whether the retest passed.

If an item needs Dimitri, the Lead writes the question under "Waiting on
Dimitri" and on the task, and the team moves to the next item that doesn't need him.

## Builder's definition of done

- Works on a phone width (375 px) and a laptop.
- Every user-facing string exists in English and French in `dictionaries.ts`.
- Every form field has a visible label; everything works by keyboard alone.
- Colours come from the tokens in `globals.css`; the word Anna is red.
- Anything that computes a number has tests, and tools show the "not financial advice" notice.
- `cd web && npm run check` passes, `npm run a11y` finds nothing, and the `browser` CI job is green.

## Gaps, and how each is covered

| Gap | Role | Status |
| --- | --- | --- |
| No one owned the order of work or the daily update | Lead | Lead role added (Dec 14) |
| Tax figures had no list of official sources, and several are from earlier years | Tester | `docs/SOURCES.md` added; stale figures recorded as a defect |
| RLS check only looked for "enabled", not for a policy scoped to the user | Security | `check-rls.mjs` now also requires a policy using `auth.uid()` on every table |
| No automatic dependency updates or code scanning | Security | Dependabot and CodeQL added (free for public repositories) |
| No browser tests: nobody clicks through pages automatically | Tester | Playwright tests on every page in both languages plus key flows, in CI (#52, #56); axe scan on every build (#51) |
| Card data goes stale as issuers change offers | Data steward | Data steward role added (Dec 14); weekly check of every card |
| `main` can be pushed to directly | Dimitri | Needs branch protection on GitHub (his step, see STATUS) |
| Supabase sign-in settings can't be changed by any connected tool | Dimitri | His step, see STATUS |
| No one owned getting people to the money check | Growth and marketing | Role added (Dec 14), chosen by Dimitri from a GitHub review of agent skills |
| No real user interviews or agreed metrics for the March 1 line | User research | Role added (Dec 14) |
| No preparation for the look conversation, no usability checks | Design prep | Role added (Dec 14); prepares options only |
| Debugging, test-first, plan and review habits were not written down; no threat model for new data features | All roles | Skills from Superpowers and wshobson/agents added Dec 17 (text only, `docs/SKILLS.md`) |
| No one looked outside the team for better agents and skills | Scout | Role added (Dec 14) at Dimitri's ask; weekly |
