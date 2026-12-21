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
export function MoneyInput({ id, value, onChange, locale, describedBy }: { id: string; value: number; onChange: (n: number) => void; locale: Locale; describedBy?: string }) {
  const [text, setText] = useState(() => moneyText(value, locale));
  // A value set elsewhere (Back to this screen, another tab) shows here; what is half typed stays.
  useEffect(() => {
    setText((now) => (typedMoney(now, locale).value === value ? now : moneyText(value, locale)));
  }, [value, locale]);
  return (
    <span className={locale === "fr" ? "money-field after" : "money-field"}>
      <span aria-hidden="true">$</span>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        enterKeyHint="next"
        value={text}
        aria-describedby={describedBy}
        onChange={(e) => {
          const next = typedMoney(e.target.value, locale);
          setText(next.text);
          onChange(next.value);
        }}
      />
    </span>
  );
}
