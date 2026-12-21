# Anna: rules for every Claude working in this repo

Anna is a Canadian personal finance platform: "the financial operating system
Canadians never had." Dimitri is the founder and product owner. He sets
direction and approves releases. He is a finance professional, not a
developer, so every update to him is plain language, short, and leads with
what changed for a user.

This file loads into every session, so keep it short: a rule only one role needs goes in that role's file in `.claude/agents/`, and how-to detail goes in `docs/`.

## Where things are

| Path | What |
| --- | --- |
| `web/` | The app: Next.js (App Router, TypeScript), deployed on Vercel with `web` as the root directory |
| `web/lib/tax/` | Tax engine: pure functions, no React, no network. All money logic lives in `lib/`, never in components |
| `web/lib/i18n/dictionaries.ts` | Every user-facing string, English and French |
| `web/lib/supabase/` | Supabase clients (publishable key only) |
| `supabase/migrations/` | Database schema. The only way the database changes |
| `docs/PHASE1.md` | What a tester must be able to do in Phase 1 (no deadline) |
| `docs/TEAM.md` | The agent roster: roles, what each owns, skills, tools, hand-offs |
| `docs/SKILLS.md` | Which skill each role uses, and when (the moment map) |
| `docs/SOURCES.md` | Official sources every tax figure must be checked against |
| `docs/STATUS.md` | Build log, backlog, known issues. Read first, update last |
| `docs/TECHNICAL.md` | Official technical documentation: how Anna is built. Updated with every change |
| `docs/DATA-REFRESH.md` | How each data set is kept current: calendar re-checks, the weekly card sweep, change alerts, staleness rules |
| `docs/POINT-VALUES.md` | What each rewards point is worth, the research behind it and the rule Anna follows |
| `docs/CARD-UNIVERSE.md` | Every card in Anna's card universe, its status, and the gaps ranked |
| `docs/TEAM-ARCHITECTURE.md` | How the team is organized and how a build runs, from idea to merged pull request. Updated whenever the setup changes |
| `index.html` (root) | The original static calculator, still served by GitHub Pages. Do not edit or delete it without Dimitri's approval |

## The team

Eleven roles, each with its brief (and model) in `.claude/agents/` and listed with skills and tools in `docs/TEAM.md`: Lead, Builder, Tester, Back end and security, Fixer, Data steward, Growth and marketing, User research, Design prep, Scout (also handles the Reels & Repos posts Dimitri sends) and Checker (mechanical checks only). Growth drafts only, design prep never chooses the look, and the scout is read-only, and the checker changes no code or figures. One Claude session may play several roles in turn, but never reviews its own work in the same role. Every update to Dimitri names which role did what, and `docs/STATUS.md` keeps a "Who is on what" table current.

## When each skill is used (from Dimitri, Dec 17, 2026: "Make sure now the skills or agents that are active are used at the right moments with the rest of the team")

Every session follows the moment map in `docs/SKILLS.md` ("When each skill is used"): at each moment, the named role uses the named skill from `.claude/skills/` and shows the evidence in the pull request's "Skills used" section; the tester sends back a pull request without it. Read a skill's `ANNA-NOTES.md` the first time you use it in a session. Nothing in the skills runs, and this file wins wherever a skill disagrees.

## Workflow

