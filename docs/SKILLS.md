# Skills and outside methods at Anna

The table below says when each skill is used and the evidence a pull request shows. Every session follows it; CLAUDE.md points here. (Moved from CLAUDE.md on Dec 18, 2026 to keep that file short.)

## When each skill is used (from Dimitri, Dec 17, 2026: "Make sure now the skills or agents that are active are used at the right moments with the rest of the team")

Every session follows this map. Skills are in `.claude/skills/`; read the skill's `ANNA-NOTES.md` the first time you use it in a session. Each pull request shows the evidence in its "Skills used" section (template in `.github/pull_request_template.md`); the tester sends back a pull request without it.

| Moment | Who | Skill | Evidence in the pull request |
| --- | --- | --- | --- |
| Start of a cycle, picking and sizing the next item | Lead | `writing-plans` (split any L item first) | Size, depends-on and test strategy on the item in STATUS.md |
| Before writing code against Next.js, React or Supabase | Builder, Security | Context7 connector when reachable, else the library's own docs | Doc link for any API you weren't sure of |
| Before opening code files, to find where something lives or what a change touches | Builder, Fixer, Tester, Security | Graphify code map (`docs/CODEMAP.md`, trial) | The query run, and how many code files were opened |
| Changing anything in `web/lib/` or a server action | Builder, Fixer | `test-driven-development` | The test that failed first |
| A bug, a failing test or a surprise | Fixer, Tester | `systematic-debugging` | One line: root cause, and how it was proved |
| New table, column, policy or function in `supabase/migrations/` | Security | `postgresql-table-design` | Types, constraints and RLS policy named |
| A feature that stores personal or money data, or adds sign-in, sharing or a public link | Security | `stride-analysis-patterns` | A short STRIDE table: threat, how Anna blocks it, the test |
| A new page, form or flow, or a change a user sees | Tester, Design prep | `wcag-audit-patterns`, `screen-reader-testing` | `npm run a11y` and browser job result; labels and live regions checked |
| Look and polish inside the current look (never choosing it) | Design prep | frontend-design, Impeccable, Hallmark, Unslop, Taste (`docs/design/skills.md`) | Which checklist was run |
| Building, changing or reviewing a dashboard-style screen (home, budget, accounts, money check result, any page of cards and numbers) | Builder (before building), Design prep (review) | `unslop` with `references/dashboards.md` and `references/signs-20.md` (from Dimitri, Dec 18, 2026: unslopping AI dashboards "is very important to have a skill for our agents in design") | Each checklist line: passed, or what changed |
| A change that saves, fetches data or adds a page | Builder (build), Security (review), Tester (test) | Resilience checklist (`docs/RESILIENCE.md`) | Each case that applies: how it's handled and the test |
| Building, changing or reviewing any screen a user sees (design system) | Builder, Design prep, Tester | `docs/design/system.md` | Tokens used (no one-off values), feedback time, familiar pattern named |
| Building, changing or reviewing any screen a user sees | Builder (before), Design prep (review), Tester (before passing) | Ten UX laws (`docs/design/ux-laws.md`) | Each law: met, or why it doesn't apply |
| Words people read on a page, in English and French | Growth (drafts), Builder | `copywriting` | Source for every number in the copy |
| The way to the money check result, sign-in, profile, first visit | Growth, User research, Builder | `signup`, `onboarding` | Steps or fields removed, none added |
| Language and search setup before launch (backlog item 22) | Growth, Builder | `seo-hreflang` | `en-CA` / `fr-CA` links checked |
| Handing a pull request to review | Builder, Fixer | `requesting-code-review` | Who reviews: Tester, plus Security for data, sign-in, dependencies or headers |
| Answering review, CodeQL or Dependabot findings | Fixer, Builder | `receiving-code-review` | Each finding: fixed, or why not |
| Before saying done, fixed, merged or passing (to anyone, Dimitri included) | Everyone | `verification-before-completion` | `npm run check` output, CI green including `browser`, the tester's retest of `main` after a merge |
| Motion, elevation, blur and edges on any screen (inside the chosen look) | Builder, Design prep | `animation-systems`, `beautiful-shadows`, `progressive-blur`, `css-border-gradient`, `glass-dark-ui` (dark looks only) | Which one, and the token or value used |
| Anna's public home page or a campaign page (once Dimitri says yes to going public) | Growth, Design prep | `landing-page`, `product-proof-saas` | One primary action; every number and sample sourced |
| Dimitri names a quality bar ("get it to 8"), or before a design review | Design prep, Tester | `workflow-score-to-target` | Scorecard in `docs/design/scorecards/` with before and after |
| Weekly scouting | Scout | `docs/SKILLS.md` first, then the listed catalogues | No re-pitch of a repo already here |

