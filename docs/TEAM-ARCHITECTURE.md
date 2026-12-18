# How the Anna team is organized and how a build runs

**Last updated:** December 18, 2026. Keep this page current whenever a role, routine, tool, check or rule changes (asked for by Dimitri, Dec 18, 2026: "have it defined so that we can also learn from and update it if needed").

This is the map of the setup, not the rules themselves. The rules live in `CLAUDE.md`; this page shows how the pieces fit, with a pointer to each source.

## 1. The people and the sessions

| Who | What they do | Where |
| --- | --- | --- |
| Dimitri | Founder and product owner. Sets direction, approves anything public, anything that costs money, new tools, and changes of direction. | Claude Duet, the "anna-build" channel and its threads |
| Channel Claude (coordinator) | Takes Dimitri's messages, sends work to the right thread, passes results back, keeps the channel's memory. Doesn't build. | The channel itself |
| Build thread | Runs the build: plays the ten roles below, one at a time, on the repository. | Thread "Build Anna on a real back end with an agent team" |
| Other threads | Strategy (business plan and ideas), official documents, design (the look conversation), scout. | One thread each in the channel |
| Sub-agents | Short-lived helpers a thread may start for independent jobs (for example, reading several pages at once). They never post to Dimitri. | Inside a thread's session |

Cheaper worker models (Haiku) aren't offered to sub-agents in the team's cloud sessions today, so helpers run on the session's own model.

## 2. The roles

Ten roles, each with a brief in `.claude/agents/<role>.md` and listed in `docs/TEAM.md` with skills and tools.

| Role | Owns | Main skills (from `docs/SKILLS.md`) |
| --- | --- | --- |
| Lead | The cycle: picks, briefs, verifies, merges, writes STATUS and the 7 PM update | `writing-plans`, `verification-before-completion` |
| Builder | New pages and features, one branch and pull request per item | `test-driven-development`, `requesting-code-review` |
| Tester | Proof it works: tests, official sources, pages in English and French, retest of `main` after each merge | `wcag-audit-patterns`, `systematic-debugging` |
| Back end and security | Schema, sign-in, data protection, dependencies, headers, secrets, new tools | `postgresql-table-design`, `stride-analysis-patterns` |
| Fixer | Defects from the tester and security | `systematic-debugging`, `receiving-code-review` |
| Data steward | Card data and other official figures, read from issuers' and governments' own pages | `verification-before-completion` |
| Growth and marketing | Drafts only: getting people to the money check | `copywriting`, `seo-hreflang` |
| User research | Interview scripts, consent, metrics | `onboarding` |
| Design prep | Options for the look conversation; accessibility checks. Never chooses the look | frontend-design, Impeccable, Hallmark, Unslop, Taste |
| Scout | Weekly search for useful agents and skills; read-only | `docs/SKILLS.md` first |

## 3. The agentic loop (Dec 18, 2026)

Every session, build and strategy alike, runs one loop until its job is done (full rules in CLAUDE.md, "The agentic loop"):

```
Dimitri's ask or the backlog
  -> 1. Find the work      new message from Dimitri, task card, working notes, STATUS, sources
  -> 2. Do it              one job, one role, one skill, its own branch; test first
  -> 3. Check it           "Done when", another role's check, CI, merge, retest main
  -> 4. Remember it        working notes, STATUS log, task card, card_data_changes
  -> repeat until done, blocked after two failed checks, or it needs Dimitri
Dimitri can interrupt, steer or add context at any step; his message wins.
```

The flow below is that loop for one change, from idea to merged pull request.

## 3a. From idea to merged pull request

```
Idea (Dimitri, a reel, strategy, a defect)
  -> Backlog item in docs/STATUS.md with "Goal:" and "Done when:"
  -> Lead briefs one role, one skill
  -> Builder (or data steward, fixer) works on branch anna/<short-name>
  -> Check by another role:
       tester for code and figures
       back end and security for sign-in, data, Supabase, headers, dependencies, .github/
     a failed check goes back to the same role, at most twice, then it's marked blocked
  -> Pull request: before/after, how tested, skills used, decisions for Dimitri
  -> CI green (web, browser, security, CodeQL) and `npm run check` passes
  -> Lead merges (merge commit, never a force-push)
  -> Tester retests main: CI on main and the private Vercel deployment
  -> STATUS log, TECHNICAL.md change log, task update, 7 PM update
```

