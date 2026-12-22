"use client";

import { useId, useRef } from "react";
import { Icon } from "./Icon";
import { stepCount } from "@/lib/ui/functions";

/**
 * Row 5 of the Ten UI functions (docs/design/ui-details.md, backlog 38): for counts people step through, like
 * children in the benefits check. At zero it's one plus; the first tap stretches it into minus, the number and plus,
 * and taking the last one off folds it back to the plus. Typed money amounts stay plain fields. With Reduce motion
 * it changes without the stretch.
 */
export function CountStepper({
  label,
  value,
  max,
  onChange,
  addLabel,
  takeLabel,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (n: number) => void;
  /** "Add one: {label}" */
  addLabel: string;
  /** "Take one off: {label}" */
  takeLabel: string;
}) {
  const id = useId();
  const plus = useRef<HTMLButtonElement>(null);
  const name = (text: string) => text.replace("{label}", label);
  const step = (delta: -1 | 1) => {
    const next = stepCount(value, delta, max);
    onChange(next);
    // The minus goes away at zero; keep focus on the plus so the keyboard doesn't lose its place.
    if (next === 0) plus.current?.focus();
  };
  return (
    <div className="stepper-field" role="group" aria-labelledby={`${id}-label`}>
      <span className="stepper-label" id={`${id}-label`}>{label}</span>
      <span className="stepper" data-count={value > 0 ? "some" : "none"}>
        {value > 0 && (
          <>
            <button type="button" className="stepper-btn" aria-label={name(takeLabel)} onClick={() => step(-1)}>
              <Icon name="minus" />
            </button>
            <output className="stepper-value" aria-live="polite" aria-atomic="true" aria-label={label}>{value}</output>
          </>
        )}
        <button ref={plus} type="button" className="stepper-btn" aria-label={name(addLabel)} disabled={value >= max} onClick={() => step(1)}>
          <Icon name="plus" />
        </button>
      </span>
    </div>
  );
}
