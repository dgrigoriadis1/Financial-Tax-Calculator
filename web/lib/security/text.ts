/**
 * One way to clean any short text a person types (a cost's name, a goal, a nickname, a note),
 * on the server and in the browser alike (docs/RESILIENCE.md case 13: huge or odd input).
 *
 * - Tabs, line breaks and runs of spaces become one space, so a pasted paragraph stays one line.
 *   Spaces at the start go; one space at the end stays, so typing a name word by word works.
 * - Control characters, the invisible direction marks that can make text read backwards
 *   (U+202A to U+202E, U+2066 to U+2069) and stray byte-order marks are dropped.
 * - Half an emoji (a lone surrogate) is dropped. The database refuses text holding one, so before
 *   this, an emoji cut in two by the length limit made every later save of the profile fail.
 * - `<` and `>` are dropped, as before.
 * - The length limit counts what a person sees as one character (an emoji with a skin tone or a
 *   family emoji counts once) and never cuts one in half.
 *
 * Emoji, accents and every language's letters are kept.
 */

// Control characters (C0, DEL, C1), direction overrides and isolates, and the byte-order mark.
// Built from code points so no invisible character sits in this file.
const range = (a: number, b: number) => `\\u${a.toString(16).padStart(4, "0")}-\\u${b.toString(16).padStart(4, "0")}`;
const DROP = new RegExp(`[${range(0x00, 0x08)}${range(0x0b, 0x0c)}${range(0x0e, 0x1f)}${range(0x7f, 0x9f)}${range(0x202a, 0x202e)}${range(0x2066, 0x2069)}\\ufeff<>]`, "g");
const SPACES = /\s+/g;
const LONE_SURROGATE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g;

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;

/** The first `max` characters as a person sees them, never cutting an emoji or an accent in half. */
export function firstChars(text: string, max: number): string {
  if (max <= 0) return "";
  // Quick path: short text can't be over the limit.
  if (text.length <= max) return text;
  if (!segmenter) return Array.from(text).slice(0, max).join("");
  let out = "";
  let n = 0;
  for (const { segment } of segmenter.segment(text)) {
    if (n === max) break;
    out += segment;
    n += 1;
  }
  return out;
}

/** How many characters a person sees. */
export function charCount(text: string): number {
  if (!segmenter) return Array.from(text).length;
  let n = 0;
  for (const _ of segmenter.segment(text)) n += 1;
  return n;
}

/**
 * Cleans one line of typed text and keeps at most `max` characters. Anything that isn't text
 * (a number, an object, nothing) becomes "". Very long input is cut before any other work, so a
 * pasted essay costs no more than a short name.
 */
export function cleanText(raw: unknown, max: number): string {
  if (typeof raw !== "string") return "";
  // A person never types more than a few times the limit; cut early so the rest stays cheap.
  const head = raw.length > max * 8 + 64 ? raw.slice(0, max * 8 + 64) : raw;
  // One space at the end stays: these fields save as the person types, so trimming it would eat
  // the space before they type the next word ("Rent and hydro" came out "Rentandhydro").
  const cleaned = head.replace(LONE_SURROGATE, "").replace(DROP, "").replace(SPACES, " ").trimStart();
  return firstChars(cleaned, max);
}

const DROP_KEEP_LINES = new RegExp(`[${range(0x00, 0x08)}${range(0x0b, 0x0c)}${range(0x0e, 0x1f)}${range(0x7f, 0x9f)}${range(0x202a, 0x202e)}${range(0x2066, 0x2069)}\\ufeff]`, "g");

/**
 * Cleans a longer message (the feedback box): line breaks and tabs stay, everything `cleanText`
 * drops for being invisible or half a character is dropped too, and the database never sees a
 * character it refuses. `<` and `>` stay, since this text is only ever shown as text.
 */
export function cleanMessage(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(LONE_SURROGATE, "").replace(DROP_KEEP_LINES, "").replace(/\r\n?/g, "\n").trim();
}