Every skill in `.claude/skills/` is a text copy of an open-source skill, with its license and an `ANNA-NOTES.md` saying what was left out and how Anna uses it. Nothing in them runs: no scripts, hooks, installers or paid services. Running or installing any original tool needs Dimitri's yes. Anna's `CLAUDE.md` wins wherever a skill disagrees.

Design skills (frontend-design, Impeccable, Hallmark, Unslop, Taste) are listed in `docs/design/skills.md`.

## From the "10 GitHub repos" reel (Dimitri, Dec 17, 2026)

Dimitri sent a reel listing ten repos ranked by GitHub stars and asked the team to bring them in as skills or agents where they help. On Dec 17, 2026 he chose to keep all ten. Each was traced to its source and checked for license, what it would run and what it would cost. Stars are as read on Dec 17, 2026.

| # | Repo | Stars | License | What Anna did |
|---|---|---|---|---|
| 1 | Superpowers ([obra/superpowers](https://github.com/obra/superpowers)) | 339k | MIT | Six skills copied: `systematic-debugging`, `test-driven-development`, `verification-before-completion`, `writing-plans`, `requesting-code-review`, `receiving-code-review`. Its plugin, hooks and brainstorming server are not installed. |
| 2 | UI UX Pro Max ([nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)) | 165k | MIT | Already in use since Dec 14: its usability check order is in `design-prep.md`. Its search scripts are not run. |
| 3 | Claude Mem ([thedotmack/claude-mem](https://github.com/thedotmack/claude-mem)) | 123k | Apache 2.0 | Kept by Dimitri, on hold. It installs hooks and a background service that summarizes every session with Claude (more usage). The team works in cloud sessions that are wiped afterwards, so its memory only lasts with its Cloud Sync (free 30 days, then $12 USD a month, an account in Dimitri's name). Until he says yes to that, Anna's memory stays `docs/STATUS.md`, `CLAUDE.md` and the task notes. |
| 4 | Marketing Skills ([coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills)) | 67k | MIT | Already behind `growth.md` since Dec 14. Added as text: `signup`, `onboarding`, `copywriting`. |
| 5 | Context7 ([upstash/context7](https://github.com/upstash/context7)) | 67k | MIT | Added Dec 17 as a connector in `.mcp.json` (no key, free tier). Gives agents current docs for Next.js, Supabase and other libraries. The team's cloud sessions block its address and that can't be changed from here, so for now it works in Claude Code on Dimitri's own computer. A free API key would raise its limits; not needed yet. |
| 6 | Awesome Claude Code ([hesreallyhim/awesome-claude-code](https://github.com/hesreallyhim/awesome-claude-code)) | 60k | CC BY-NC-ND 4.0 | A list, and its license forbids changed copies. Linked as a source in `scout.md` only. |
| 7 | Agents ([wshobson/agents](https://github.com/wshobson/agents)) | 44k | MIT | Four skills copied: `wcag-audit-patterns`, `screen-reader-testing`, `postgresql-table-design`, `stride-analysis-patterns`. Its agent briefs overlap Anna's roles, so their methods go to existing roles rather than new ones. Also a scout source. |
| 8 | Claude SEO ([AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo)) | 36k | MIT | `seo-hreflang` copied (English and French pages). The rest leans on 300+ Python scripts and paid DataForSEO and Google APIs, and Anna is private, so it waits until launch. |
| 9 | Code Templates ([davila7/claude-code-templates](https://github.com/davila7/claude-code-templates)) | 35k | MIT | A catalogue installed with `npx`. Not installed; a scout source to browse as text. |
| 10 | Task Master ([eyaltoledano/claude-task-master](https://github.com/eyaltoledano/claude-task-master)) | 29k | MIT | Not installed (npm package, and most features need paid AI API keys). Its way of planning (dependencies, test strategy and size per item, pick the next item whose dependencies are done) is written into `lead.md` in Anna's own words. The full tool can run on Claude Code with no key, but every planning command uses Claude usage and it keeps a second task list beside STATUS.md, so it's installed only if Dimitri asks. |

## Who uses what

| Role | Skills |
|---|---|
| Lead | `writing-plans`, `verification-before-completion` |
| Builder | Context7 connector for current library docs; `test-driven-development`, `writing-plans`, `requesting-code-review`, `receiving-code-review`, `verification-before-completion`; `signup`, `onboarding`, `copywriting`, `seo-hreflang` for pages people see first |
| Tester | `verification-before-completion`, `test-driven-development`, `systematic-debugging`, `wcag-audit-patterns`, `screen-reader-testing` |
| Back end and security | `postgresql-table-design`, `stride-analysis-patterns`, `receiving-code-review`, `verification-before-completion` |
| Fixer | `systematic-debugging`, `test-driven-development`, `receiving-code-review`, `verification-before-completion` |
| Data steward | `verification-before-completion` |
| Growth and marketing | `copywriting`, `signup`, `onboarding`, `seo-hreflang` |
| User research | `onboarding` |
| Design prep | design skills (see `docs/design/skills.md`), `wcag-audit-patterns`, `screen-reader-testing` |
| Scout | reads `docs/SKILLS.md` first so it never re-pitches what's here |

## From Meng To's DesignCode skills (Dimitri, Dec 21, 2026)

Dimitri sent a reel on Meng To's open skills (https://github.com/MengTo/skills, MIT License) with "This design code skills are a must". The repo has about 120 web design skills plus 3D, game and film ones. Eight fit Anna and were copied as text on Dec 21, 2026, each with an `ANNA-NOTES.md`: `animation-systems`, `beautiful-shadows`, `progressive-blur`, `css-border-gradient`, `glass-dark-ui`, `landing-page`, `product-proof-saas` and `workflow-score-to-target`.

Left out on purpose: the 3D, game, illustration and film skills (not Anna's product); scroll reveals and parallax (slop sign 19); `number-details` (01, 02, 03 markers, slop sign 9); `thinking-orbs` (an AI look, and Anna has no AI feature); the dither skills (slop sign 20); `tailwindcss` (Anna doesn't use Tailwind); skills that need an image generator, WebGL library or paid service. `painted-product-showcase` (product demos over painted landscapes) is noted for the design team's paintings work, not copied; it needs its own pictures and scripts, so it waits for that decision.

## Video Shotcraft for ads and videos (Dimitri, Dec 24, 2026)

Weekly R&R scouting found no video or ad skills on the roster. Dimitri picked Video Shotcraft ([Vincentwei1021/video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft), 28.6k stars, Apache 2.0) over Remotion's own skills. It builds promo videos in Remotion from real app screens: 124 shot cards, storyboard, beat sync, sound design and a frame check. Copied as text in `.claude/skills/video-shotcraft/`; read its `ANNA.md` first. The Video team installs Remotion in its own workspace, not in the app. Remotion's official skills ([remotion-dev/skills](https://github.com/remotion-dev/skills)) were not picked; link to them for Remotion basics.

| Role | Skills |
|---|---|
| Video and ads | `video-shotcraft`, with `unslop` on every frame |

