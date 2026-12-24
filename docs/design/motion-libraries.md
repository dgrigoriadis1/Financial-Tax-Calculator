# Motion libraries (Dimitri's Dec 24, 2026 reel)

Dimitri sent a reel listing five code libraries for motion (reel DhSHSuHOnbD, Dec 24, 2026) with: "Important for scroll animations and movement for app can be used with new Claude models and a bit of code". Licences and stars read from GitHub on Dec 24, 2026; GSAP's terms from gsap.com/licensing (modified May 30, 2025).

Anna's app uses no motion library today: all motion is CSS (`docs/design/system.md`, `docs/design/transitions.md`). Adding any library is an install, so it waits on Dimitri's yes.

| Library | Stars | Licence | Fits Anna? | Where |
|---|---:|---|---|---|
| Motion (motion.dev) | 37k | MIT | Yes, first pick | App: springs, sheets, the stack shrinking toward Home, swipe through stacks, the logo A turning into the block on scroll or swipe, shared-element moves. React-native fit for Next.js. |
| GSAP (with ScrollTrigger and SplitText) | 33k | Free "no charge" licence from Webflow, commercial use allowed; not open source | Yes, website only | Website hero and landing story: the stack building as you scroll, text split into lines for the hero. Keep it off app pages to keep them light. |
| Magic UI | 24k | MIT | Partly | Copy single components as code (it's shadcn-style, built on Motion), never the whole kit. Many of its pieces are slop signs (shimmer and glow borders, marquees, sparkles, gradient text, number tickers on every figure). Design picks; each copied piece passes `unslop`. |
| Three.js | 123k | MIT | Not now | 3D was ruled out for the website intro (Dec 21). Kept for later only if Design proposes a 3D stack and Dimitri approves. |
| p5.js | 25k | LGPL-2.1 | No | Generative art backgrounds, which Dimitri called "childish" with no meaning (Dec 22). |

## Scroll motion and slop sign 19
Sign 19 bans generic sections fading in as you scroll. That stays. What Dimitri asks for here is motion tied to the scroll that shows something real: the stack building, the logo A becoming the block, a large title shrinking into the top bar. That is allowed when Design specs it, with these limits:
- It moves with the user's own scroll or swipe (scrubbed), never plays on its own when a section enters.
- It explains the stack or the user's own data. No decoration.
- Anna's timing tokens still hold for taps and sheets (under 400 ms). Scrubbed motion has no duration of its own.
- Reduce motion: everything shows in its end state with no movement.
- Never horizontal scroll (Dec 19 rule). Phones keep 60 fps; test on a mid-range phone.

## Next steps
1. Design mocks the scroll moments above on the canvas (stack build on the website, logo A to block, collapsing title).
2. With Dimitri's yes, Build adds Motion to `web/` first; GSAP only when the website hero is built.
