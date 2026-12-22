"use client";

import Image from "next/image";
import { Suspense, use, useEffect, useState } from "react";
import { NameLockupSvg } from "@/components/BrandMark";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { CUT_MS, footageMayRun, screenFor, type OpeningClip, type OpeningPoster } from "@/lib/opening/footage";
import type { SampleFigures } from "@/lib/opening/sample";
import { MEDIA } from "@/lib/ui/layout";
import { formatMoney } from "@/lib/ui/money";

type Copy = Dictionary["opening"];
const fill = (text: string, vars: Record<string, string>) => Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/** Reduce motion, data saver (the Save-Data hint) or prefers-reduced-data: one still, nothing moves. */
function stillOnly(): boolean {
  if (typeof window === "undefined") return true;
  const mq = (q: string) => typeof window.matchMedia === "function" && window.matchMedia(q).matches;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !footageMayRun({ reduceMotion: mq("(prefers-reduced-motion: reduce)"), saveData: conn?.saveData === true || mq("(prefers-reduced-data: reduce)") });
}

/**
 * The background slot: a still first (the poster, or a token-coloured placeholder until the Video thread
 * supplies footage), then, once the page has loaded and only when motion and data allow it, the clip for the
 * current cut. Clips load lazily and never hold up Start. Decoration only, so it's hidden from screen readers.
 */
function Backdrop({ clips, poster, cut, live }: { clips: OpeningClip[]; poster: OpeningPoster | null; cut: number; live: boolean }) {
  const clip = live && clips.length > 0 ? clips[cut % clips.length] : null;
  return (
    <div className="opening-backdrop" aria-hidden="true">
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

function CheckScreen({ full, o, locale }: { full: Promise<SampleFigures>; o: Copy; locale: Locale }) {
  const f = use(full);
  const [cards, rrsp] = f.check.parts;
  return (
    <>
      <p className="opening-screen-big num"><RichText text={fill(o.checkLine, { amount: formatMoney(f.check.total, locale) })} /></p>
      <ul className="opening-screen-list">
        {rrsp.counted && <li><span>{fill(o.checkRrsp, { amount: formatMoney(rrsp.contribution, locale) })}</span><span className="num">{formatMoney(rrsp.amount, locale)}</span></li>}
        {cards.counted && <li><span>{o.checkCards}</span><span className="num">{formatMoney(cards.amount, locale)}</span></li>}
      </ul>
    </>
  );
}

/**
 * The first screen's phone parts (design hand-off step 10, Dec 22, 2026): the footage slot, the white logo
 * and a phone showing the real app screens (Payday, then Money check, one per cut). The slogan, Start and
 * "I already use Anna" come after it on the page (app/page.tsx), shared with the computer hero. The wash and
 * blur only touch the footage; the phone screen stays clear. A tap anywhere stops the loop; Reduce motion
 * and data saver keep one still with the phone on Payday. Shown on phones and an iPad upright only (CSS).
 */
export function OpeningPhone({ o, locale, base, full, clips, poster }: { o: Copy; locale: Locale; base: SampleFigures; full: Promise<SampleFigures>; clips: OpeningClip[]; poster: OpeningPoster | null }) {
  const [cut, setCut] = useState(0);
  const [live, setLive] = useState(false);
  const [stopped, setStopped] = useState(false);
  // Only where the phone opening is drawn (phones and an iPad upright); on a computer nothing loads or ticks.
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(MEDIA.phoneLike);
    const sync = () => setShown(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    if (!shown || stopped || stillOnly()) return;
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
  }, [shown, stopped]);

  const screen = screenFor(stopped ? 0 : cut);
  const money = (n: number) => formatMoney(n, locale);
  return (
    <div className="opening-art">
      <Backdrop clips={clips} poster={poster} cut={cut} live={live && !stopped} />
      <span className="opening-logo" aria-hidden="true"><NameLockupSvg className="opening-logo-svg" /></span>
      {/* The phone shows the app's own screens for the sample person; decoration, so the words after it carry the meaning. */}
      <div className="opening-device" aria-hidden="true" data-screen={screen}>
        <div className="opening-screen">
          <p className="opening-screen-tag">{o.sample}</p>
          <div className="opening-screen-page" data-page="payday">
            <p className="opening-screen-title">{o.paydayTitle}</p>
            <p className="opening-screen-big num">{fill(o.paydayLine, { amount: money(base.payday) })}</p>
            <ul className="opening-screen-list">
              <li><span>{o.leftLabel}</span><span className="num">{money(base.left)}</span></li>
              <li><span>{o.goalLabel}</span><span className="num">{fill(o.goalOf, { saved: money(base.goal.saved), target: money(base.goal.target) })}</span></li>
            </ul>
          </div>
          <div className="opening-screen-page" data-page="check">
            <p className="opening-screen-title">{o.checkTitle}</p>
            <Suspense fallback={<p className="opening-screen-big load-line wait-bar" />}>
              <CheckScreen full={full} o={o} locale={locale} />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
