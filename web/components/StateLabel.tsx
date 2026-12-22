/**
 * A button label that says what is happening (transitions doc, rows 3 and 7): "Save", then
 * "Saving", then "Saved" with a check that draws itself; "Copy", then "Copied". Each new word
 * slides in with the move token, so the button never jumps; with Reduce motion it simply
 * changes. The label is read out once when it changes (a short live line, read whole).
 */
import { Icon } from "./Icon";

export type LabelState = "idle" | "busy" | "done";

export function StateLabel({ state, idle, busy, done, check = true }: { state: LabelState; idle: string; busy?: string; done: string; check?: boolean }) {
  const text = state === "busy" ? busy ?? idle : state === "done" ? done : idle;
  return (
    <span className="state-label" data-state={state} aria-live="polite" aria-atomic="true">
      {check && state === "done" && <SuccessCheck />}
      <span key={state} className="state-text">{text}</span>
    </span>
  );
}

/** The success check: a tick that draws itself once (transitions doc, row 7). Decoration only. */
export function SuccessCheck() {
  return <Icon name="check" className="success-check" />;
}
