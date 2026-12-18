# Design to build hand-off: ideas from Dimitri's saved reels (Dec 17, 2026)

Dimitri shared 8 Instagram reels on Dec 17 and asked the design team to use what fits and pass the rest to the build team. Nothing here is approved to install, buy or ship, and the look itself is still Dimitri's pick, so build none of it until he chooses; anything that adds a dependency, a service or a cost needs his yes first.

## Already drawn on the Anna theme options canvas (Stack Liquid page)
- "How Anna moves": tap a layer to open it, swipe between layers, bottom sheet edit, press and hold a number for the math, pull down for search (Cmd+K on computer), press feedback and an Undo toast.
- "Anna's parts kit": bottom sheet, toast, segmented control, floating add button, chips, badge, empty state, stepper, carousel with page dots, sticky header, popover, progress ring, loading skeleton, copy button, show and hide amounts, hover and focus states. Use these names in components so pages are built from the same pieces.
- Canvas: https://claude.ai/artifact/D2ECoArzKLM7nFuiaWJnmb

## For the build team (from the reels, not yet decided)
- Site and app basics from a "20 features" reel: site search, dark mode toggle, contact button, loading animations (skeletons), sticky headers, cookie banner (only if Anna sets non-essential cookies), hover states, progress bars, password show toggle, mobile menu, copy buttons.
- Animation and component libraries named in a reel (check licences and bundle size before adding any): Animate UI (animated shadcn components), Vengeance UI, Uiverse, Forge UI (Motion and GSAP blocks), UI Lora.
- Landing page effects from a "9 website effects" reel (fluid simulation, image trail, and others): for a future marketing page only, not inside the app, and always with a reduce-motion fallback.
- Reels about Claude Code tooling (repos for SEO audits, diagrams, self-hosting, agent teams, and turning YouTube videos into skills): not design. Any install needs Dimitri's yes.

## Accessibility notes to keep
- Every gesture needs a button or keyboard path too (swipe has arrows, hold has a tap on the info dot).
- Respect Reduce motion and the Display settings glass level.

## Added Dec 18: one base look with switchable variants (Dimitri's direction)
- Base: the Stack family layout. Variants in Display settings: Stack Liquid (default, dark), Stack Glass (light), Stack Night (dark), Stack Ice (light), Stack Ember (dark). Plus 6 accent colours, glass level (Match device or set my own), and Light and dark that can follow the device (light: Glass or Ice; dark: the picked look).
- Colour sets: `docs/design/look-tokens.json`. Build each as CSS variables under a data-look attribute; save the choice to the user's profile.
- Text contrast was checked against solid colours (all 5.8:1 or higher). Glass over the coloured backgrounds still needs an automated contrast test per page per look, plus screenshot comparisons per look.
- Respect prefers-color-scheme, prefers-reduced-transparency, prefers-contrast, prefers-reduced-motion and larger text on top of any look.
