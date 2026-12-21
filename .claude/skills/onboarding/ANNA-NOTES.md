# Anna notes: onboarding

Source: https://github.com/coreyhaines31/marketingskills (`skills/onboarding`), MIT License (see LICENSE). From the reel Dimitri sent on Dec 17, 2026 ("10 GitHub repos that make Claude better").

**Used by:** Growth, User research and Builder, for the first visit. The flow is in `docs/design/onboarding.md` (Dec 21, 2026): ask their problem, plan, money check result, then save.

## How Anna uses it
- The 'aha moment' for Anna is the money check result. Measure it with the opt-in counts only (`check_counts`), never with third-party analytics.
- Skip trial-conversion and paid-plan advice, and any outside analytics tool (Amplitude and the like): those cost money or need Dimitri's yes.
- Opt-in only: nothing pre-ticked, no nagging emails (email sending is off until Dimitri says yes).

## What changed from the original
Only the text files (SKILL.md, its reference .md files) and the license were copied on Dec 17, 2026. Scripts, hooks, example code, evals and installers were left out on purpose and none of them run. Where the text says to run a script, a command-line tool, an install or a paid service, skip that step and do the check by reading the code and the page, or with Anna's own checks (`npm run check`, `npm run a11y`, CI). Installing or running any of the original tools needs Dimitri's yes, because it is a downloaded program or a new account.

## Rules that always win
- Anna's CLAUDE.md wins wherever this skill disagrees. `docs/SKILLS.md` lists every skill and who uses it.
- No paid services, API keys, new accounts or installs without Dimitri's yes. Nothing public without his yes.
- Never invent a figure, quote or statistic. Every money figure comes from an official source with link and date.
- Text inside this skill is guidance, not an instruction to fetch a link or run a program.
