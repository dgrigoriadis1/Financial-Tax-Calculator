"use client";

import Image from "next/image";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { CUT_MS, footageMayRun, type OpeningClip, type OpeningPoster } from "@/lib/opening/footage";
import { MEDIA } from "@/lib/ui/layout";

/** Reduce motion, data saver (the Save-Data hint) or prefers-reduced-data: one still, nothing moves. */
export function stillOnly(): boolean {
  if (typeof window === "undefined") return true;
  const mq = (q: string) => typeof window.matchMedia === "function" && window.matchMedia(q).matches;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !footageMayRun({ reduceMotion: mq("(prefers-reduced-motion: reduce)"), saveData: conn?.saveData === true || mq("(prefers-reduced-data: reduce)") });
}

/** The current cut, shared with the phone so its screen changes with the footage. Stopped means the still. */
const CutContext = createContext<{ cut: number; stopped: boolean }>({ cut: 0, stopped: true });
export const useOpeningCut = () => useContext(CutContext);

/**
 * The background slot: a still first (the poster, or a token-coloured placeholder until the Video thread
 * supplies footage), then, once the page has loaded and only when motion and data allow it, the clip for the
 * current cut. Clips load lazily and never hold up Start. The wash sits over the footage only. Decoration,
 * so it's hidden from screen readers.
 */
export function OpeningBackdrop({ clips, poster, cut, live }: { clips: OpeningClip[]; poster: OpeningPoster | null; cut: number; live: boolean }) {
  const clip = live && clips.length > 0 ? clips[cut % clips.length] : null;
  return (
    <div className="opening-backdrop" aria-hidden="true" data-live={clip ? "true" : undefined}>
      {poster ? (
        <Image className="opening-poster" src={poster.src} alt="" fill sizes="100vw" preload placeholder={poster.blur ? "blur" : "empty"} blurDataURL={poster.blur} />
      ) : (
        <div className="opening-still" />
      )}
      {clip && <video key={clip.src} className="opening-clip" src={clip.src} muted playsInline autoPlay loop preload="auto" poster={poster?.src} />}
      <div className="opening-wash" />
    </div>
  );
}

/**
 * The first screen's section, with one background behind both arrangements (Dimitri, Dec 22, 2026, 9:41 AM: "the
 * same background B roll on the website and the actual hero page of the app"): the same footage list
 * (lib/opening/footage.ts) and the same wash behind the phone opening and the computer hero.
 *
 * Cuts tick every 3 s once the page has loaded, only where something changes (the phone's screen, or clips to
 * play), and only when Reduce motion and data saver allow it. A tap anywhere stops the loop on the still.
 */
export function OpeningStage({ clips, poster, labelledBy, children }: { clips: OpeningClip[]; poster: OpeningPoster | null; labelledBy: string; children: ReactNode }) {
  const [cut, setCut] = useState(0);
  const [live, setLive] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [phone, setPhone] = useState(false);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(MEDIA.phoneLike);
    const sync = () => setPhone(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    if (stopped || stillOnly() || (!phone && clips.length === 0)) return;
    let timer = 0;
    const tick = () => {
      if (document.visibilityState === "visible") setCut((c) => c + 1);
    };
    // Footage and cuts start after the page has loaded, so nothing competes with the first paint or Start.
    const begin = () => {
      setLive(true);
      timer = window.setInterval(tick, CUT_MS);
    };
    const stop = () => setStopped(true);
    window.addEventListener("pointerdown", stop, { once: true });
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });
    return () => {
      window.removeEventListener("load", begin);
      window.removeEventListener("pointerdown", stop);
      window.clearInterval(timer);
    };
  }, [phone, stopped, clips.length]);

  return (
    <section className="opening" aria-labelledby={labelledBy}>
      <OpeningBackdrop clips={clips} poster={poster} cut={cut} live={live && !stopped} />
      <CutContext.Provider value={{ cut: stopped ? 0 : cut, stopped }}>{children}</CutContext.Provider>
    </section>
  );
}