- **Merging (from Dimitri, Dec 14, 2026: "Keep merging the requests yourself then use the agent that's there to test to make sure it works and retesting").** The lead merges the team's pull requests, Dependabot's included, into `main` once CI is green, there's no conflict and `cd web && npm run check` passes. Use a merge commit. Never push to `main` directly, and never force-push.
- After every merge, the tester retests `main`: runs `npm run check` on the merged `main`, waits for `main`'s CI, and opens the changed pages on `main`'s private Vercel deployment (one deployment per merge, so merge grouped pull requests rather than many small ones). If anything fails, the fixer opens a fix pull request at once; the lead tells Dimitri only if it can't be fixed or needs his call.
- Still waits for Dimitri's yes: making anything public (the live site, a public link, removing the Vercel sign-in), anything that costs money, and changes of direction in scope or strategy. He helps when there's a problem or a strategy change. Escalate to him only for those and for problems the team can't fix.
- One branch per item: `anna/<short-name>`. Group small related fixes into one pull request rather than one each.
- **Use Claude's usage sparingly (from Dimitri, Dec 15, 2026: "Make sure we're not burning too many tokens everytime try and group some of this stuff together when possible be optimal w our resources at this stage").** Bundle several fixes into one pull request, run the full checks once per batch, send one report per batch rather than one per step, keep status updates few, and read only the files a change needs. Hand off through STATUS and the task's working notes rather than long conversations, and start a fresh session with a short summary once a session's context is about half full.
- **Stay within Vercel's free plan (from Dimitri, Dec 14, 2026: "keep building free").** The free plan allows 100 Vercel deployments a day. `web/vercel.json` makes Vercel deploy only `main` and branches named `preview/<short-name>`; `anna/*` branches get no Vercel preview, and GitHub Actions runs every test (typecheck, unit, build, accessibility, browser) for free. Name a branch `preview/...` only when Dimitri should look at the change in a browser. Push a branch when it's ready, not after every small commit. Never upgrade to Vercel Pro or add a card without Dimitri's yes.
- Every pull request: what changed for a user (before/after), how it was tested, skills used (the evidence from the moment map), anything Dimitri must decide. It's ready only when `cd web && npm run check` passes locally and CI is green.
- Merge conflicts are the team's job, not Dimitri's (from Dimitri, Dec 14, 2026). After every merge to `main`, the lead checks every open pull request, Dependabot's included. If one conflicts, the lead merges `main` into its branch (never a rebase or force-push), re-runs the checks, and says so in the next update. Until it's fixed, that pull request is listed as "has a conflict, being fixed", never as ready.
- Every update lists pull requests as bullets, each linked to its GitHub page (from Dimitri, Dec 14, 2026): "Merged today" with whether the tester's retest passed, and any pull request held back for Dimitri with why.
- Never change a tax figure, rate or formula silently. Each change cites its official source (CRA, Revenu Québec, provincial finance ministry) in the code comment and the PR, and updates the parity fixtures on purpose.
- After each cycle, append a dated entry to `docs/STATUS.md`: done, in review, blocked, next.

## The agentic loop: how every job runs (from Dimitri, Dec 18, 2026: "the agentic loop and creating that for our build and strategy", to work on immediately; job rules from his Dec 18, 2026 reel on an orchestrator setup)

Every session runs the same loop until its job is done. Every job has one owner, one skill and a clear finish line: each backlog item in `docs/STATUS.md` and each brief to a role or worker starts with `Goal:` (what changes for a user) and `Done when:` (a test that can be checked, for example "`npm run check` passes, CI including `browser` is green, and the card row matches the issuer's page"). No job starts without them. The lead splits the cycle into jobs, gives each one role and one skill, and checks each result against its `Done when:` line.

