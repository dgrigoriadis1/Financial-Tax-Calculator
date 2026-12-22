# First run (onboarding)

## Five rules (Dimitri, Dec 21, 2026: "Very important rules for on-boarding very good and should be noted")

From a reel on how to tell an onboarding is badly made. Every first-run screen follows these; the tester checks them before passing any change to `/start` or the first screen.

| # | Rule | What it means for Anna | At `/start` (Dec 21, after the setup-step3 PR) |
| --- | --- | --- | --- |
| 1 | Never ask their name | No name field anywhere in the first run; Anna addresses no one by name until they add it in Profile, if ever | Met |
| 2 | The welcome screen says what the app does, not just sign-in buttons | First screen: what Anna does in a line or three, then one Start button; "I already use Anna" is a quiet link | `/start` meets it; the home page's first screen still to check |
| 3 | One question per screen | Help with, then province, then pay, each on its own screen; a goal is added one detail per screen (kind, then cost, then date), with Skip on each | Met: help with, then province, salary, pay schedule, RRSP (only if tax was picked), the setup questions (credit card, where you live, investments or work pension, shared costs; each only when not already known), plan, last look. Skip and Back on each, "Step n of N", focus on each heading |
| 4 | Inputs that feel native | Big tappable rows for a short list (provinces), not a dropdown; money in a text field with the number keypad (`inputMode="numeric"`) and formatting as they type, not a `type="number"` spinner; email with `type="email"` and `autocomplete="email"` | Met: province and pay schedule are rows to tap (goal kind and pace too, in part 2); money is a text field with `inputMode="decimal"`, grouped as typed (`components/MoneyInput.tsx`) |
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
| Find benefits I'm missing | Benefits |
| Pick a better credit card | Cards (and the card question is skipped) |
| Pay off debt | Budget, with debts |
| Save for a home or a goal | Savings room, goals |

Rules: answers are saved only in the browser until the person saves; nothing is sent to anyone; the answers can be changed later in Your stacks; every screen fits the phone width with no sideways scroll; motion follows `docs/design/system.md` and `docs/design/transitions.md`.

## Setup decisions (design team, Dec 21, 2026, `anna-design/handoff/step3-setup.md`)

