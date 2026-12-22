"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n/dictionaries";
import { moneyText, typedMoney } from "@/lib/ui/money";

/**
 * A money field that feels native on a phone (docs/design/onboarding.md, rule 4): a text field
 * with the number keypad (inputMode="decimal"), grouped as the person types, with the dollar sign
 * beside it the page's way. Not a number spinner. The amount goes straight to `onChange`, so the
 * shared profile holds it; the text only keeps what is half typed, like "1,200.".
 */
export function MoneyInput({
  id,
  value,
  onChange,
  locale,
  describedBy,
  cappedNote,
}: {
  id: string;
  value: number;
  onChange: (n: number) => void;
  locale: Locale;
  describedBy?: string;
  /** Said once a typed or pasted amount goes past the largest Anna keeps (docs/RESILIENCE.md case 13). */
  cappedNote?: string;
}) {
  const [text, setText] = useState(() => moneyText(value, locale));
  const [capped, setCapped] = useState(false);
  // A value set elsewhere (Back to this screen, another tab) shows here; what is half typed stays.
  useEffect(() => {
    setText((now) => (typedMoney(now, locale).value === value ? now : moneyText(value, locale)));
  }, [value, locale]);
  const noteId = `${id}-capped`;
  return (
    <>
    <span className={locale === "fr" ? "money-field after" : "money-field"}>
      <span aria-hidden="true">$</span>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        enterKeyHint="next"
        value={text}
        aria-describedby={[describedBy, capped && cappedNote ? noteId : ""].filter(Boolean).join(" ") || undefined}
        onChange={(e) => {
          const next = typedMoney(e.target.value, locale);
          setText(next.text);
          setCapped(next.capped === true);
          onChange(next.value);
        }}
      />
    </span>
    {cappedNote && (
      <span className="muted money-capped" id={noteId} role="status">
        {capped ? cappedNote : ""}
      </span>
    )}
    </>
  );
}
