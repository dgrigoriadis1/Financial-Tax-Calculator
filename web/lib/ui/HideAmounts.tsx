"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { IconSwap } from "@/components/Icon";

/**
 * "Hide amounts": a switch in the header that masks money figures on screen,
 * for using Anna in public or showing it to someone. Kept in this browser only.
 * Numbers people type into fields are theirs and stay visible.
 */
const KEY = "anna-hide-amounts";
const Ctx = createContext<{ hidden: boolean; toggle: () => void }>({ hidden: false, toggle: () => {} });

export function HideAmountsProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    try {
      setHidden(window.localStorage.getItem(KEY) === "1");
    } catch {
      // Storage blocked: the switch still works for this visit.
    }
  }, []);
  const toggle = useCallback(() => {
    setHidden((h) => {
      try {
        window.localStorage.setItem(KEY, h ? "0" : "1");
      } catch {
        // Storage blocked.
      }
      return !h;
    });
  }, []);
  return <Ctx.Provider value={{ hidden, toggle }}>{children}</Ctx.Provider>;
}

export const useHideAmounts = () => useContext(Ctx);

export const MASK = "•••";

/** Wraps a money formatter so it shows a mask while amounts are hidden. */
export function useMasked(format: (n: number) => string): (n: number) => string {
  const { hidden } = useHideAmounts();
  return hidden ? () => MASK : format;
}

export function HideAmountsToggle({ hideLabel, showLabel }: { hideLabel: string; showLabel: string }) {
  const { hidden, toggle } = useHideAmounts();
  return (
    <button type="button" className="link-button with-icon" aria-pressed={hidden} onClick={toggle}>
      {/* The eye closes while amounts are hidden (transitions doc, row 6). */}
      <IconSwap off="eye" on="eye-off" active={hidden} />
      {hidden ? showLabel : hideLabel}
    </button>
  );
}
