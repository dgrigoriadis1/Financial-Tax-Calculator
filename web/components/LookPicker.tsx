"use client";

import { useEffect, useMemo, useState } from "react";
import { RichText } from "@/components/RichText";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { CUSTOM_LOOK, CUSTOM_STORAGE_KEY, generateLook, hsl, lookVars } from "@/lib/ui/colourwheel";
import { DEFAULT_LOOK, DEFAULT_STYLE, DEVICE_STORAGE_KEY, DENSITY_STORAGE_KEY, isStyleId, STYLE_IDS, STYLE_STORAGE_KEY, type StyleId, FUN_LOOK_IDS, isLookId, MAIN_LOOK_IDS, LOOK_PARTNER, LOOK_STORAGE_KEY, LOOKS, type LookId, type LookTokens } from "@/lib/ui/looks";

type Choice = LookId | typeof CUSTOM_LOOK;

const save = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the look still applies for this visit.
  }
};

const read = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

/** Re-runs the same rule the page used before it painted (lib/ui/prepaint.ts), so the device setting is respected. */
function applySaved(fallback: () => void) {
  const apply = (window as unknown as { annaApplyLook?: () => void }).annaApplyLook;
  if (typeof apply === "function") apply();
  else fallback();
}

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
  const [device, setDevice] = useState(false);
  const [style, setStyle] = useState<StyleId>(DEFAULT_STYLE);
  const [compact, setCompact] = useState(false);
  const custom = useMemo(() => generateLook(hue, dark), [hue, dark]);

  useEffect(() => {
    // The saved choice, not what's showing: following the device may show its partner.
    const v = read(LOOK_STORAGE_KEY);
    if (isLookId(v) || v === CUSTOM_LOOK) setLook(v);
    setDevice(read(DEVICE_STORAGE_KEY) === "1");
    const st = read(STYLE_STORAGE_KEY);
    if (isStyleId(st)) setStyle(st);
    setCompact(read(DENSITY_STORAGE_KEY) === "1");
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
    // The other mode too, for when the look follows the device.
    const alt = lookVars(generateLook(h, !d));
    save(LOOK_STORAGE_KEY, CUSTOM_LOOK);
    save(CUSTOM_STORAGE_KEY, JSON.stringify({ hue: h, dark: d, vars, alt }));
    applySaved(() => {
      document.documentElement.setAttribute("data-look", CUSTOM_LOOK);
      document.documentElement.setAttribute("style", vars);
    });
  };

  const choose = (id: Choice) => {
    setLook(id);
    if (id === CUSTOM_LOOK) return applyCustom(hue, dark);
    save(LOOK_STORAGE_KEY, id);
    applySaved(() => {
      document.documentElement.removeAttribute("style");
      document.documentElement.setAttribute("data-look", id);
    });
  };

  const chooseStyle = (id: StyleId) => {
    setStyle(id);
    save(STYLE_STORAGE_KEY, id);
    document.documentElement.setAttribute("data-style", id);
  };

  // Compact view (design step 17): rows 44 px and text 15 px, never under 13; tap targets stay 44 px.
  const changeCompact = (on: boolean) => {
    setCompact(on);
    save(DENSITY_STORAGE_KEY, on ? "1" : "0");
    if (on) document.documentElement.setAttribute("data-density", "compact");
    else document.documentElement.removeAttribute("data-density");
  };

  const changeDevice = (on: boolean) => {
    setDevice(on);
    save(DEVICE_STORAGE_KEY, on ? "1" : "0");
    if (look === CUSTOM_LOOK) applyCustom(hue, dark);
    else applySaved(() => undefined);
  };

  const changeCustom = (h: number, d: boolean) => {
    setHue(h);
    setDark(d);
    if (look === CUSTOM_LOOK) applyCustom(h, d);
  };

  return (
    <fieldset id="display">
      <legend>{l.heading}</legend>
      <p className="muted"><RichText text={l.hint} /></p>
      <div className="style-row" role="radiogroup" aria-label={l.style}>
        <span className="style-label">{l.style}</span>
        {STYLE_IDS.map((id) => (
          <label key={id} className="checkbox">
            <input type="radio" name="style" value={id} checked={style === id} onChange={() => chooseStyle(id)} />
            {l.styles[id]}
          </label>
        ))}
      </div>
      {/* On/off settings are switches (design step 22): the knob slides in 160 ms. */}
      <label className="checkbox switch-row">
        <input type="checkbox" role="switch" className="switch" checked={compact} onChange={(e) => changeCompact(e.target.checked)} />
        {l.compact}
      </label>
      <p className="muted">{l.compactHint}</p>
      <div className="look-grid" role="radiogroup" aria-label={l.heading}>
        {MAIN_LOOK_IDS.map((id) => (
          <label key={id} className="look-option">
            <input type="radio" name="look" value={id} checked={look === id} onChange={() => choose(id)} />
            <Swatch tok={LOOKS[id]} />
            <span className="look-name">{l.names[id]}</span>
            <span className="look-mode">{LOOKS[id].dark ? l.dark : l.light}{id === DEFAULT_LOOK ? `, ${l.default}` : ""}</span>
          </label>
        ))}
        <label className="look-option">
          <input type="radio" name="look" value={CUSTOM_LOOK} checked={look === CUSTOM_LOOK} onChange={() => choose(CUSTOM_LOOK)} />
          <Swatch tok={custom} />
          <span className="look-name">{l.custom}</span>
          <span className="look-mode">{dark ? l.dark : l.light}</span>
        </label>
      </div>
      <h2 className="minor look-subheading">{l.fun}</h2>
      <p className="muted">{l.funHint}</p>
      <div className="look-grid" role="radiogroup" aria-label={l.fun}>
        {FUN_LOOK_IDS.map((id) => (
          <label key={id} className="look-option">
            <input type="radio" name="look" value={id} checked={look === id} onChange={() => choose(id)} />
            <Swatch tok={LOOKS[id]} />
            <span className="look-name">{l.names[id]}</span>
            <span className="look-mode">{LOOKS[id].dark ? l.dark : l.light}</span>
          </label>
        ))}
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
      <div className="look-wheel">
        <label className="checkbox switch-row">
          <input type="checkbox" role="switch" className="switch" checked={device} onChange={(e) => changeDevice(e.target.checked)} />
          {l.device}
        </label>
        <p className="muted">
          {l.deviceHint}{" "}
          {look !== CUSTOM_LOOK && LOOK_PARTNER[look] === look ? l.deviceSame.replace("{look}", l.names[look]) : look !== CUSTOM_LOOK ? l.devicePartner.replace("{look}", l.names[look]).replace("{partner}", l.names[LOOK_PARTNER[look]]) : l.deviceCustom}
        </p>
      </div>
    </fieldset>
  );
}
