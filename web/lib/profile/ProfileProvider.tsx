"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getSavedProfile, saveProfileToAccount } from "@/app/profile/actions";
import { EMPTY_PROFILE, PROFILE_STORAGE_KEY, hasDetails, parseProfile, type Profile } from "./schema";
import { createSync, onSignInChoice, type Sync, type SyncState } from "./sync";

/** Set to the account's id while this device holds profile changes that account hasn't saved yet. */
const UNSAVED_KEY = "anna_profile_unsaved";

type ProfileContextValue = {
  profile: Profile;
  /** False until the saved profile has been read from this browser. */
  ready: boolean;
  /** True when the profile is also saved to the signed-in account. */
  synced: boolean;
  /** Saving to the signed-in account: "failed" means the change is kept on this device and will be tried again. */
  syncState: SyncState;
  /** Tries the account save again now. */
  retrySync: () => void;
  update: (change: Partial<Profile>) => void;
  clear: () => void;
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
  const sync = useRef<Sync<Profile | null> | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    const s = createSync<Profile | null>({
      save: (p) => saveProfileToAccount(p),
      onState: (state) => {
        setSyncState(state);
        if (state === "saved") setSynced(true);
        if (state === "failed" || state === "signedOut") setSynced(false);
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
  }, [signedIn, userId]);

  useEffect(() => {
    const local = readLocal();
    setProfile(local);
    setReady(true);
    if (!signedIn) return;
    let cancelled = false;
    // Changes from an earlier visit that never reached this account (read before anything is typed now).
    const leftUnsaved = unsavedFor(userId);
    getSavedProfile()
      .then((saved) => {
        if (cancelled) return;
        // Read again: the person may have typed while the account copy was loading.
        const latest = readLocal();
        const choice = onSignInChoice({ accountHas: saved !== null, localHas: hasDetails(latest), localUnsaved: leftUnsaved });
        if (choice === "account" && saved) {
          setProfile(saved);
          saveLocal(saved);
          setSynced(true);
        } else if (choice === "upload") {
          sync.current?.push(latest);
          sync.current?.retry();
        } else {
          setSynced(true);
        }
      })
      .catch(() => {
        // The account couldn't be read (offline, or the service is waking up): keep this device's
        // copy, and send it once the account answers if it holds changes the account never got.
        if (!cancelled && leftUnsaved) sync.current?.push(readLocal());
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn, userId]);

  const pushToAccount = useCallback(
    (p: Profile | null) => {
      if (!signedIn) return;
      sync.current?.push(p);
    },
    [signedIn],
  );

  const retrySync = useCallback(() => sync.current?.retry(), []);

  const update = useCallback((change: Partial<Profile>) => {
    setProfile((prev) => {
      const next = parseProfile({ ...prev, ...change });
      saveLocal(next);
      pushToAccount(next);
      return next;
    });
  }, [pushToAccount]);

  const clear = useCallback(() => {
    try {
      window.localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // Ignore.
    }
    setProfile(EMPTY_PROFILE);
    pushToAccount(null);
  }, [pushToAccount]);

  const value = useMemo(
    () => ({ profile, ready, synced, syncState, retrySync, update, clear }),
    [profile, ready, synced, syncState, retrySync, update, clear],
  );
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileContextValue {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile must be used inside <ProfileProvider>");
  return ctx;
}
