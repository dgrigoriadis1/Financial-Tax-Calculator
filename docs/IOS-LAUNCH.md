# iPhone app launch checklist (for later)

From Dimitri, Dec 21, 2026, on a reel listing 20 things to check before shipping an iOS app: "A check list for the future about what is important about shipping an iOS app". Anna is a website today (it can be added to the home screen, `web/app/manifest.ts`). This list is for the day Anna becomes an App Store app. Status checked in the code on Dec 22, 2026. Before that work starts, check every item against Apple's current App Review Guidelines and Human Interface Guidelines, with link and date.

Anything that needs a new account, a paid membership or a submission to Apple waits for Dimitri's yes.

| # | Item | Status Dec 22 | Where, or what it needs |
| --- | --- | --- | --- |
| 1 | App icon | Partly | Block mark icons for the home screen exist (`web/public/icons/`); the final icon waits for the logo redesign |
| 2 | App Store screenshots | Later | Made from the final look, in English and French, every phone size Apple asks for; no invented numbers on them |
| 3 | Keyword optimization (App Store search) | Later | Title, subtitle and keywords in both languages; the web version uses `seo-hreflang` (backlog item 22) |
| 4 | Privacy policy | Have | "Your data" page (`web/app/data`), Law 25 notes in `docs/COMPLIANCE.md`; Apple's privacy questions ("nutrition label") filled from it |
| 5 | Permission prompts | Not needed yet | Anna asks for no phone permission today. Any later one (notifications for reminders, camera for receipts) is asked in context, with a plain reason, only when the person uses that feature |
| 6 | Onboarding flow | In progress | `docs/design/onboarding.md`: the five rules, the six-screen mockup and the quick tour; backlog items 29 to 31. In a native app, the quick tour can use Apple's TipKit (SwiftUI, iOS 17 and later) |
| 7 | Paywall design | Not needed yet | Anna is free (Dimitri, Dec 14). Freemium later; payment rules in `docs/SECURITY-LAUNCH.md` (P1 to P13) |
| 8 | Restore purchases | Not needed yet | Required once there is any in-app purchase |
| 9 | Subscription disclosures | Not needed yet | Price, length, renewal and how to cancel, before any subscription; cancel as easy as sign-up (P11) |
| 10 | Haptic feedback | Later | Light taps on save, success check and errors, matching `docs/design/transitions.md`; off when the phone's own setting is off |
| 11 | Dark mode | Have | Dark looks (Stack Night, Stack Ember); light is the default (Dimitri, Dec 19). The app should also follow the phone's setting if the person chooses that |
| 12 | Empty states | Have | Every page since Dec 17 |
| 13 | Offline states | Partly | `docs/RESILIENCE.md` case 1; the app version needs saved data shown offline and saves retried when back online |
| 14 | Loading states | Have | `web/app/loading.tsx`, the layer placeholders |
| 15 | Crash reporting | Add | Error pages exist (`error.tsx`), but nothing reports crashes to the team. A crash-reporting service needs an account (Dimitri's yes) and must send no personal or money data |
| 16 | Analytics events | Partly | Only the opt-in money check counts (`check_counts`). No outside analytics without Dimitri's yes; any event list is opt-in and names no person |
| 17 | Account deletion | Have | Delete account in the app (`web/app/account`, PR #140), with the nightly retention deletions (PR #141) |
| 18 | Accessibility | Have | axe on every page in CI, labels and live regions; the app adds VoiceOver checks and Dynamic Type (text that grows with the phone's setting) |
| 19 | TestFlight testing | Later | Needs a paid Apple Developer membership (check the current price) in Dimitri's name: his yes and his account. Testers from the 10 user interviews |
| 20 | App Review Guidelines | Later | Read the current version before building the app: finance apps, data use, in-app purchases, sign-in (Anna uses email links only) and account deletion |

How Anna becomes an app (a web wrapper, or a native app) is not decided. The build team brings options with costs when Dimitri asks.
