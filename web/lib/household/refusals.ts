/**
 * Why a shared-budget action other than Save didn't happen (start, invite, name, who keeps it up,
 * sharing net worth, leave, join), so the page says so in plain words instead of a generic
 * "That didn't work" (docs/RESILIENCE.md case 12). Save has its own reasons (`saveRefusal` in
 * ./schema); this follows the same pattern: the server action returns a reason, the page picks the
 * matching sentence, and a dropped connection is told apart from a refusal.
 */
import type { Dictionary } from "../i18n/dictionaries";

export type ActionRefusal =
  | "signedOut" // the sign-in ended
  | "notMember" // no longer in the shared budget
  | "lookOnly" // can look but not change it
  | "inviteUsed" // invite link expired, already used, or not a real link
  | "already" // already in a shared budget
  | "full" // already 4 people
  | "tooManyInvites" // 5 invite links still waiting
  | "lastEditor" // someone has to keep it up
  | "network" // the call never reached the server, or its answer never came back
  | "error"; // anything else

export type Refused = { ok: false; reason: ActionRefusal };
export type ActionResult = { ok: true } | Refused;

export const refused = (reason: ActionRefusal): Refused => ({ ok: false, reason });

/** What `settle` gives back when the call itself fails: the page then says the connection dropped. */
export const NETWORK: Refused = refused("network");

/**
 * Checks before an action runs: signed in, still a member, and (for actions that change the shared
 * budget for everyone) allowed to change it. Null when the action may go ahead.
 */
export function memberRefusal(args: {
  signedIn: boolean;
  member: { canEdit: boolean } | null;
  needsEdit?: boolean;
}): ActionRefusal | null {
  if (!args.signedIn) return "signedOut";
  if (!args.member) return "notMember";
  if (args.needsEdit && !args.member.canEdit) return "lookOnly";
  return null;
}

/** Reads the database's refusal (the messages raised in supabase/migrations/*household*.sql). */
export function refusalFrom(message: unknown): ActionRefusal {
  const m = String(message ?? "");
  if (/not signed in/.test(m)) return "signedOut";
  if (/already in a household/.test(m)) return "already";
  if (/household full/.test(m)) return "full";
  if (/too many open invites/.test(m)) return "tooManyInvites";
  if (/invite not valid/.test(m)) return "inviteUsed";
  if (/keep it up/.test(m)) return "lastEditor";
  if (/not in a household/.test(m)) return "notMember";
  return "error";
}

type SharedStrings = Pick<
  Dictionary["shared"],
  "actSignedOut" | "actNotMember" | "actLookOnly" | "joinInvalid" | "joinAlready" | "full" | "tooManyInvites" | "lastEditor" | "actNetwork" | "error"
>;

/** The sentence the page shows for a refusal, in the page's language. */
export function refusalMessage(reason: ActionRefusal, s: SharedStrings): string {
  const say: Record<ActionRefusal, string> = {
    signedOut: s.actSignedOut,
    notMember: s.actNotMember,
    lookOnly: s.actLookOnly,
    inviteUsed: s.joinInvalid,
    already: s.joinAlready,
    full: s.full,
    tooManyInvites: s.tooManyInvites,
    lastEditor: s.lastEditor,
    network: s.actNetwork,
    error: s.error,
  };
  return say[reason] ?? s.error;
}
