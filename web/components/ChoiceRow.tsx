import type { ReactNode } from "react";

/**
 * One row to tap in a short list of answers (radio or checkbox), with an optional one-line hint
 * under the answer that says what it means. Dimitri, Dec 21, 2026, on the setup questions: "I would
 * also explain possible answers in very small under the question options just so people can
 * understand how to answer it". The answer alone names the control (aria-labelledby), and the hint
 * describes it (aria-describedby), so a screen reader reads "Rent, radio button, You pay rent to a
 * landlord". Ids come from the group name and the answer, so keep each group's name unique on a page.
 */
export function ChoiceRow({
  type,
  name,
  value,
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  type: "radio" | "checkbox";
  name: string;
  value: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
}) {
  const id = `${name}-${value}`;
  return (
    <label className="choice">
      <input
        type={type}
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        aria-labelledby={`${id}-label`}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      <span className="choice-text">
        <span id={`${id}-label`}>{label}</span>
        {hint && (
          <span id={`${id}-hint`} className="choice-hint">
            {hint}
          </span>
        )}
      </span>
    </label>
  );
}
