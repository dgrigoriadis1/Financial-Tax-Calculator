# When things go wrong: Anna's resilience checklist

From Dimitri, Dec 19, 2026, on a reel listing what breaks apps in real life: "Security and crashing fixes, should be accounted for in back end always". The back end and security role checks every pull request in its scope against this list, the builder builds to it, and the tester tests it.

| # | What goes wrong | What Anna must do | How it's tested |
| --- | --- | --- | --- |
| 1 | Connection drops or switches (Wi-Fi to data) mid-action | Keep what the person typed; say "You're offline, we'll try again" and retry the save when back online; never lose a budget or profile edit | Browser test with the network cut during a save |
| 2 | Very slow connection (3G) | Show the page shell and a skeleton at once; anything the browser can compute (tax, cards) shows without waiting for the server | Browser test with throttled network |
| 3 | Hotel or café Wi-Fi returns a sign-in page instead of data (HTML where JSON was expected) | Check the response before reading it; show "Your network is blocking Anna" instead of a crash | Unit test: the fetch helper given HTML |
| 4 | The server or Supabase takes 30 seconds (or the free project is waking up) | Time out after about 10 seconds with a clear message and a Try again button; never an endless spinner | Unit test with a delayed response |
| 5 | An outside service is down (an AI provider later, an email service later, a card issuer's page) | That one part says it's unavailable; the rest of the page works | Test with the service mocked as failing |
| 6 | The same request arrives twice (double tap, retry) | Saves are idempotent: upsert by id, buttons disabled while their own request runs, joining a shared budget twice adds one member | Test sends the same save twice |
| 7 | Sign-in expires mid-session | Keep the unsaved changes in the browser, ask to sign in again with the email link, then finish the save | Browser test with the session cleared mid-edit |
| 8 | An image never loads (card art, logos) | A sized placeholder with the card's name; the layout doesn't jump | Test with the image URL failing |
| 9 | The server errors and the page shows nothing | Every route has an error screen with what happened in plain words and a way back (`error.tsx`, `not-found.tsx`); no blank screens; no personal data in the message | Browser test forcing a server error |
| 10 | A link or reminder points to something deleted (a shared budget left, a removed plan) | A friendly "This was removed" page, not a crash | Test opening a deleted item's link |
| 11 | Connection lost right after a payment | Not applicable while Anna is free and takes no payments; applies before any paid plan: confirm on the server, show the real status, never charge twice. Full payment rules: `docs/SECURITY-LAUNCH.md`, Payments (P1 to P13) | Added when payments are built |
