# First run (onboarding)

## Five rules (Dimitri, Dec 21, 2026: "Very important rules for on-boarding very good and should be noted")

From a reel on how to tell an onboarding is badly made. Every first-run screen follows these; the tester checks them before passing any change to `/start` or the first screen.

| # | Rule | What it means for Anna | Today at `/start` (Dec 21) |
| --- | --- | --- | --- |
| 1 | Never ask their name | No name field anywhere in the first run; Anna addresses no one by name until they add it in Profile, if ever | Met |
| 2 | The welcome screen says what the app does, not just sign-in buttons | First screen: what Anna does in a line or three, then one Start button; "I already use Anna" is a quiet link | Check the home page's first screen too |
| 3 | One question per screen | Help with, then province, then pay, each on its own screen; a goal is added one detail per screen (kind, then cost, then date), with Skip on each | Not met: the taste screen asks province and pay together; a goal asks four things at once |
| 4 | Inputs that feel native | Big tappable rows for a short list (provinces), not a dropdown; money in a text field with the number keypad (`inputMode="numeric"`) and formatting as they type, not a `type="number"` spinner; email with `type="email"` and `autocomplete="email"` | Not met: province is a dropdown, pay is a number spinner |
| 5 | Ask their goal, not a feature tour | The first question is what they want help with; no slides about features | Met |


From Dimitri, Dec 21, 2026, on a reel about app onboarding: "Great point about on-boarding this will be crucial, and also mock up what it's going to look like for our platform in our design". Mockup: https://claude.ai/artifact/TJFVgJhVQQx5UMJ4aW7vCL (six phone screens since Dec 21 evening: Stack Liquid first screen, Stack Glass after).

The reel's three points and Anna's version (Anna is free, so its paywall step becomes "save with an email"):

| Reel | Anna |
| --- | --- |
| Ask their problem; use the answers to shape the rest | Screen 2: "What do you want help with?" Pick up to three of: pay less tax, know where my money goes, find benefits I'm missing, pick a better credit card, pay off debt, save for a home or a goal. Nothing preselected. Each answer maps to a stack |
| Make them commit to fixing the problem, not to the app | Screen 3: "Your plan" names their problem and shows the stacks it starts (Profile always on, the rest switchable), plus an optional goal. No pressure, no countdowns, no streaks (CLAUDE.md: no dark patterns) |
| Give a taste of the fix before asking for anything | Screen 4: the money check result before any account ("Lead with the check", Dec 13). Every figure from the real calculators, with source and date |
| Paywall once they see it works | Screen 5: email sign-in link only to save; "Keep going without saving" always there |

Answers to stacks (starting set; the design team can change it):

| Answer | Stacks it starts |
| --- | --- |
| Pay less tax | Take-home and tax |
| Know where my money goes | Budget |
| Find benefits I'm missing | Benefits check |
| Pick a better credit card | Cards |
| Pay off debt | Budget, with debts |
| Save for a home or a goal | Savings room, goals |

Rules: answers are saved only in the browser until the person saves; nothing is sent to anyone; the answers can be changed later in Your stacks; every screen fits the phone width with no sideways scroll; motion follows `docs/design/system.md` and `docs/design/transitions.md`.

## Goals (Dimitri, Dec 21, 2026: "Add it now")

Dimitri: "part of the onboarding should talk about goals, what goals they want to set 5-10 years from now, how do they want achieve them, and do they wanna meet those goals aggressively or kind of land somewhat around those goals". Canvas: "Goals and planning" (four onboarding screens, budget on phone and desktop).

Built at `/start` (backlog item 30), after "What do you want help with?":

| Screen | What it does |
| --- | --- |
| What are you working toward? | Add goals: kind (trip, emergency fund, first home, car, pay off debt, retire early, something else), what it costs, saved so far, month and year to reach it (up to 10 years). Skip is always there |
| How hard do you want to push? | Shown only when a goal needs money. Two choices with this month's total for each: Push hard (every goal lands on its date) or Land close (each lands up to a quarter of the time later, never more than a year; less each month). Nothing pre-picked; each goal's pace can be changed later |
| Your plan | The stacks the answers start, each switchable, and each goal with its monthly amount and the total |
| A first look at your month | Salary and province give take-home a month (tax calculator figures) and what's left after the goals |
| Save your plan | Email sign-in link, or keep going without saving (to the budget) |

In the budget, Your goals edits the same goals and checks them against spending: above or under what the goals need, by how much, the everyday limit that keeps every goal on pace, and when each goal lands at today's spending. Spending is typed or applied from a statement; the canvas's live bank lines wait for Dimitri's yes on bank sync.
