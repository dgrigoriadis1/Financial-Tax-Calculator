/**
 * Which layout a screen gets (design hand-off step 10, Dec 22, 2026: "pill + two columns from 1024 px wide
 * with touch; a mouse and keyboard at that width gets the computer layout"; "iPad upright uses the phone
 * layout with wider margins").
 *
 * - phone: up to 820 px wide, any pointer. The floating pill, the folded top menu, the phone opening screen.
 * - tablet: 821 to 1023 px with a touch pointer (an iPad held upright). The phone layout with wider margins.
 * - wide-touch: 1024 px and wider with a touch pointer (an iPad held sideways). The app look, wide: stacks
 *   listed on the left (360 px) and the tapped one open on the right, with the pill centred, 420 px wide.
 * - computer: wider than 820 px with a mouse or trackpad. The top menu and the computer website hero.
 *
 * The CSS can't import this, so app/globals.css repeats the media queries below word for word, and
 * tests/layout.test.ts checks that they match.
 */
export type Layout = "phone" | "tablet" | "wide-touch" | "computer";

/** The widest phone layout; the top menu folds at this width. */
export const PHONE_MAX = 820;
/** From this width, a touch screen gets the wide app layout. */
export const WIDE_TOUCH_MIN = 1024;

export function layoutFor(width: number, coarse: boolean): Layout {
  if (!(width > PHONE_MAX)) return "phone";
  if (coarse) return width >= WIDE_TOUCH_MIN ? "wide-touch" : "tablet";
  return "computer";
}

/** The floating pill shows on every layout but the computer's. */
export const pillShows = (layout: Layout) => layout !== "computer";
/** The phone opening screen (logo, phone, slogan, Start) on phones and an iPad upright; the computer hero elsewhere. */
export const openingFor = (layout: Layout): "phone" | "hero" => (layout === "phone" || layout === "tablet" ? "phone" : "hero");

/** The same rules as media queries, as they appear in app/globals.css. */
export const MEDIA = {
  /** Phone layout: phones, and an iPad upright. */
  phoneLike: "(max-width: 820px), (max-width: 1023px) and (pointer: coarse)",
  /** Where the pill shows: phones and every touch screen. */
  pill: "(max-width: 820px), (pointer: coarse)",
  /** An iPad held sideways, or any touch screen 1024 px and wider. */
  wideTouch: "(min-width: 1024px) and (pointer: coarse)",
  /** An iPad upright: the phone layout with wider margins. */
  tablet: "(min-width: 821px) and (max-width: 1023px) and (pointer: coarse)",
  /** Where the computer hero shows (a computer, or an iPad sideways): its top bar turns into the slim glass pill (backlog 37). */
  hero: "(min-width: 1024px), (min-width: 821px) and (pointer: fine)",
} as const;
