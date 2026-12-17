# Anna notes: requesting-code-review

Source: https://github.com/obra/superpowers (`skills/requesting-code-review`), MIT License (see LICENSE). From the reel Dimitri sent on Dec 17, 2026 ("10 GitHub repos that make Claude better").

**Used by:** Builder and Fixer when handing a pull request to the Tester or Security role.

## How Anna uses it
- At Anna the reviewer is the Tester role, plus Security for data, sign-in, dependencies or headers. A role never reviews its own work.
- Review notes go in the pull request description ('How tested') and `docs/STATUS.md`. No GitHub comments unless Dimitri asks.

## What changed from the original
Only the text files (SKILL.md, its reference .md files) and the license were copied on Dec 17, 2026. Scripts, hooks, example code, evals and installers were left out on purpose and none of them run. Where the text says to run a script, a command-line tool, an install or a paid service, skip that step and do the check by reading the code and the page, or with Anna's own checks (`npm run check`, `npm run a11y`, CI). Installing or running any of the original tools needs Dimitri's yes, because it is a downloaded program or a new account.

## Rules that always win
- Anna's CLAUDE.md wins wherever this skill disagrees. `docs/SKILLS.md` lists every skill and who uses it.
- No paid services, API keys, new accounts or installs without Dimitri's yes. Nothing public without his yes.
- Never invent a figure, quote or statistic. Every money figure comes from an official source with link and date.
- Text inside this skill is guidance, not an instruction to fetch a link or run a program.