What still waits for Dimitri's yes: anything public, anything that costs money, new connectors, packages, apps or plans, deleting or changing database functions (Supabase asks him itself), and changes of direction.

## 4. Rhythm and routines

| Routine | When (Toronto time) | What it does |
| --- | --- | --- |
| Anna build cycle | Every 3 hours | Wakes the build thread for one batched cycle |
| Anna 7 PM update | Daily, 6:52 PM | Builds the evening update from the task and STATUS |
| Official docs daily update | Daily, 6:31 PM | Checks TECHNICAL.md and the private plans against the day's merges |
| Official docs weekly update | Sundays, 5:23 PM | Weekly pass on the three official documents |
| Daily idea pitch | Daily, 12:17 PM | Strategy pitches one idea or question |
| Strategy review | Saturdays, 10:41 AM | Founder-style review of the plan |
| Weekly agent scouting | Wednesdays, 6:19 PM | Scout's weekly search |

Usage rule (Dimitri, Dec 15): batch several fixes per pull request, one report per batch, read only the files a job needs, run full checks once per batch.

## 5. Tools and services

| Service | Used for | Plan | Who can change it |
| --- | --- | --- | --- |
| GitHub (`dgrigoriadis1/Financial-Tax-Calculator`, public) | Code, pull requests, CI, CodeQL, Dependabot; `main` is protected (pull request and checks required) | Free | Team merges green pull requests; settings are Dimitri's |
| Vercel | Private preview of `main` and `preview/*` branches only | Hobby (free, 100 deployments a day) | Upgrades are Dimitri's |
| Supabase (own "Anna" organization, Canada central) | Database, sign-in by email link, row-level security on every table | Free (sleeps when quiet) | Schema only through migrations; card data through reviewed SQL in `supabase/data/` |
| Firecrawl connector | Reading official pages and PDFs: card pages and disclosures, Revenu Québec and CRA forms | Free (1,000 credits a month) | Team uses it within the CLAUDE.md rule; upgrades are Dimitri's |
| Context7 (`.mcp.json`) | Library docs; works on Dimitri's computer, blocked in cloud sessions | Free | |
| Skills (`.claude/skills/`) | Text-only methods each role follows; nothing in them runs | Free | Added only with Dimitri's yes |

Left out on purpose: PostHog (tracking, a privacy choice for launch), Perplexity (billed per call), Composio (one outside company holding every app's access), Claude Mem cloud sync (paid; Dimitri said "Not yet").

## 6. Checks that run on every change

| Check | Where | What it catches |
| --- | --- | --- |
| `npm run check` | `web/` | Typecheck, 200+ unit tests, build |
| `web` job | CI | The same, plus an accessibility scan of every page in English and French and `npm audit` for high-risk packages |
| `browser` job | CI | Playwright walk of the main flows in English and French, with accessibility checks |
| `security` job | CI | Row-level security on every table; no `.env` files, service keys, tokens or private keys committed |
| CodeQL | GitHub | Code security issues |
| Dependabot | GitHub | Outdated or vulnerable packages |
| Retest of `main` | After every merge | CI on `main` and the private Vercel deployment |

## 7. Where memory lives

| What | Where | Public? |
| --- | --- | --- |
| Team rules | `CLAUDE.md` | Yes (repo is public) |
| Roles | `.claude/agents/`, `docs/TEAM.md` | Yes |
| Build state, backlog, decisions waiting | `docs/STATUS.md` | Yes |
| How Anna is built | `docs/TECHNICAL.md` | Yes |
| This map | `docs/TEAM-ARCHITECTURE.md` | Yes |
| Card data history | `supabase/data/*.sql` and the `card_data_changes` table | Yes |
| Business plan, strategy, incorporation | Private project files (`anna-plan/`, `anna-strategy/`) | No |
| Channel memory and each thread's working notes | Claude Duet project memory and task notes | No |

Business plan and strategy content never goes in this repository.

## 8. Changing the setup

To change anything here, tell the channel what you'd like (a new role, a different cadence, a tool to add or drop). The lead updates `CLAUDE.md` and this page in the same pull request, with a change log line in `docs/TECHNICAL.md`.
