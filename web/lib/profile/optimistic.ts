/**
 * Optimistic saves with rollback, and the stale-then-fresh state of a signed-in page
 * (docs/design/speed.md tips 2 and 3, backlog 35).
 *
 * A tap that saves (move, pin, add or remove a stack; a setting) changes the screen at once and is
 * saved through the one save path (./sync.ts). Each such change is kept here as "pending" with the
 * values it replaced. If the account save fails, the pending changes are put back, newest first,
 * and the person sees a calm message with Retry, which applies them again. Typed figures are not
 * rolled back: they stay on this device and are saved later (docs/RESILIENCE.md case 1).
 *
 * Pure functions, so they're tested without a browser.
 */

/** One optimistic change: the keys it set, what they held before, and what it set them to. */
export interface Pending<P> {
  before: Partial<P>;
  after: Partial<P>;
}

/** Records a change against the profile it is applied to. */
export function pendingFor<P extends object>(prev: P, change: Partial<P>): Pending<P> {
  const before: Partial<P> = {};
  for (const k of Object.keys(change) as (keyof P)[]) before[k] = prev[k];
  return { before, after: { ...change } };
}

/**
 * Puts pending changes back, newest first. A key is put back only while it still holds what the
 * change set (same value), so a newer change to it is never lost. Returns the profile and the
 * changes that were actually put back, oldest first, for Retry.
 */
export function rollBack<P extends object>(current: P, pending: Pending<P>[]): { profile: P; undone: Pending<P>[] } {
  let profile = current;
  const undone: Pending<P>[] = [];
  for (let i = pending.length - 1; i >= 0; i -= 1) {
    const change = pending[i];
    const keys = (Object.keys(change.after) as (keyof P)[]).filter((k) => sameValue(profile[k], change.after[k]));
    if (keys.length === 0) continue;
    const next = { ...profile };
    for (const k of keys) next[k] = change.before[k] as P[keyof P];
    profile = next;
    undone.unshift(change);
  }
  return { profile, undone };
}

/** Retry: applies the changes that were put back again, oldest first. */
export function reapply<P extends object>(current: P, undone: Pending<P>[]): P {
  return undone.reduce<P>((p, change) => ({ ...p, ...change.after }), current);
}

/** Deep equality that ignores key order: two profiles with the same figures are the same. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => sameValue(v, b[i]));
  const ka = Object.keys(a as object);
  const kb = Object.keys(b as object);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && sameValue((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

/**
 * How fresh the figures on a signed-in page are. "device": last time's copy, the account not read
 * yet. "fresh": the account answered (with `changed` when its figures differed). "stale": the
 * account couldn't be read, so the page keeps last time's figures and says when they were last
 * updated from the account.
 */
export type Freshness = { kind: "device" } | { kind: "fresh"; changed: boolean } | { kind: "stale" };

/** What the quiet line under the page says, if anything. Signed out, nothing is ever stale. */
export function freshnessLine(f: Freshness, signedIn: boolean, checkedAt: string | null): { kind: "updated" } | { kind: "lastUpdated"; at: string } | { kind: "deviceOnly" } | null {
  if (!signedIn) return null;
  if (f.kind === "fresh") return f.changed ? { kind: "updated" } : null;
  if (f.kind === "stale") return checkedAt ? { kind: "lastUpdated", at: checkedAt } : { kind: "deviceOnly" };
  return null;
}
