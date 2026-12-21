import type { CSSProperties } from "react";
import { BLOCK_FRAME, faceFill, type LogoFrame } from "@/lib/ui/brand";

/** The top bar follows the look: dark ink on light top bars, white on dark ones (each look sets --logo-top; older saved colour-wheel looks fall back to the text colour). */
export const LOGO_TOP = "var(--logo-top, currentColor)";

/** One frame of the logo as an SVG. Decorative: the link or text around it carries the name. */
export function LogoFrameSvg({ frame, top = LOGO_TOP, className, style }: { frame: LogoFrame; top?: string; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox={frame.viewBox} className={className} style={style} preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      {frame.rects.map(([x, y, w, h, layer], i) => (
        <rect key={`r${i}`} x={x} y={y} width={w} height={h} rx={7.5} style={{ fill: faceFill(frame, layer, 0, top) }} />
      ))}
      {frame.faces.map(([d, layer, face], i) => (
        <path key={`f${i}`} d={d} style={{ fill: faceFill(frame, layer, face, top) }} opacity={face === 2 ? 0.82 : undefined} />
      ))}
    </svg>
  );
}

/** The block, Anna's standalone mark (loading, app icon). */
export function BlockMark({ className }: { className?: string }) {
  return <LogoFrameSvg frame={BLOCK_FRAME} className={className} />;
}
