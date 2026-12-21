import { BlockMark } from "@/components/BrandMark";

/**
 * Shown while a page's data loads. Nothing shows for short waits (under 300 ms);
 * after that, layers in the shape of a page settle in one by one, with a plain
 * line saying what's happening, under Anna's block mark. No shimmer (design direction, Dec 19).
 * Bilingual because it renders before the page knows its words.
 */
export default function Loading() {
  return (
    <div className="wrap loading-layers" aria-busy="true">
      <BlockMark className="load-line load-mark" />
      <p role="status" aria-live="polite" className="muted load-line">
        Loading your page… / Chargement de votre page…
      </p>
      <div className="load-layer load-title" />
      <div className="load-layer load-line-block" />
      <div className="load-layer load-line-block short" />
      <div className="load-layer load-card" />
    </div>
  );
}