- **The last look leads with the money check** ("Lead with the check", Dec 13): "Anna found $X a year" from the money check engine, its top three finds each with a source and date, then take-home as one line ("$2,227 lands each payday"). Nothing found yet: "Nothing missed so far", with take-home as the headline. The main link opens the money check ("See the full money check": the design's "See what Anna found" would put the red Anna on the green button); "Go to my home" and saving by email are quiet.
- **Stacks:** What Anna found, Take-home, Budget and Profile are always on. Pay less tax and Save for a goal start Savings room, Pay off debt starts Your next $1,000 and Net worth, a goal starts Goals, Pick a better credit card starts Cards, Find benefits starts Benefits; Know where my money goes points to Budget, already on. The rest are suggested on the dashboard once the profile has something for them.
- **Setup questions (step 3 part 2, Dec 21; changed Dec 22):** after salary, pay schedule and RRSP, four screens, one question each, rows to tap, Skip and Back, nothing pre-picked. Each is asked only when the profile or help answers don't already answer it. Under every answer sits a one-line hint in small muted text (13 px `--text-sm`, weight 500, line height 1.4 `--leading-caption`, 4 px under the answer, inside the same tap area; design hand-off step 5, Dec 22), read out with the answer (`components/ChoiceRow.tsx`, `aria-describedby`), in English and French. Dimitri, Dec 21, 2026: "I would also explain possible answers in very small under the question options just so people can understand how to answer it".

| Question | Rows, with the hint under each | Turns on | Skipped when |
| --- | --- | --- | --- |
| Do you pay with a credit card? | Yes ("Anna checks which card pays you the most for what you buy."), No ("You can add a card any time.") | Cards (best card for each spend) | "Pick a better credit card" was picked, or a card is already in the profile |
| Where do you live? (the home; the earlier province screen now reads "Which province do you live in?" so no two screens share a heading; hint: "Your home is usually your biggest cost, so this sets up your budget.") | I rent ("Rent goes in your budget, and Anna tracks your FHSA room."), I own, with a mortgage ("Anna shows what a rate change would cost you."), I own it outright ("Your home counts toward your net worth."), I live with family ("Anything you pay toward the home can go in your budget.") | Rent: Budget (rent line) and Savings room (FHSA). Mortgage: Rate change and Net worth (the mortgage). Own outright: Net worth (the home's value). Live with family: Budget only. Budget is always on from the start | The profile already has a mortgage (answers I own, with a mortgage) or rent paid (answers I rent) |
| Do you have investments or a pension through work? | Investments ("Stocks, ETFs or funds, in a TFSA, RRSP or regular account."), A pension through work ("A plan your employer pays into."), Both ("Anna tracks the two together."), Neither ("You can add them later.") | Investments: Capital gains and Pension. A work pension: Pension | Never |
| Do you share costs with someone? | Yes ("Rent or bills with a partner, family or roommates. Each of you sees your own part."), No ("You can set up a shared budget later.") | Shared costs | Already in a shared budget |

  Answers are kept in the profile (`setup`; the home answer in `setup.housing` as `rent`, `mortgage`, `owned` or `family`, read through zod with `.catch` so older saves still read). A stack switched off on the plan screen stays a suggestion on Home.
- **Who lives with you comes later (Dimitri, Dec 21, 2026):** "it might be a waste to ask one on who else is in the household. I think that's something that could come later if you want to add a shared budget or if you're splitting with a wife or you want to add savings for a kid as a part of your net worth RESP". It's no longer a first-run question. It's asked where it matters: Benefits (partner, partner's income, children by age), Family (children's RESPs, through Savings room, and its quick question), the shared budget (inviting someone). The Benefits stack on Home says to add a partner or children when the profile has none; children without ages are still asked for there. A partner or children already in the profile still start Family and Benefits.
- **Hints on the other lists:** "What do you want help with?", the goal kinds, the pace and the pay schedule carry the same one-line hints, and so do part 2's four questions (what you want, how far ahead, what's next, pace).
- **Source line:** one plain sentence, no separator: "Entered by you in your profile", "Linked from TD chequing, updated today", "Worked out from your profile".

## Goals (Dimitri, Dec 21, 2026: "Add it now")

Dimitri: "part of the onboarding should talk about goals, what goals they want to set 5-10 years from now, how do they want achieve them, and do they wanna meet those goals aggressively or kind of land somewhat around those goals". Canvas: "Goals and planning" (four onboarding screens, budget on phone and desktop).

First built at `/start` (backlog item 30). Since Dec 22, 2026 (design hand-off step 7, Dimitri Dec 21: the first setup is the same for everyone) `/start` asks no goal questions: goals are added in Part 2 below, and the goal screens in this table are no longer in the first run. Goals already saved stay in the profile and in Your goals.

| Screen | What it does |
| --- | --- |
| What are you working toward? | One goal at a time, one detail a screen: kind (trip, emergency fund, first home, car, pay off debt, retire early, something else), then what it costs, saved so far, month and year (up to 10 years). Skip is always there |
| How hard do you want to push? | For that goal, two rows with its monthly amount for each: Push hard (lands on its date) or Land close (up to a quarter of the time later, never more than a year; less each month). Nothing pre-picked; the pace can be changed later. Then "Add another goal?" |
| Your plan | The stacks the answers start, each switchable, and each goal with its monthly amount and the total |
| Province, salary, pay schedule | One screen each (rows, a money field, rows); RRSP next if they asked for help with tax |
| Your first look | The money check first, take-home a payday second (see Setup decisions); saving by email is a quiet option there |

In the budget, Your goals edits the same goals and checks them against spending: above or under what the goals need, by how much, the everyday limit that keeps every goal on pace, and when each goal lands at today's spending. Spending is typed or applied from a statement; the canvas's live bank lines wait for Dimitri's yes on bank sync.

## Part 2: after you're in (Dimitri, Dec 21, 2026; design hand-off step 4, item 4)

Dimitri: "the on-boarding part needs to be realistic so there needs to be the same on-boarding for each person at the beginning. what we can do after is add a second portion of the on-boarding after you've entered into the platform where it asks more simple questions, again following the same format of not overloading the person, framing it about goals and what they want out of it". Canvas: page "Goals and planning", board "After setup: four quick questions about your goals".

Part 1 is `/start` above, the same for everyone. Part 2 is a card on Home once the profile has something in it: "Four quick questions about your goals", with Answer them and Not now. It never blocks the page; Not now puts it away and Settings ("Your goal questions") brings it back or answers it again. Built in `components/GoalsIntro.tsx` and `lib/profile/aims.ts`.

| Screen | What it does |
| --- | --- |
| What do you want from Anna most? | Rows: get the basics in order, see all my money in one place, make every dollar work harder, each with one line on what it means |
| How far ahead are you planning? | About a year, about 5 years, 10 years or more |
| What's on your mind next? | A goal kind (trip, emergency fund, first home, car, pay off debt, retire early, something else) or nothing big right now; picking a kind they don't have yet shows an optional "What it costs", spread to the horizon, and the optional "Explain your goal in a few words" (idea 29), kept as the goal's note |
| How hard do you want to push? | Only when there's a goal: Push hard or Land close, each with what all their goals take a month |
| Your plan | Each goal with its monthly amount and the total, which stack Home now starts with, then See my budget or Back to Home |

Same five rules: one question a screen, Skip and Back, "Goals: n of N", focus on each heading, nothing pre-picked, no name. Answers go into the profile's `aims` field as they're given. Finish adds the goal (if they don't already have one of that kind), sets the pace on every goal, turns on Goals and puts first the stacks that fit one of three internal profiles (the strategy plan's archetypes). That profile is worked out from the answers each time and is never stored, shown or named; it only changes the order of stacks the person already has, keeps their pin first and never brings back a stack they turned off.

## Full-screen tools and profile-first finds (design hand-off step 4, items 5 and 6)

- Every tool page fills at least one screen (about 900 px on a computer, the full phone height). A thin page ends with "One quick question" (`components/QuickQuestion.tsx`): rows to tap, one plain reply, and a link to the page that adds the answer to the profile or a move to the field on the page that does. Picking sends nothing. Built on rate change, family, feedback ("While you're here") and capital gains before a file is loaded.
- Finds and notices are facts about the person's own picture or readiness for their next decision, never a push to buy or switch: "Your card earns $X a year less than the top-ranked one for your spending", "Cards ranked for your spending". The no-affiliate line stays. `web/tests/profile-first.test.ts` guards it in both languages.

## Quick tour after the setup questions (Dimitri, Dec 22, 2026)

Dimitri, on a reel about a walkthrough after sign-up: "This is a great idea for after people filling in their questions, showing a quick 30sec worth of where to tap, what it means, which is the end of the quickest way to onboard". Mockup: the "Quick tour" artboard on the onboarding canvas.

- **When:** once, right after the setup questions, on the real home screen. About 30 seconds.
- **Superseded by design hand-off step 9 (Dec 22, 2026), which is what is built:** Your stacks (first stack), What's left (Budget stack), Get around (pill, or top menu on computers), Your profile (Profile tab, or the top menu's Profile link); "1 of 4"; Settings "Replay the tour". The first ideas below are kept for the record.
- **Four tips, one at a time,** each pointing at the real thing with the rest dimmed: 1 swipe between stacks, 2 the floating tab bar, 3 add or remove a stack, 4 where every number comes from (its source and date).
- **Each tip:** a short title and one line, "Tip 1 of 4", Next and Skip tour. Skipping or finishing never shows it again; Settings has "Show the tour again".
- **Built in Anna's own code,** a small component with no new library. TipKit is Apple's built-in version for a native iPhone app (SwiftUI, iOS 17 and later), so it goes on the iPhone checklist for later (`docs/IOS-LAUNCH.md`).
- **Accessible:** focus moves into each tip, Escape skips, Tab stays inside the tip, the highlighted item keeps its own label, and Reduce motion makes tips appear without movement.
- **Follows the five rules above:** no question in the tour, nothing asked, and it never blocks the person from using the app.
