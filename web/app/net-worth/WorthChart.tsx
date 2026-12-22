"use client";

import { useState } from "react";
import type { WorthPoint } from "@/lib/networth/history";

const W = 600;
const H = 220;
const PAD = { top: 16, right: 16, bottom: 12, left: 16 };

/** One line, net worth by month, with a crosshair and a value on hover. The table under it has the same numbers. */
export function WorthChart({ points, money, monthName, label }: { points: WorthPoint[]; money: (n: number) => string; monthName: (m: string) => string; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  if (points.length < 2) return null;
  const values = points.map((p) => p.net);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const span = max - min || 1;
  const x = (i: number) => PAD.left + (i * (W - PAD.left - PAD.right)) / (points.length - 1);
  const y = (v: number) => PAD.top + ((max - v) * (H - PAD.top - PAD.bottom)) / span;
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.net).toFixed(1)}`).join(" ");
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const i = Math.round(((px - PAD.left) / (W - PAD.left - PAD.right)) * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  };
  const h = hover != null ? points[hover] : null;
  // Where the readout sits, as a share of the width: it starts at the point near the left edge, ends at it near the
  // right edge and is centred on it between, so it never runs off the chart.
  const at = hover != null ? (x(hover) / W) * 100 : 0;
  const anchor = at < 33 ? "start" : at > 67 ? "end" : "middle";
  // Words and figures are HTML text on the type scale, not SVG text: SVG text scales with the chart's width, so the
  // same 12 would read as 7 px on a phone and 14 px on a laptop (cross-device check, Dec 22, 2026).
  return (
    <figure className="chart">
      <div className="chart-plot">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={label} onPointerMove={onMove} onPointerLeave={() => setHover(null)} style={{ touchAction: "pan-y" }}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(0)} y2={y(0)} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} vectorEffect="non-scaling-stroke" />
          <path d={path} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {points.map((p, i) => (
            <circle key={p.month} cx={x(i)} cy={y(p.net)} r={p.note ? 5 : 4} fill="var(--accent)" stroke="var(--page)" strokeWidth={2} />
          ))}
          {hover != null && (
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={H - PAD.bottom} stroke="currentColor" strokeOpacity={0.35} strokeWidth={1} vectorEffect="non-scaling-stroke" pointerEvents="none" />
          )}
        </svg>
        {h && (
          <p className="chart-readout" data-anchor={anchor} aria-hidden="true" style={anchor === "end" ? { right: `${100 - at}%` } : { left: `${at}%` }}>
            <span className="chart-readout-value">{monthName(h.month)}: {money(h.net)}</span>
            {h.note && <span className="chart-readout-note">{h.note}</span>}
          </p>
        )}
      </div>
      <p className="chart-ends" aria-hidden="true">
        <span>{monthName(points[0].month)}</span>
        <span>{monthName(points[points.length - 1].month)}</span>
      </p>
    </figure>
  );
}
