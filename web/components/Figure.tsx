"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { animate } from "motion";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { sourceText, type FigureSource } from "@/lib/profile/source";
import { todayIso } from "@/lib/budget/engine";
import { useMasked } from "@/lib/ui/HideAmounts";
import { formatMoney } from "@/lib/ui/money";

/**
 * A headline figure and where it came from (design hand-off, Dec 21, 2026; Dimitri: one living
 * financial profile behind every figure). The amount is in Manrope with tabular digits, in the ink colour, red
 * only for money owed, with one small line beneath, a plain sentence with no separator (design
 * decision, Dec 21, 2026): "Entered by you in your profile" for typed figures, "Linked from
 * <account>, updated today" for figures a connection wrote, "Worked out from your profile" for
 * figures Anna works out. Used for headline figures and stat tiles, not for every table cell.
 */

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

interface Props {
  locale: Locale;
  labels: Dictionary["figure"];
  source: FigureSource;
  /** The amount, in dollars, shown in the one money format (lib/ui/money.ts). */
  amount?: number;
  /** In place of an amount: a figure that isn't dollars, already formatted (a rate, say). */
  text?: string;
  /** A sentence around the figure, with {amount} where it goes; other {names} come from `vars`. {anna} turns into the name. */
  line?: string;
  vars?: Record<string, string>;
  /** Shown just before the amount, like "+" for a rise. */
  sign?: string;
  /** Money owed: the only time a figure is red. */
  owed?: boolean;
  /** "tile" inside a stat tile (smaller); "headline" on its own. */
  size?: "headline" | "tile";
  /** The heading level when the figure is the page's result heading. */
  as?: "p" | "h2";
  /** Read out by screen readers when it changes: the one short line a result announces, not its whole panel. */
  live?: boolean;
  /** Count a changed amount to its new value (Home's stack cards only, design step 19, moment 3). */
  count?: boolean;
}

export function Figure({ locale, labels, source, amount, text, line, vars = {}, sign = "", owed = false, size = "headline", as = "p", live = false, count = false }: Props) {
  const money = useMasked((n: number) => formatMoney(n, locale));
  const shown = text ?? `${sign}${money(amount ?? 0)}`;
  const pops = usePopCount(shown);
  const counting = useCountTo(count && text === undefined ? amount : undefined);
  // A new value pops in (transitions doc, row 2): the span is drawn again, so its short animation runs once.
  // A changed amount also counts from the old value to the new one once (design step 19, moment 3); screen
  // readers get only the final figure.
  const figure =
    counting === null ? (
      <span key={pops} className="figure-num" data-pop={pops > 0 ? "true" : undefined}>{shown}</span>
    ) : (
      <span key={pops} className="figure-num" data-counting="true">
        <span aria-hidden="true">{`${sign}${money(counting)}`}</span>
        <span className="visually-hidden">{shown}</span>
      </span>
    );
  let content: ReactNode = figure;
  if (line) {
    const parts = fill(line, vars).split("{amount}");
    content = parts.map((part, i) => (
      <Fragment key={i}>
        {i > 0 && figure}
        <RichText text={part} />
      </Fragment>
    ));
  }
  const Tag = as;
  const cls = ["figure-value", line ? "" : "alone", owed ? "owe" : ""].filter(Boolean).join(" ");
  return (
    <div className={size === "tile" ? "figure figure-tile" : "figure"}>
      <Tag className={cls} {...(live ? { "aria-live": "polite" as const, "aria-atomic": true } : {})}>{content}</Tag>
      <p className="figure-source">{sourceText(labels, source, locale, source.kind === "typed" || source.kind === "derived" ? undefined : todayIso())}</p>
    </div>
  );
}

/**
 * How many times a shown value has changed since the figure first appeared: 0 on first paint, so
 * nothing moves on load (slop sign 19), then one more for each change the person causes.
 */
export function usePopCount(value: string): number {
  const last = useRef(value);
  const count = useRef(0);
  if (last.current !== value) {
    last.current = value;
    count.current += 1;
  }
  return count.current;
}

/** How long a changed amount takes to count to its new value: the sheet token, 250 ms (design step 19). */
export const COUNT_SECONDS = 0.25;

/**
 * Design step 19, moment 3: when an amount changes after the figure first appeared, the shown number counts from
 * the old value to the new one once, with Motion, in whole dollars. Returns the in-between value while it counts
 * and null otherwise, so the first paint and Reduce motion show the figure as it is (slop sign 19: nothing moves
 * on load).
 */
export function useCountTo(amount: number | undefined): number | null {
  const last = useRef(amount);
  const [value, setValue] = useState<number | null>(null);
  useEffect(() => {
    const from = last.current;
    last.current = amount;
    if (amount === undefined || from === undefined || from === amount) return;
    if (typeof window === "undefined" || !window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const run = animate(from, amount, {
      duration: COUNT_SECONDS,
      ease: "easeOut",
      onUpdate: (v) => setValue(Math.round(v)),
      onComplete: () => setValue(null),
    });
    return () => {
      run.stop();
      setValue(null);
    };
  }, [amount]);
  return value;
}
