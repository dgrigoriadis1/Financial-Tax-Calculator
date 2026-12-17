# Skills and outside methods at Anna

When each skill is used, and the evidence a pull request shows, is in CLAUDE.md ("When each skill is used").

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
