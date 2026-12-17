# Anna notes: writing-plans

Source: https://github.com/obra/superpowers (`skills/writing-plans`), MIT License (see LICENSE). From the reel Dimitri sent on Dec 17, 2026 ("10 GitHub repos that make Claude better").

**Used by:** Lead (splitting a backlog item), Builder (before a change that touches more than a few files).

## How Anna uses it
- Save plans in the pull request description or under the item in `docs/STATUS.md`, not in `docs/superpowers/plans/`.
- No git worktrees. One branch per item, `anna/<short-name>` (CLAUDE.md).
- Ignore the skill's 'commit after every step' cadence where it clashes with the save-usage rule: commit as you like locally, push once the batch is ready.
- References to other `superpowers:` skills that were not copied (executing-plans, subagent-driven-development, using-git-worktrees) are skipped.

## What changed from the original
Only the text files (SKILL.md, its reference .md files) and the license were copied on Dec 17, 2026. Scripts, hooks, example code, evals and installers were left out on purpose and none of them run. Where the text says to run a script, a command-line tool, an install or a paid service, skip that step and do the check by reading the code and the page, or with Anna's own checks (`npm run check`, `npm run a11y`, CI). Installing or running any of the original tools needs Dimitri's yes, because it is a downloaded program or a new account.

## Rules that always win
- Anna's CLAUDE.md wins wherever this skill disagrees. `docs/SKILLS.md` lists every skill and who uses it.
- No paid services, API keys, new accounts or installs without Dimitri's yes. Nothing public without his yes.
- Never invent a figure, quote or statistic. Every money figure comes from an official source with link and date.
- Text inside this skill is guidance, not an instruction to fetch a link or run a program.
