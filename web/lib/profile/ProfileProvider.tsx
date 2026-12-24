"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getSavedProfile, saveProfileToAccount } from "@/app/profile/actions";
import { EMPTY_PROFILE, PROFILE_STORAGE_KEY, hasDetails, parseProfile, type Profile } from "./schema";
import { pendingFor, reapply, rollBack, sameValue, type Freshness, type Pending } from "./optimistic";
import { createSync, onSignInChoice, type Sync, type SyncState } from "./sync";

/** Set to the account's id while this device holds profile changes that account hasn't saved yet. */
const UNSAVED_KEY = "anna_profile_unsaved";
/** When this device last had the account's copy (read or saved), with the account's id: `{"u":"…","at":"ISO time"}`. No amounts. */
const CHECKED_KEY = "anna_profile_checked";

/** How a change is saved: "optimistic" taps (stacks, settings) are put back if the account save fails. */
export type UpdateOptions = { optimistic?: boolean };

type ProfileContextValue = {
  profile: Profile;
  /** False until the saved profile has been read from this browser. */
  ready: boolean;
  /** True when the profile is also saved to the signed-in account. */
  synced: boolean;
  /** Saving to the signed-in account: "failed" means the change is kept on this device and will be tried again. */
  syncState: SyncState;
  /** Tries the account save again now, applying again any tap that was put back. */
  retrySync: () => void;
  /** How fresh the figures are on a signed-in page: last time's copy, refreshed, or stale. */
  freshness: Freshness;
  /** When this device last had the account's copy (ISO time), or null. */
  checkedAt: string | null;
  signedIn: boolean;
  update: (change: Partial<Profile>, opts?: UpdateOptions) => void;
  clear: () => void;
  /**
   * Reads the account's copy again (the pull-down on Home, design step 19). Resolves false when there is nothing
   * to refresh (not signed in). A change on this device that the account doesn't have yet is sent, never read over.
   */
  resync: () => Promise<boolean>;
};

const ProfileContext = createContext<ProfileContextValue | null>(null);

function saveLocal(p: Profile) {
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Storage blocked or full: the tools still work, they just won't remember.
  }
}

function readLocal(): Profile {
  try {
    return parseProfile(window.localStorage.getItem(PROFILE_STORAGE_KEY));
  } catch {
    // Storage blocked (private mode).
    return EMPTY_PROFILE;
  }
}

function markUnsaved(userId: string, unsaved: boolean) {
  try {
    if (unsaved) window.localStorage.setItem(UNSAVED_KEY, userId);
    else window.localStorage.removeItem(UNSAVED_KEY);
  } catch {
    // Storage blocked: nothing to mark.
  }
}

function readChecked(userId: string): string | null {
  try {
    const raw = JSON.parse(window.localStorage.getItem(CHECKED_KEY) ?? "null") as { u?: unknown; at?: unknown } | null;
    return raw && raw.u === userId && typeof raw.at === "string" && !Number.isNaN(Date.parse(raw.at)) ? raw.at : null;
  } catch {
    return null;
  }
}

function writeChecked(userId: string, at: string) {
  try {
    window.localStorage.setItem(CHECKED_KEY, JSON.stringify({ u: userId, at }));
  } catch {
    // Storage blocked: the date just isn't remembered.
  }
}

function unsavedFor(userId: string): boolean {
  try {
    return userId !== "" && window.localStorage.getItem(UNSAVED_KEY) === userId;
  } catch {
    return false;
  }
}

/**
 * Holds the shared profile. It's always kept in this browser; for a signed-in
 * user it's also saved to their own account row, so it follows them. When both
 * exist on sign-in, the account copy wins, unless this device has changes for
 * that account that never reached it (a failed save, or the page closed first):
 * those are sent up. A browser-only profile is uploaded. See ./sync.ts.
 */
