"use client";

import { Fragment, useRef, type ReactNode } from "react";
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
}

export function Figure({ locale, labels, source, amount, text, line, vars = {}, sign = "", owed = false, size = "headline", as = "p", live = false }: Props) {
  const money = useMasked((n: number) => formatMoney(n, locale));
  const shown = text ?? `${sign}${money(amount ?? 0)}`;
  const pops = usePopCount(shown);
  // A new value pops in (transitions doc, row 2): the span is drawn again, so its short animation runs once.
  const figure = <span key={pops} className="figure-num" data-pop={pops > 0 ? "true" : undefined}>{shown}</span>;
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
