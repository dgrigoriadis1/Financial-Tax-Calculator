"use client";

import { useState } from "react";
import type { WorthPoint } from "@/lib/networth/history";

const W = 600;
const H = 220;
const PAD = { top: 16, right: 16, bottom: 28, left: 16 };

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
  return (
    <figure style={{ margin: "12px 0" }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={label} onPointerMove={onMove} onPointerLeave={() => setHover(null)} style={{ touchAction: "pan-y" }}>
        <line x1={PAD.left} x2={W - PAD.right} y1={y(0)} y2={y(0)} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1} />
        <path d={path} fill="none" stroke="var(--forest)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <circle key={p.month} cx={x(i)} cy={y(p.net)} r={p.note ? 5 : 4} fill="var(--forest)" stroke="var(--cream)" strokeWidth={2} />
        ))}
        <text x={PAD.left} y={H - 8} fontSize={12} fill="currentColor" opacity={0.7}>{monthName(points[0].month)}</text>
        <text x={W - PAD.right} y={H - 8} fontSize={12} fill="currentColor" opacity={0.7} textAnchor="end">{monthName(points[points.length - 1].month)}</text>
        {h && hover != null && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={H - PAD.bottom} stroke="currentColor" strokeOpacity={0.35} strokeWidth={1} />
            <text x={Math.min(Math.max(x(hover), 90), W - 90)} y={PAD.top + 2} fontSize={13} fill="currentColor" textAnchor="middle" fontWeight={600}>
              {monthName(h.month)}: {money(h.net)}
            </text>
            {h.note && (
              <text x={Math.min(Math.max(x(hover), 90), W - 90)} y={PAD.top + 18} fontSize={12} fill="currentColor" textAnchor="middle" opacity={0.75}>{h.note}</text>
            )}
          </g>
        )}
      </svg>
    </figure>
  );
}
