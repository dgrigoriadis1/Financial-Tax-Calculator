# The ten UX laws Anna is built by

From Dimitri, Dec 19, 2026, on a reel listing ten laws of app design: "This one is not only crucial for design, but outlines laws that affect how we build out, must be take into account". The laws are well known in UX (collected at lawsofux.com); the wording and the Anna rules below are the team's own.

Every new or changed screen is checked against this list: the builder before building, design prep when reviewing, the tester before passing it. The pull request's "Skills used" section names any law that didn't apply and why. Where a law and an existing CLAUDE.md rule pull apart, the CLAUDE.md rule wins and the conflict goes to Dimitri.

| # | Law | What it says | What it means at Anna | Check |
| --- | --- | --- | --- | --- |
| 1 | Hick's law | The more choices on a screen, the slower people decide | One main action per screen. Secondary actions are quieter (text buttons, a menu) | Count the primary buttons: one |
| 2 | Fitts's law | Big targets close to the thumb get tapped more | On phones the main action sits at the bottom, full width or large, inside thumb reach; tap targets at least 44 by 44 px | Measure in the browser test at phone width |
| 3 | Jakob's law | People expect an app to work like the apps they already use | Standard patterns: bottom tab bar, back where they expect it, pull to refresh, swipe between stacks. Don't reinvent the tab bar | Name the familiar pattern used |
| 4 | Miller's law | People hold only a few things in mind at once | Break long forms into short steps; a stack shows a summary and one tip, not everything; group numbers in threes or fours | No form step with more than about 5 fields |
| 5 | Peak-end rule | People remember the best moment and the last one | Make the money check result and the last onboarding screen feel like a win: the dollar amount found, clearly, first | The end screen leads with the result |
| 6 | Doherty threshold | Under about 0.4 seconds feels instant | Show something the moment they tap: press state, skeleton, or the answer computed in the browser while the server confirms | Feedback within 400 ms in the browser test |
| 7 | Tesler's law | Complexity never disappears, it only moves | Anna carries it, not the user: reuse the shared profile, fill in what's known, compute instead of asking | No field asks for what the profile already has |
| 8 | Aesthetic-usability effect | Good-looking apps feel easier to use | Polish is part of the work, within Dimitri's chosen look and the unslop checklist | Unslop checklist run |
| 9 | Von Restorff effect | The one thing that looks different gets remembered | The accent colour of the chosen look marks the main action only. The word Anna in Anna red stays (brand rule) | Accent used on one action per screen |
| 10 | Goal-gradient effect | People speed up near the finish | Show progress through multi-step flows. A bar may start part-filled only for steps truly done (for example "profile started"); never fake progress (no dark patterns) | Progress shown, and only real steps count |
