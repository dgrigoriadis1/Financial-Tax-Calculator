"use client";

import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { hsl } from "@/lib/ui/colourwheel";
import { HUE_MAX, HUE_MIN, hueAfterKey, hueName, hueToKnobPosition, pointToHue } from "@/lib/ui/colour-dial";
import type { Dictionary } from "@/lib/i18n/dictionaries";

/** The ring's own colours, every 30 degrees: the one place a colour isn't a token, since the ring is every hue. */
const RING = `conic-gradient(from 0deg, ${Array.from({ length: 13 }, (_, i) => hsl(i * 30, 75, 55)).join(", ")})`;

/**
 * The round colour dial (design step 17). The real control is still the page's range input, so it keeps its name,
 * keyboard, screen reader and form behaviour; it sits over the dial, unseen, and the ring and knob are drawn under
 * it. Dragging round the ring by finger, mouse or pen sets the same value.
 */
export function ColourDial({ t, hue, onChange }: { t: Dictionary; hue: number; onChange: (hue: number) => void }) {
  const l = t.looks;
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const knob = hueToKnobPosition(hue);
  const valueText = l.hueValue.replace("{name}", l.hueNames[hueName(hue)]).replace("{deg}", String(hue));

  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const h = pointToHue(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
    if (h !== null && h !== hue) onChange(h);
    return h;
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (fromPointer(e) === null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragging(true);
    input.current?.focus({ preventScroll: true });
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging) fromPointer(e);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  // The same steps in every browser: arrows 1, Page Up and Down 10, Home and End to the ends.
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    const next = hueAfterKey(hue, e.key);
    if (next === null) return;
    e.preventDefault();
    if (next !== hue) onChange(next);
  };

  return (
    <div className="colour-dial-field">
      <label htmlFor={id}>{l.colour}</label>
      <div
        className="colour-dial"
        data-dragging={dragging || undefined}
        style={{ "--knob-x": `${knob.x}%`, "--knob-y": `${knob.y}%` } as CSSProperties}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <span className="colour-dial-ring" aria-hidden="true" style={{ backgroundImage: RING }} />
        <span className="colour-dial-knob" aria-hidden="true" />
        <input
          ref={input}
          id={id}
          type="range"
          min={HUE_MIN}
          max={HUE_MAX}
          step={1}
          value={hue}
          aria-valuetext={valueText}
          className="hue-slider"
          onKeyDown={key}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
    </div>
  );
}
