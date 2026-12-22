import { createHash } from "node:crypto";

/**
 * Abuse limits for the forms anyone can send: the sign-in link, feedback and
 * check counts (docs/SECURITY-LAUNCH.md items 10 and 14). Server only.
 *
 * The per-visitor limit lives in the database (public.take_request_slot,
 * supabase/migrations/20261222090000_request_slots.sql) because serverless
 * functions don't share memory. If the function isn't there yet or the database
 * is asleep, the limit lets the request through: the database's own triggers
 * still cap the totals, and a person is never blocked by our own outage.
 */

export type SlotBucket = "sign_in" | "feedback" | "count";

/** The visitor's internet address as Vercel reports it; "unknown" when there is none. */
export function clientAddress(h: Headers): string {
  const real = h.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 64);
  const first = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return first ? first.slice(0, 64) : "unknown";
}

/**
 * A one-way hash of the visitor's address mixed with today's date (UTC), so the
 * database never sees the address and a hash can't be linked from one day to
 * the next. Rows holding it are deleted within an hour.
 */
export function visitorKey(h: Headers, now: Date = new Date()): string {
  const day = now.toISOString().slice(0, 10);
  return createHash("sha256").update(`anna-slot:${day}:${clientAddress(h)}`).digest("hex");
}

/**
 * True when the request came from a page on this same site. Next.js already
 * refuses server actions from another site; this repeats the check where it
 * matters most, so a change in the framework can't quietly drop it. A missing
 * Origin (an old browser, or a plain form post some browsers send without one)
 * is allowed: the other limits still apply. `requireOrigin` refuses a missing Origin too, for
 * actions that send the person to another site (a provider sign-in), where every browser that can
 * run Anna sends one.
 */
export function sameOrigin(h: Headers, requireOrigin = false): boolean {
  const origin = h.get("origin");
  if (!origin) return !requireOrigin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host.split(",")[0].trim();
  } catch {
    return false;
  }
}

/** Shortest time a person takes to write and send feedback. Bots post at once. */
export const MIN_FILL_MS = 2500;

/** The time the form was shown, set by the server when it renders the page. */
export const formStamp = (now: number = Date.now()) => String(now);

/**
 * True when the form was sent too soon after it was shown, or without the time
 * the page put in it (a script posting straight to the action). A time in the
 * future is also refused. No upper limit: a tab left open for hours still sends.
 */
export function sentTooFast(stamp: unknown, now: number = Date.now(), min = MIN_FILL_MS): boolean {
  if (typeof stamp !== "string" || !/^\d{13}$/.test(stamp)) return true;
  const shown = Number(stamp);
  if (shown > now + 60_000) return true;
  return now - shown < min;
}

type RpcClient = {
  rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }>;
};

/** Takes one slot for this visitor. False only when the database says the limit is reached. */
export async function takeSlot(client: RpcClient, bucket: SlotBucket, key: string): Promise<boolean> {
  try {
    const { data, error } = await client.rpc("take_request_slot", { p_bucket: bucket, p_key: key });
    if (error) return true;
    return data !== false;
  } catch {
    return true;
  }
}

/** True when a database error is one of the rate-limit triggers saying no. */
export const isRateLimitError = (error: unknown): boolean =>
  typeof error === "object" && error !== null && /rate limit/i.test(String((error as { message?: unknown }).message ?? ""));