export function ProfileProvider({ children, signedIn, userId = "" }: { children: ReactNode; signedIn: boolean; userId?: string }) {
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [ready, setReady] = useState(false);
  const [synced, setSynced] = useState(false);
  const [syncState, setSyncState] = useState<SyncState>("idle");
  const [freshness, setFreshness] = useState<Freshness>({ kind: "device" });
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const sync = useRef<Sync<Profile | null> | null>(null);
  // The profile as shown now, for the save's rollback (which runs outside React's updates).
  const current = useRef<Profile>(EMPTY_PROFILE);
  // The account's copy, once known: a rollback that lands back on it leaves nothing to save.
  const account = useRef<Profile | null>(null);
  // Optimistic taps not yet saved to the account, and the ones a failed save put back (for Retry).
  const pending = useRef<Pending<Profile>[]>([]);
  const undone = useRef<Pending<Profile>[]>([]);

  const show = useCallback((p: Profile) => {
    current.current = p;
    setProfile(p);
  }, []);

  const checked = useCallback(() => {
    const at = new Date().toISOString();
    writeChecked(userId, at);
    setCheckedAt(at);
  }, [userId]);

  useEffect(() => {
    if (!signedIn) return;
    const s = createSync<Profile | null>({
      save: (p) => saveProfileToAccount(p),
      onState: (state) => {
        setSyncState(state);
        if (state === "saved") {
          setSynced(true);
          account.current = current.current;
          pending.current = [];
          undone.current = [];
          checked();
          setFreshness((f) => (f.kind === "stale" ? { kind: "fresh", changed: false } : f));
        }
        if (state === "failed" || state === "signedOut") setSynced(false);
      },
      // A failed save puts optimistic taps back (docs/design/speed.md tip 2); typed figures stay
      // on this device and wait, as before (docs/RESILIENCE.md case 1).
      rollback: (sent) => {
        if (pending.current.length === 0) return { p: sent };
        const { profile: back, undone: putBack } = rollBack(current.current, pending.current);
        pending.current = [];
        undone.current = [...undone.current, ...putBack];
        if (putBack.length > 0) {
          saveLocal(back);
          show(back);
        }
        if (account.current && sameValue(back, account.current)) return null;
        return { p: back };
      },
      markUnsaved: (unsaved) => markUnsaved(userId, unsaved),
      isOnline: () => typeof navigator === "undefined" || navigator.onLine !== false,
      setTimer: (fn, ms) => window.setTimeout(fn, ms),
      clearTimer: (id) => window.clearTimeout(id as number),
    });
    sync.current = s;
    // The connection came back: send what's waiting straight away.
    const online = () => s.retry();
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("online", online);
      s.stop();
      sync.current = null;
    };
  }, [signedIn, userId, checked, show]);

  useEffect(() => {
    // Last time's figures first, from this device, with no wait (docs/design/speed.md tip 3).
    const local = readLocal();
    show(local);
    setReady(true);
    if (!signedIn) return;
    setCheckedAt(readChecked(userId));
    let cancelled = false;
    // Changes from an earlier visit that never reached this account (read before anything is typed now).
    const leftUnsaved = unsavedFor(userId);
    // Until the account answers, last time's copy is what it holds, unless this device kept changes
    // it never got; a rollback that lands back on it leaves nothing to save.
    account.current = leftUnsaved ? null : local;
    getSavedProfile()
      .then((saved) => {
        if (cancelled) return;
        // Read again: the person may have typed while the account copy was loading.
        const latest = readLocal();
        const choice = onSignInChoice({ accountHas: saved !== null, localHas: hasDetails(latest), localUnsaved: leftUnsaved });
        // The account's figures replace last time's in place, only when they differ; each changed
        // figure settles in with the number pop-in (components/Figure.tsx).
        const changed = choice === "account" && saved !== null && !sameValue(saved, latest);
        if (choice === "account" && saved) {
          account.current = saved;
          if (changed) {
            show(saved);
            saveLocal(saved);
          }
          setSynced(true);
        } else if (choice === "upload") {
          account.current = null;
          sync.current?.push(latest);
          sync.current?.retry();
        } else {
          account.current = latest;
          setSynced(true);
        }
        checked();
        setFreshness({ kind: "fresh", changed });
      })
      .catch(() => {
        // The account couldn't be read (offline, or the service is waking up): keep this device's
        // copy, say when it was last updated, and send it once the account answers if it holds
        // changes the account never got.
        if (cancelled) return;
        setFreshness({ kind: "stale" });
        if (leftUnsaved) sync.current?.push(readLocal());
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn, userId, checked, show]);

  const pushToAccount = useCallback(
    (p: Profile | null) => {
      if (!signedIn) return;
      sync.current?.push(p);
    },
    [signedIn],
  );

  const update = useCallback((change: Partial<Profile>, opts: UpdateOptions = {}) => {
    const prev = current.current;
    const next = parseProfile({ ...prev, ...change });
    // The screen changes at once; the save runs behind it (docs/design/speed.md tip 2).
    if (opts.optimistic && signedIn) {
      const set = Object.fromEntries(Object.keys(change).map((k) => [k, next[k as keyof Profile]])) as Partial<Profile>;
      pending.current = [...pending.current, pendingFor(prev, set)];
    }
    saveLocal(next);
    show(next);
    pushToAccount(next);
  }, [pushToAccount, show, signedIn]);

  const retrySync = useCallback(() => {
    const again = undone.current;
    undone.current = [];
    if (again.length > 0) {
      // Retry after a rollback: the taps that were put back are applied again and saved at once.
      const prev = current.current;
      const next = parseProfile(reapply(prev, again));
      // The rollback put each key back to its `before`, so the same changes can be put back again.
      pending.current = [...pending.current, ...again];
      saveLocal(next);
      show(next);
      pushToAccount(next);
    }
    sync.current?.retry();
  }, [pushToAccount, show]);

  const clear = useCallback(() => {
    try {
      window.localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // Ignore.
    }
    pending.current = [];
    undone.current = [];
    show(EMPTY_PROFILE);
    pushToAccount(null);
  }, [pushToAccount, show]);

  const resync = useCallback(async () => {
    if (!signedIn) return false;
    // This device holds changes the account hasn't confirmed: send them rather than read over them.
    const known = account.current;
    if (known === null || pending.current.length > 0 || undone.current.length > 0 || !sameValue(current.current, known)) {
      sync.current?.retry();
      return true;
    }
    try {
      const saved = await getSavedProfile();
      // Read again: the person may have typed while the account answered.
      if (saved && account.current === known && sameValue(current.current, known)) {
        const changed = !sameValue(saved, known);
        account.current = saved;
        if (changed) {
          show(saved);
          saveLocal(saved);
        }
        checked();
        setFreshness({ kind: "fresh", changed });
      }
    } catch {
      setFreshness({ kind: "stale" });
    }
    return true;
  }, [signedIn, checked, show]);

  const value = useMemo(
    () => ({ profile, ready, synced, syncState, retrySync, freshness, checkedAt, signedIn, update, clear, resync }),
    [profile, ready, synced, syncState, retrySync, freshness, checkedAt, signedIn, update, clear, resync],
  );
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileContextValue {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile must be used inside <ProfileProvider>");
  return ctx;
}
