/**
 * The opening's background footage (design hand-off step 10, Dec 22, 2026), the same clips behind the phone opening
 * and the computer hero (Dimitri, Dec 22, 9:41 AM: "the same background B roll on the website and the actual hero
 * page of the app").
 *
 * Two loops cut by the Video thread (Dec 22, round 2): one upright for phones and an iPad upright, one wide for the
 * computer hero and an iPad sideways. Each is 8.4 s: three 2.8 s clips with hard cuts, no sound. Files live in
 * web/public/opening/. Every clip is from Pexels, free under the Pexels licence; the credits are in docs/CREDITS.md
 * and the footer. Pexels gives no model releases, so nothing on the page may suggest the people in the clips use or
 * endorse Anna (docs/design/opening-screen.md, footage rule).
 */

/** Pexels licence page, checked Dec 22, 2026. */
export const PEXELS_LICENCE = "https://www.pexels.com/license/";
const CHECKED = "2026-12-22";

export interface FootageClip {
  /** Pexels video id. */
  id: string;
  /** What the clip shows. */
  title: string;
  /** The clip's own Pexels page. */
  source: string;
  /** The licence page, checked and saved with the clip. */
  licence: string;
  /** YYYY-MM-DD the licence was checked. */
  checkedOn: string;
}

/** The three clips in both loops (docs/CREDITS.md). */
export const FOOTAGE_CLIPS: readonly FootageClip[] = [
  { id: "8421355", title: "Paying with a credit card", source: "https://www.pexels.com/video/8421355/", licence: PEXELS_LICENCE, checkedOn: CHECKED },
  { id: "8345809", title: "Women walking with shopping bags", source: "https://www.pexels.com/video/8345809/", licence: PEXELS_LICENCE, checkedOn: CHECKED },
  { id: "7645744", title: "Friends under string lights", source: "https://www.pexels.com/video/7645744/", licence: PEXELS_LICENCE, checkedOn: CHECKED },
];

/** The still shown first, under Reduce motion and with data saver: the loop's first frame. */
export interface OpeningPoster {
  src: string;
  width: number;
  height: number;
  /** A tiny blurred copy as a data URL, shown while the still loads (docs/design/speed.md, tip 4). */
  blur: string;
}

export interface OpeningLoop {
  /** Path under /public: muted, looped, under 2 MB. */
  src: string;
  type: "video/mp4";
  width: number;
  height: number;
  /** Length of the whole loop. */
  durationMs: number;
  poster: OpeningPoster;
  clips: readonly FootageClip[];
}

export type FootageShape = "phone" | "wide";

export const OPENING_FOOTAGE: Readonly<Record<FootageShape, OpeningLoop>> = {
  phone: {
    src: "/opening/opening-loop-phone-portrait-720x1280.mp4",
    type: "video/mp4",
    width: 720,
    height: 1280,
    durationMs: 8400,
    poster: {
      src: "/opening/opening-poster-phone-portrait-720x1280.jpg",
      width: 720,
      height: 1280,
      blur: "data:image/jpeg;base64,/9j/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAAQAAkDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAAAgAF/8QAIRAAAgEDAwUAAAAAAAAAAAAAAQMCAAQSBRVBESFTYpH/xAAVAQEBAAAAAAAAAAAAAAAAAAAEBf/EABgRAQADAQAAAAAAAAAAAAAAAAEAAhEx/9oADAMBAAIRAxEAPwAwgpsCu3WceZGjtfsKyGawyyZNUJZEnv14q3m58w+VPK27GuDk/9k=",
    },
    clips: FOOTAGE_CLIPS,
  },
  wide: {
    src: "/opening/opening-loop-wide-1280x720.mp4",
    type: "video/mp4",
    width: 1280,
    height: 720,
    durationMs: 8400,
    poster: {
      src: "/opening/opening-poster-wide-1280x720.jpg",
      width: 1280,
      height: 720,
      blur: "data:image/jpeg;base64,/9j/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAAJABADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAABAP/xAAiEAABAwMDBQAAAAAAAAAAAAABAgMEABESBTRxEyExMlH/xAAUAQEAAAAAAAAAAAAAAAAAAAAE/8QAGREAAgMBAAAAAAAAAAAAAAAAAAECESEx/9oADAMBAAIRAxEAPwAsfUGlwy44pN8+wt6igTeg87nH8AXKvpoCdk7xVIm3HFBarR8en//Z",
    },
    clips: FOOTAGE_CLIPS,
  },
};

/** Phones and an iPad upright get the upright loop; the computer hero and an iPad sideways the wide one. */
export const loopFor = (phone: boolean): OpeningLoop => OPENING_FOOTAGE[phone ? "phone" : "wide"];

/** One clip's length: the loops cut every 2.8 s, and the phone screen changes on each cut. */
export const CUT_MS = 2800;

/** Which cut of the loop is showing `seconds` into it (0, 1 or 2 for an 8.4 s loop). */
export const cutAt = (seconds: number, durationMs = OPENING_FOOTAGE.phone.durationMs): number => {
  const cuts = Math.max(1, Math.round(durationMs / CUT_MS));
  const ms = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 0;
  return Math.min(cuts - 1, Math.floor(ms / CUT_MS));
};

/** The phone screen on cut `n`: Payday, then Money check, and round again. */
export const SCREENS = ["payday", "check"] as const;
export type OpeningScreen = (typeof SCREENS)[number];
export const screenFor = (cut: number): OpeningScreen => SCREENS[((cut % SCREENS.length) + SCREENS.length) % SCREENS.length];

/** Whether the footage may run: never with Reduce motion, data saver or a slow connection (opening-screen.md). */
export const footageMayRun = (o: { reduceMotion: boolean; saveData: boolean; slow?: boolean }) => !o.reduceMotion && !o.saveData && !o.slow;
