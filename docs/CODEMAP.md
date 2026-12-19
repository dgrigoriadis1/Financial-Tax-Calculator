# Code map (Graphify), trial from Dec 19, 2026

Dimitri chose "Try it" on Dec 19, 2026, after his reel on Graphify, to cut how much of Claude's usage the team spends re-reading files.

**What it is:** [Graphify](https://github.com/Graphify-Labs/graphify) (Apache-2.0), an open-source program that turns the code in `web/` into a map of every function, type and file and how they connect. Building the map reads the code locally (tree-sitter), uses no Claude usage and sends nothing out. It takes about 3 seconds for Anna's code.

**Set up, once per session** (only the code parser runs; no hooks, no hosted account, no semantic pass over docs):

```
uv tool install graphifyy   # skip if `graphify --version` already works
cd web && graphify update .
```

The map lands in `web/graphify-out/`, which git ignores, so every session builds its own fresh copy.

**Use it before opening code files** to find where something lives or what a change touches:

```
graphify query "how is the card optimizer value computed"   # ~2,000-token answer with file:line for each piece
graphify explain "calcCardValue"                            # one function and what it connects to
graphify path "CardOptimizer" "calcCardValue"               # how two things connect
```

Then open only the file you'll change. Example (Dec 19): the card-value question above came back in about 6.5 KB with exact lines, against about 22.5 KB to read the three files it points to.

**The trial:** the builder, fixer, tester and security roles use it on every job. Each cycle's STATUS entry notes under "Resources used" whether the map was used and how many code files were opened. After a week of cycles the lead reports to Dimitri whether it cut usage; if not, it comes out (delete this file and the lines that point to it).
