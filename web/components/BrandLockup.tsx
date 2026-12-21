"use client";

import { useEffect, useRef } from "react";
import { BRAND_NAME, frameWeights, LOGO_FRAMES, morphProgress, restOpacity } from "@/lib/ui/brand";
import { LogoFrameSvg } from "./BrandMark";

/**
 * The name logo: the stacked A as the A of the name, then the rest of the name.
 * As the page scrolls the A turns into the block and the rest of the name fades,
 * following the scroll and reversing on the way back up (design hand-off, Dec 21).
 * With Reduce motion it stays the name logo. Decorative: the link around it is
 * named for screen readers.
 */
export function BrandLockup() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const frames = Array.from(el.querySelectorAll<SVGElement>(".brand-frame"));
    const rest = el.querySelector<HTMLElement>("[data-rest]");
    const reduce = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    let raf = 0;
    const paint = () => {
      raf = 0;
      const p = reduce?.matches ? 0 : morphProgress(window.scrollY);
      frameWeights(p).forEach((w, k) => {
        if (frames[k]) frames[k].style.opacity = String(w);
      });
      if (rest) {
        // Below half strength the faded letters would fall under 3:1 contrast, so they leave instead.
        const o = restOpacity(p);
        rest.style.opacity = String(o);
        rest.style.visibility = o < 0.5 ? "hidden" : "";
      }
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    reduce?.addEventListener?.("change", paint);
    return () => {
      window.removeEventListener("scroll", onScroll);
      reduce?.removeEventListener?.("change", paint);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <span className="brand-lockup" ref={ref} aria-hidden="true">
      <span className="brand-mark">
        {LOGO_FRAMES.map((frame, k) => (
          <LogoFrameSvg key={k} frame={frame} className="brand-frame" />
        ))}
      </span>
      <span className="brand-rest" data-rest="">{BRAND_NAME.slice(1)}</span>
    </span>
  );
}
