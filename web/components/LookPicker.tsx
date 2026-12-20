"use client";

import { useEffect, useState } from "react";
import { RichText } from "@/components/RichText";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { DEFAULT_LOOK, isLookId, LOOK_IDS, LOOK_STORAGE_KEY, LOOKS, type LookId } from "@/lib/ui/looks";

/** Display settings: pick a look for this device. Light is the default; dark looks are opt-in (Dimitri, Dec 19). */
export function LookPicker({ t }: { t: Dictionary }) {
  const l = t.looks;
  const [look, setLook] = useState<LookId>(DEFAULT_LOOK);
  useEffect(() => {
    const v = document.documentElement.getAttribute("data-look");
    if (isLookId(v)) setLook(v);
  }, []);
  const choose = (id: LookId) => {
    setLook(id);
    document.documentElement.setAttribute("data-look", id);
    try {
      window.localStorage.setItem(LOOK_STORAGE_KEY, id);
    } catch {
      // Storage blocked: the look still applies for this visit.
    }
  };
  return (
    <fieldset>
      <legend>{l.heading}</legend>
      <p className="muted"><RichText text={l.hint} /></p>
      <div className="look-grid" role="radiogroup" aria-label={l.heading}>
        {LOOK_IDS.map((id) => {
          const tok = LOOKS[id];
          return (
            <label key={id} className="look-option">
              <input type="radio" name="look" value={id} checked={look === id} onChange={() => choose(id)} />
              <span className="look-swatch" aria-hidden="true" style={{ background: tok.pageBg ?? tok.base }}>
                <span style={{ background: tok.card, borderColor: tok.line }} />
                <span style={{ background: tok.accent }} />
              </span>
              <span className="look-name">{l.names[id]}</span>
              <span className="look-mode">{tok.dark ? l.dark : l.light}{id === DEFAULT_LOOK ? ` · ${l.default}` : ""}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