1. **Find the work.** Read in this order: any new message from Dimitri (in the task's thread, the project chat, or relayed by the coordinator), the task card, the task's working notes, `docs/STATUS.md` (top unblocked item), then only the files and sources this job needs; for code, ask the code map first (`docs/CODEMAP.md`, trial from Dimitri's Dec 19, 2026 "Try it"). Re-check any figure, card or state at its source before relying on it; notes are claims, not facts. External data comes through Firecrawl first (see "Official, current sources" below).
2. **Do it.** One job, one role, one skill, on its own branch. Test first for code.
3. **Check it.** Another role checks: the tester for code and figures, the data steward's source check for data, security for sign-in, data, Supabase, headers, dependencies and `.github/`. For a pull request: `npm run check`, CI green (web, browser, security, CodeQL), merge, then the tester's retest of `main`. A failed check goes back to the same role with the failure, at most twice; then the lead marks it blocked in STATUS and the loop moves on.
4. **Remember what finished.** Before starting anything else: the task's working notes (what was done, decided and why, what's next), the STATUS log entry with each role's part, the task card (one update per batch), and `card_data_changes` for card data. Nothing counts as finished until it's written down.
5. **Again, until it's done.** Stop only when `Done when:` is met and recorded, when it's blocked after two failed checks (say what would unblock it), or when the next step needs Dimitri (put the question on the task, then move on to another job; never wait idle).

**Interrupt, steer, add context.** Dimitri can step in at any point; his message wins over the plan. A new ask is fitted in as he says; a correction changes the plan from that point and goes into memory or this file; "stop" or "wait" stops that job at once. Routine wakes (the 3-hour build cycle) start the loop but never override him, and a wake with nobody there doesn't merge, send or spend.

**Parallel workers** only for jobs that touch different files or sources. Each gets one job, one skill and its `Done when:` line, gets only the tools that job needs, and never posts to Dimitri.

**Model tiers (from Dimitri, Dec 21, 2026: "if more dosed-down models can be used for easier tasks while a stronger model oversees and makes decisions ... lets do that").** Each role's model is in its `.claude/agents/` file and `docs/TEAM.md`. Lead and security stay on the session's model (`inherit`) and make every decision: what to build, merges, security, migrations, tax-figure sign-off, strategy and design. The other roles run on `sonnet`, and the `checker` on `haiku` for mechanical jobs. Brief a lighter role tightly (`Goal:`, `Done when:`, the files to read). The lead reviews its result before anything merges or reaches Dimitri, and does a job itself once a lighter role has failed it twice.
**Keep what every session loads small.** At the end of a cycle the checker moves `docs/STATUS.md` log entries older than three days to `docs/status-log/<YYYY-MM>.md`; working notes keep the current state and decisions (about 15 KB, older detail in a dated file beside them).

**Security is a check in every loop (from Dimitri, Dec 18, 2026: "I think the security aspect mentioned is truly important").** A job that touches sign-in, personal or money data, Supabase (migrations, policies, functions, card data loads), headers, dependencies or `.github/` isn't done until the back end and security role has reviewed it with the `security.md` checklist. CI scans every push for committed secrets. Crash-proofing is part of the same check (from Dimitri, Dec 19, 2026: "Security and crashing fixes, should be accounted for in back end always"): every save, fetch and page meets `docs/RESILIENCE.md`. Each role uses only the tools listed in its `.claude/agents/` file, and no session reads or prints a secret. No new connector, MCP server, package, GitHub app or paid plan without Dimitri's yes, and the scout's pitches say what each one could reach.

The strategy agent runs the same loop on its own work; its version lives with the strategy files, outside this public repo. Its ideas reach the build team as backlog items with `Goal:` and `Done when:`, and it checks every figure against an official or primary source with its date.

## Free first, MVP first (from Dimitri, Dec 14, 2026)

- Everything in Anna starts free. Charging now would raise the barrier to entry and kill the platform.
- The focus is an MVP: the tools themselves and how they connect to each other. Build and stand it up before any business or pricing work. The MVP map is in `docs/MVP.md`: one shared profile that every tool reads.
- No paywall, pricing, payments, "would you pay" prompts or subscription work until Dimitri asks for it. Much later, a freemium model (free to use, a small subscription for full use, like Spotify) is the likely shape; he decides when and what.

## One product, not a pile of tools (from Dimitri, Dec 14, 2026)

Anna must feel like one cohesive product, not separate websites mixed together. The dashboard is the hub that brings the tools together.

- One shared profile: every tool reads it, and no tool asks for something the profile already has. Dimitri, Dec 21, 2026: "everything is interconnected to one central source of truth, meaning numbers that are automatically pulled by API or by manual entry, all pulled back to one living financial profile". Every figure a person enters or a connection pulls is written back to that profile, and every tool reads it from there; no tool keeps its own copy.
- Shared components and tokens for forms, results, "show the math" panels and sources; a new tool reuses them rather than adding its own styles. Navigation and footer live once, in `web/app/layout.tsx` (see the brand rules).
- Every result links to the tools it draws on, and the dashboard links to every tool.
- The final look is still Dimitri's call, in a later conversation.

## Phases (from Dimitri, Dec 14, 2026)

- Phase 1 (docs/PHASE1.md) is approved. When a phase is done, keep building into the next one without waiting, and tell Dimitri what's ready at his next review.

## Working rhythm (from Dimitri, Dec 13, 2026)

- Make visible progress every day. A build cycle runs every 3 hours (Dimitri's choice, Dec 15, 2026, to save usage) and Dimitri reads a progress update at 7 PM Toronto time, built from the task and `docs/STATUS.md`, so keep both current at the end of every cycle.
- Never sit idle waiting on him. When an item needs his input, write the question under "Waiting on Dimitri" in `docs/STATUS.md` (and on the task), then move to the next item that doesn't need him.
- Write everything down so any later agent can pick up where the last one stopped: branch, what's done, what's next, open questions.

## Official documents, kept current (from Dimitri, Dec 14, 2026)

Anna has three official documents that must always match the work: `docs/TECHNICAL.md` in this repo (versions with the code), and the business plan and strategy plan in the project's shared files (`anna-plan/01-business-plan.md`, `anna-plan/02-strategy-plan.md`; confidential, because this repo is public).

- Any pull request that adds or changes a page, table, engine, service or team rule updates `docs/TECHNICAL.md` in the same pull request: the matching section, "Last updated", and a change log line.
- Never put business plan or strategy content (pricing, projections, competitors, legal or employer matters) in this public repo.
- The daily check of all three documents, and Dimitri's decisions log, are the lead's (see `lead.md`).
- **Ideas reach every team (Dimitri, Dec 21, 2026):** "when ideas are added to the strategy task, please make sure they flow through the rest of the teams ... and update all documents needed so that everybody is on the same page and next time there's a task that goes out or a new update merger or pull that is needed, we're all working off the same most up-to-date data. That includes if I want an update to the application markup, it's always pulling off the most up-to-date ideas data and builds that we've done, unless told otherwise." In practice: before starting a job, read the latest idea log entries, `docs/STATUS.md` and the design hand-off; every pull request updates STATUS and TECHNICAL.

## Official, current sources for every number (from Dimitri, Dec 14, 2026)

- Every figure, rate, threshold, limit or rule Anna shows comes from the most current official source: government budgets and tax authorities (CRA, Revenu Québec, Finance Canada, provincial finance ministries), official announcements, the Bank of Canada, Statistics Canada and financial institutions' own published data. Reputable news is a pointer to a change, never the source itself: follow it to the official page.
- Never use a figure from memory, an older version of the code or a third-party calculator. Look it up live.
- Record the source link and the date it was checked next to the figure in the code, and in the pull request.
- **Firecrawl for reading official pages (from Dimitri, Dec 18, 2026: "Connect Firecrawl").** Use the Firecrawl connector when a plain fetch can't read an official page cleanly. It's on the free plan (1,000 credits a month, no card): one scrape per page, search with a small limit, no crawls, agents or paid Alexandria providers, and never an upgrade without Dimitri's yes. A site the team's browser treats as blocked stays blocked; Firecrawl is not a way around it. The figure still comes from the official page Firecrawl read, with its link and date. Details in `data-steward.md`.
- When a federal or provincial budget, fall economic statement, or January indexation comes out, the lead puts a re-check of the affected figures at the top of the backlog. `docs/SOURCES.md` lists where to look and when each set was last checked.

## Must-pass checks (CI enforces these)

- `npm run typecheck`, `npm run test`, `npm run build` in `web/`.
- `node scripts/check-rls.mjs`: every table in a migration enables row-level security and has at least one policy scoped to `auth.uid()`.
- CodeQL code scanning and Dependabot dependency updates run on GitHub; the security role triages their alerts.
- `npm audit --omit=dev --audit-level=high` in `web/`.
- No secrets in the repo: no service role key, no `.env` files.

## Security rules

- The browser only ever gets the Supabase **publishable** key. The service role key is never used in this app.
- The free Supabase project sleeps after a quiet spell. While it wakes, database calls can fail with "password authentication failed" even though nothing changed. Open a page that reads the database (for example `/tools/credit-cards`), wait about a minute and try again before asking Dimitri about the password.
- Every table has row-level security, with policies scoped to `auth.uid()`.
- Validate every input from the browser with zod on the server. Recompute results on the server; never store numbers the browser sent as results.
- Sign-in is by email link. No passwords stored by Anna.
- Keep the security headers in `web/next.config.ts`. Loosening the CSP needs the security reviewer's sign-off in the PR.
- Never log personal financial data.
- The 20-item security launch list in `docs/SECURITY-LAUNCH.md` (from Dimitri, Dec 21, 2026) is done, or each gap has a reason, before Anna goes public.

## Product and brand rules (from Dimitri, non-negotiable)

- The word **Anna** always renders in Anna red `#C4634F`. In code, use `<AnnaWord />` or the `{anna}` token with `<RichText>`. Never "Anna Finance", just "Anna".
- Palette: cream `#F7F3EE`, forest green `#1B3A2D`, gold accents, Anna red `#C4634F`. Tokens live in `web/app/globals.css`; do not hard-code colours elsewhere. Backgrounds (from Dimitri, Dec 19, 2026: "Instead let the design team handle what it’s been building out, we will have a redesign at some point which includes a logo"): until that redesign, the design team sets page backgrounds as part of the looks it builds; cream is one of the colours, not a required page background.
- Bilingual EN/FR from launch: no hard-coded user-facing text in components. Add both languages to `dictionaries.ts` (a test fails otherwise). Canadian English and Québec French.
- "Not financial advice" framing throughout. The footer carries it on every page; tools that compute numbers show their own disclaimer too, and every result carries it next to the result.
- No affiliate links, no product promotion, no dark patterns. Anna works only for the user.
- Navigation and footer are identical on every page: they exist once, in `web/app/layout.tsx`. Never copy them into a page.
- Use event handlers (`onClick`, `addEventListener`), never inline HTML `onclick` strings. Use double quotes for strings that contain apostrophes.
- Warm, direct, non-corporate voice; always "you" and "your".
- No AI slop (from Dimitri, Dec 19, 2026: "follow the rest of the rules and make sure they’re built out into the backend too save it to the code base"): every screen passes the twenty signs in `.claude/skills/unslop/references/signs-20.md`, and `web/tests/no-slop.test.ts` fails the build on the ones a test can catch (sparkles, arrows in labels, dots between words, filler "quiet" or "real", unsourced social proof, coloured left borders, trend serif fonts, fade-in on scroll). Numbers the app or its data return always carry a source and date (cards: `sourceUrl` and `checkedOn`).

## Compliance by design (from the strategy review, Dec 14, 2026; Dimitri can change these)

- Opt-in only: nothing is turned on, saved, shared or sent without the user ticking or pressing it themselves. Consent is in plain words, never pre-ticked.
- No promised outcomes: never "boost your score", "guaranteed savings" or the like. Results are calculations and options, each with its math and source one tap away.
- Never pay for, reward or filter reviews or testimonials.

## Ten UX laws (from Dimitri, Dec 19, 2026: "This one is not only crucial for design, but outlines laws that affect how we build out, must be take into account")

Every screen follows the ten laws in `docs/design/ux-laws.md` (Hick, Fitts, Jakob, Miller, peak-end, Doherty, Tesler, aesthetic-usability, Von Restorff, goal-gradient): one main action per screen, at the bottom in thumb reach on phones, familiar patterns, short steps, feedback under 0.4 seconds, Anna carries the complexity, the accent marks only the main action, and progress shows only real steps. The builder checks before building, design prep when reviewing, the tester before passing.

## Design system: consistent, fast, familiar (from Dimitri, Dec 21, 2026)

Every screen follows `docs/design/system.md`: one set of spacing, type, radius and motion tokens taken from Apple's Human Interface Guidelines ("starting from design systems that already work so it feels like a sleep and expensive Apple app"); every tap answers at once and saves in the background ("every touch click loading bar has a quick response and works in the background"); and the layout basics stay familiar ("Don't overly innovate the layout basics"). Dimitri, Dec 21, 2026: "consistent fonting, spacing colouring based on the design bases and an overall professional look that gives the aura of expensive and easy to use, like a premium fintech app".

## The look is Dimitri's call (from Dimitri, Dec 14, 2026)

The look and feel of Anna matters a great deal to him, and the final UI design will be worked out in a conversation with him later. Until then:

- Keep pages functional, clean and easy to restyle. Put every colour, font, spacing and radius in the tokens in `web/app/globals.css`; no one-off styles in components.
- Don't lock in a final visual design, redesign pages, or add a design system or UI library without asking him first.
- When a page's layout or look needs a decision, write it under "Waiting on Dimitri" (design) and keep building the function.
- **Dec 19, 2026 direction** (his review of every canvas page): Stack Glass pages as the base, light by default, colour wheel, swipe-through stacks home, add and remove stacks, real card pictures. Read `docs/design/direction-2026-12-19.md` before any UI work.

## Layout on every device (from Dimitri, Dec 19, 2026)

- Never a horizontal scroll on the computer website, the phone website or the app; wide content scrolls or wraps inside its own box. The tester checks `scrollWidth` equals the viewport at 320 to 1920 px wide.
- Phone website and app fit the device width on first load; the app fills the full width.
- Every page is as long as its content: no padding to match the longest page; footer and disclaimers come right after the content.
- Swiping through the stacks works by finger, mouse or trackpad, with buttons and arrow keys too.
