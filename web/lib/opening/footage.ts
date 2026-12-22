/**
 * The opening screen's background footage (design hand-off step 10, Dec 22, 2026: people, about 3 s a clip,
 * cut on the beat; the phone screen changes on each cut).
 *
 * Empty for now: the Video thread picks and cuts the clips (Dimitri's own footage first), and no clip ships
 * without its licence page saved beside it (docs/design/opening-screen.md: free footage only). Until then the
 * opening shows its still placeholder. To add footage, put each file under web/public/opening/ and list it
 * here with its licence; nothing else changes.
 */
export interface OpeningClip {
  /** Path under /public, e.g. /opening/checkout.mp4 (muted, a few seconds, under 2 MB). */
  src: string;
  type: "video/mp4" | "video/webm";
  /** Where the clip came from (Dimitri's own footage, or the free-licence page it was taken from). */
  source: string;
  /** The licence page, checked and saved with the clip. */
  licence: string;
  /** YYYY-MM-DD the licence was checked. */
  checkedOn: string;
}

/** The still shown first, under Reduce motion and with data saver: a frame of the first clip, sized for phones. */
export interface OpeningPoster {
  src: string;
  width: number;
  height: number;
  /** A tiny blurred copy as a data URL, shown while the still loads (docs/design/speed.md, tip 4). */
  blur?: string;
}

export const OPENING_CLIPS: OpeningClip[] = [];
export const OPENING_POSTER: OpeningPoster | null = null;

/** About 3 s a cut (hand-off step 10). */
export const CUT_MS = 3000;

/** The phone screen on cut `n`: Payday, then Money check, and round again. */
export const SCREENS = ["payday", "check"] as const;
export type OpeningScreen = (typeof SCREENS)[number];
export const screenFor = (cut: number): OpeningScreen => SCREENS[((cut % SCREENS.length) + SCREENS.length) % SCREENS.length];

/** Whether the footage and the cuts may run: never with Reduce motion or data saver. */
export const footageMayRun = (o: { reduceMotion: boolean; saveData: boolean }) => !o.reduceMotion && !o.saveData;
