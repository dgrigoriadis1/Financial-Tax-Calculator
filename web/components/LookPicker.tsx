"use client";

import { useEffect, useMemo, useState } from "react";
import { RichText } from "@/components/RichText";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { CUSTOM_LOOK, CUSTOM_STORAGE_KEY, generateLook, hsl, lookVars } from "@/lib/ui/colourwheel";
import { DEFAULT_LOOK, isLookId, LOOK_IDS, LOOK_STORAGE_KEY, LOOKS, type LookId, type LookTokens } from "@/lib/ui/looks";

type Choice = LookId | typeof CUSTOM_LOOK;

const save = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the look still applies for this visit.
  }
};

function Swatch({ tok }: { tok: LookTokens }) {
  return (
    <span className="look-swatch" aria-hidden="true" style={{ background: tok.pageBg ?? tok.base }}>
      <span style={{ background: tok.card, borderColor: tok.line }} />
      <span style={{ background: tok.accent }} />
    </span>
  );
}

/** Display settings: a look for this device, or one built from a colour. Light is the default; dark is opt-in (Dimitri, Dec 19). */
export function LookPicker({ t }: { t: Dictionary }) {
  const l = t.looks;
  const [look, setLook] = useState<Choice>(DEFAULT_LOOK);
  const [hue, setHue] = useState(205);
  const [dark, setDark] = useState(false);
  const custom = useMemo(() => generateLook(hue, dark), [hue, dark]);

  useEffect(() => {
    const v = document.documentElement.getAttribute("data-look");
    if (isLookId(v) || v === CUSTOM_LOOK) setLook(v);
    try {
      const saved = JSON.parse(window.localStorage.getItem(CUSTOM_STORAGE_KEY) ?? "null");
      if (saved && Number.isFinite(saved.hue)) {
        setHue(Math.round(saved.hue) % 360);
        setDark(saved.dark === true);
      }
    } catch {
      // Nothing saved yet.
    }
  }, []);

  const applyCustom = (h: number, d: boolean) => {
    const vars = lookVars(generateLook(h, d));
    const html = document.documentElement;
    html.setAttribute("data-look", CUSTOM_LOOK);
    html.setAttribute("style", vars);
    save(LOOK_STORAGE_KEY, CUSTOM_LOOK);
    save(CUSTOM_STORAGE_KEY, JSON.stringify({ hue: h, dark: d, vars }));
  };

  const choose = (id: Choice) => {
    setLook(id);
    if (id === CUSTOM_LOOK) return applyCustom(hue, dark);
    document.documentElement.removeAttribute("style");
    document.documentElement.setAttribute("data-look", id);
    save(LOOK_STORAGE_KEY, id);
  };

  const changeCustom = (h: number, d: boolean) => {
    setHue(h);
    setDark(d);
    if (look === CUSTOM_LOOK) applyCustom(h, d);
  };

  return (
    <fieldset>
      <legend>{l.heading}</legend>
      <p className="muted"><RichText text={l.hint} /></p>
      <div className="look-grid" role="radiogroup" aria-label={l.heading}>
        {LOOK_IDS.map((id) => (
          <label key={id} className="look-option">
            <input type="radio" name="look" value={id} checked={look === id} onChange={() => choose(id)} />
            <Swatch tok={LOOKS[id]} />
            <span className="look-name">{l.names[id]}</span>
            <span className="look-mode">{LOOKS[id].dark ? l.dark : l.light}{id === DEFAULT_LOOK ? ` · ${l.default}` : ""}</span>
          </label>
        ))}
        <label className="look-option">
          <input type="radio" name="look" value={CUSTOM_LOOK} checked={look === CUSTOM_LOOK} onChange={() => choose(CUSTOM_LOOK)} />
          <Swatch tok={custom} />
          <span className="look-name">{l.custom}</span>
          <span className="look-mode">{dark ? l.dark : l.light}</span>
        </label>
      </div>
      <div className="look-wheel">
        <label>
          {l.colour}
          <input
            type="range"
            min={0}
            max={359}
            step={1}
            value={hue}
            className="hue-slider"
            style={{ background: `linear-gradient(90deg, ${[0, 60, 120, 180, 240, 300, 359].map((h) => hsl(h, 75, 55)).join(", ")})` }}
            onChange={(e) => changeCustom(Number(e.target.value), dark)}
          />
        </label>
        <label className="checkbox">
          <input type="checkbox" checked={dark} onChange={(e) => changeCustom(hue, e.target.checked)} />
          {l.customDark}
        </label>
        <p className="muted">{l.customHint}</p>
      </div>
    </fieldset>
  );
}
