"use client";

import type { Dictionary } from "@/lib/i18n/dictionaries";
import { GOAL_NOTE_MAX, cleanGoalNote } from "@/lib/goals/schema";
import { charCount } from "@/lib/security/text";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/** Screen readers hear how much room is left only once it gets close, so each letter isn't read out. */
const SAY_LEFT_FROM = 20;

/**
 * The goal's write-in (idea 29, Dimitri, Dec 21, 2026): "Explain your goal in a few words", kept to
 * GOAL_NOTE_MAX characters so it stays a few words. Optional. The count shows as the person types
 * and is said politely once they're near the limit. The text is cleaned like every other short text
 * a person types (lib/security/text.ts) before it reaches the shared profile.
 */
export function GoalNoteInput({ id, t, value, onChange, className }: { id: string; t: Dictionary; value: string; onChange: (note: string) => void; className?: string }) {
  const g = t.goals;
  const used = charCount(value);
  const left = Math.max(0, GOAL_NOTE_MAX - used);
  const said = left === 0 ? fill(g.noteFull, { max: String(GOAL_NOTE_MAX) }) : left <= SAY_LEFT_FROM ? fill(g.noteLeft, { n: String(left) }) : "";
  return (
    <div className={className}>
      <label htmlFor={id}>{g.note}</label>
      <input
        id={id}
        type="text"
        maxLength={GOAL_NOTE_MAX}
        autoComplete="off"
        enterKeyHint="done"
        value={value}
        aria-describedby={`${id}-hint ${id}-count`}
        onChange={(e) => onChange(cleanGoalNote(e.target.value))}
      />
      <p className="muted" id={`${id}-hint`}>{g.noteHint}</p>
      <p className="muted" id={`${id}-count`}>{fill(g.noteCount, { n: String(used), max: String(GOAL_NOTE_MAX) })}</p>
      <span className="visually-hidden" role="status">{said}</span>
    </div>
  );
}
