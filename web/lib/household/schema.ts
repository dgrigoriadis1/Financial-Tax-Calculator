/**
 * Shared budget (backlog 12): costs and plans that a partner or roommates
 * share, each with their own sign-in. Each person's own budget stays private
 * in their profile; their share of the shared items is added to it when Anna
 * works out their months, payday split and "coming up" list.
 */
import { z } from "zod";
import { monthlyShare } from "../budget/engine";
import { MAX_ITEMS, parseBudget, type Bill, type Budget, type Planned } from "../budget/schema";
import { parseProfile, type Profile } from "../profile/schema";

export const MAX_MEMBERS = 4;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export type SplitMode = "equal" | "custom";

export interface SharedData {
  bills: Bill[];
  planned: Planned[];
  split: SplitMode;
  /** With a custom split: each member's percent, by their user id. */
  shares: Record<string, number>;
}

export const EMPTY_SHARED: SharedData = { bills: [], planned: [], split: "equal", shares: {} };

export interface Member {
  userId: string;
  nickname: string;
  isMe: boolean;
  /** False when this member can only look at the shared items. */
  canEdit: boolean;
  /** The net worth totals this member chose to share, or null. */
  worth: SharedWorth | null;
}

/** What a member shares of their net worth: three totals and the month, nothing else. */
export interface SharedWorth {
  own: number;
  owe: number;
  net: number;
  /** YYYY-MM */
  month: string;
}

const money = z.coerce
  .number()
  .refine(Number.isFinite)
  .transform((n) => Math.max(-100_000_000, Math.min(100_000_000, Math.round(n * 100) / 100)));

export const sharedWorthSchema = z.object({
  own: money,
  owe: money,
  net: money,
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
});

/** Reads a stored shared_worth value; anything malformed counts as not shared. */
export function parseSharedWorth(raw: unknown): SharedWorth | null {
  const r = sharedWorthSchema.safeParse(raw);
  return r.success ? r.data : null;
}

/** Reads shared data safely: the same cleaning as a person's own budget, item by item. */
export function parseShared(raw: unknown): SharedData {
  if (!raw || typeof raw !== "object") return EMPTY_SHARED;
  const r = raw as Record<string, unknown>;
  const { bills, planned } = parseBudget({ bills: r.bills, planned: r.planned });
  const split: SplitMode = r.split === "custom" ? "custom" : "equal";
  const shares: Record<string, number> = {};
  if (r.shares && typeof r.shares === "object") {
    for (const [id, v] of Object.entries(r.shares as Record<string, unknown>)) {
      const n = Number(v);
      if (UUID.test(id) && Number.isFinite(n) && n >= 0 && Object.keys(shares).length < MAX_MEMBERS) shares[id] = Math.min(100, Math.round(n * 10) / 10);
    }
  }
  return { bills: bills.slice(0, MAX_ITEMS), planned: planned.slice(0, MAX_ITEMS), split, shares };
}

/**
 * One member's fraction of the shared costs. Equal split, or the custom
 * percents when they add up to 100 for the current members; otherwise equal,
 * so a half-filled split never leaves part of a cost unpaid.
 */
export function shareOf(data: SharedData, memberIds: string[], userId: string): number {
  if (memberIds.length === 0 || !memberIds.includes(userId)) return 0;
  if (data.split === "custom" && customSplitAddsUp(data, memberIds)) return (data.shares[userId] ?? 0) / 100;
  return 1 / memberIds.length;
}

export function customSplitAddsUp(data: SharedData, memberIds: string[]): boolean {
  const total = memberIds.reduce((s, id) => s + (data.shares[id] ?? 0), 0);
  return Math.abs(total - 100) < 0.05;
}

/** A member's part of the shared items, ready to add to their own budget. */
export interface MyShared {
  fraction: number;
  bills: Bill[];
  planned: Planned[];
  /** Monthly total of the member's share of shared costs (planned items not included). */
  monthly: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function myShared(data: SharedData, memberIds: string[], userId: string): MyShared | null {
  const fraction = shareOf(data, memberIds, userId);
  if (fraction <= 0) return null;
  // Ids get an "s" so they never clash with the person's own items.
  const bills = data.bills.map((b) => ({ ...b, id: `s${b.id}`.slice(0, 16), amount: round2(b.amount * fraction) }));
  const planned = data.planned.map((p) => ({ ...p, id: `s${p.id}`.slice(0, 16), amount: round2(p.amount * fraction) }));
  const monthly = round2(bills.reduce((s, b) => s + monthlyShare(b.amount, b.every), 0));
  return { fraction, bills, planned, monthly };
}

/** The budget Anna plans with: the person's own items plus their share of the shared ones. */
export function withShared(budget: Budget, mine: MyShared | null): Budget {
  if (!mine || (mine.bills.length === 0 && mine.planned.length === 0)) return budget;
  return { ...budget, bills: [...budget.bills, ...mine.bills], planned: [...budget.planned, ...mine.planned] };
}

/** What the page sends to save: shared data cleaned, with shares only for current members. */
export const nicknameSchema = z.string().transform((s) => s.replace(/[<>]/g, "").trim().slice(0, 40));

export function cleanForSave(raw: unknown, memberIds: string[]): SharedData {
  const data = parseShared(raw);
  const shares: Record<string, number> = {};
  for (const id of memberIds) if (id in data.shares) shares[id] = data.shares[id];
  return { ...data, shares };
}

/** Invite tokens: 32 random bytes as hex. Only a hash is stored. */
export const INVITE_TOKEN = /^[a-f0-9]{64}$/;

/** Cookie that holds an invite for an hour while the person signs in. */
export const JOIN_COOKIE = "anna-join";

/**
 * Reads what the calendar feed function returns: the owner's saved details,
 * plus their household's shared items and member ids when they have one.
 * Gives the profile with the owner's share added to their budget.
 */
export function feedProfile(raw: unknown): Profile {
  if (!raw || typeof raw !== "object") return parseProfile(null);
  const r = raw as Record<string, unknown>;
  const profile = parseProfile(r.details);
  const me = typeof r.me === "string" ? r.me : "";
  const members = Array.isArray(r.members) ? r.members.filter((m): m is string => typeof m === "string" && UUID.test(m)) : [];
  if (!r.shared || !UUID.test(me) || !members.includes(me)) return profile;
  return { ...profile, budget: withShared(profile.budget, myShared(parseShared(r.shared), members, me)) };
}
