import type { CSSProperties } from "react";
import { BLOCK_FRAME, BRAND_NAME, faceFill, LOCKUP, LOGO_FRAMES, type LogoFrame } from "@/lib/ui/brand";

/** The top bar follows the look: dark ink on light top bars, white on dark ones (each look sets --logo-top; older saved colour-wheel looks fall back to the text colour). */
export const LOGO_TOP = "var(--logo-top, currentColor)";

/** The bars or faces of one frame, in that frame's own coordinates. */
function FrameShapes({ frame, top }: { frame: LogoFrame; top: string }) {
  return (
    <>
      {frame.rects.map(([x, y, w, h, layer], i) => (
        <rect key={`r${i}`} x={x} y={y} width={w} height={h} rx={7.5} style={{ fill: faceFill(frame, layer, 0, top) }} />
      ))}
      {frame.faces.map(([d, layer, face], i) => (
        <path key={`f${i}`} d={d} style={{ fill: faceFill(frame, layer, face, top) }} opacity={face === 2 ? 0.82 : undefined} />
      ))}
    </>
  );
}

/** One frame of the logo as an SVG. Decorative: the link or text around it carries the name. */
export function LogoFrameSvg({ frame, top = LOGO_TOP, className, style }: { frame: LogoFrame; top?: string; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox={frame.viewBox} className={className} style={style} preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <FrameShapes frame={frame} top={top} />
    </svg>
  );
}

/** The block, Anna's standalone mark (loading, app icon). */
export function BlockMark({ className }: { className?: string }) {
  return <LogoFrameSvg frame={BLOCK_FRAME} className={className} />;
}

/**
 * The name logo as one SVG with the letters inside (design hand-off step 4, logo/name-lockup.svg;
 * Dimitri, Dec 21, 2026: "the bottom of the logo should be aligned to the bottom of the letters").
 * The stacked A's bottom bars and the baseline of "nna" share one coordinate (LOCKUP.baseline),
 * so line height can't move one against the other. The four morph frames sit in the A's box,
 * on top of each other; BrandLockup crosses them as the page scrolls. Decorative: the link names it.
 */
export function NameLockupSvg({ className }: { className?: string }) {
  const [bx, by, bw, bh] = LOCKUP.aBox;
  return (
    <svg viewBox={LOCKUP.viewBox} className={className} aria-hidden="true" focusable="false">
      {LOGO_FRAMES.map((frame, k) => (
        <svg key={k} x={bx} y={by} width={bw} height={bh} viewBox={frame.viewBox} preserveAspectRatio="xMidYMax meet" className="lockup-frame" overflow="visible">
          <FrameShapes frame={frame} top={LOGO_TOP} />
        </svg>
      ))}
      <text x={LOCKUP.textX} y={LOCKUP.baseline} fontSize={LOCKUP.textSize} letterSpacing={LOCKUP.textTracking} className="brand-rest" data-rest="">
        {BRAND_NAME.slice(1)}
      </text>
    </svg>
  );
}
