"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getSavedProfile, saveProfileToAccount } from "@/app/profile/actions";
import { EMPTY_PROFILE, PROFILE_STORAGE_KEY, hasDetails, parseProfile, type Profile } from "./schema";

type ProfileContextValue = {
  profile: Profile;
  /** False until the saved profile has been read from this browser. */
  ready: boolean;
  /** True when the profile is also saved to the signed-in account. */
  synced: boolean;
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

/**
 * Holds the shared profile. It's always kept in this browser; for a signed-in
 * user it's also saved to their own account row, so it follows them. When both
 * exist on sign-in, the account copy wins; a browser-only profile is uploaded.
 */
export function ProfileProvider({ children, signedIn }: { children: ReactNode; signedIn: boolean }) {
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [ready, setReady] = useState(false);
  const [synced, setSynced] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let local = EMPTY_PROFILE;
    try {
      local = parseProfile(window.localStorage.getItem(PROFILE_STORAGE_KEY));
    } catch {
      // Storage blocked (private mode).
    }
    setProfile(local);
    setReady(true);
    if (!signedIn) return;
    let cancelled = false;
    getSavedProfile()
      .then(async (saved) => {
        if (cancelled) return;
        if (saved) {
          setProfile(saved);
          saveLocal(saved);
          setSynced(true);
        } else if (hasDetails(local)) {
          const r = await saveProfileToAccount(local);
          if (!cancelled) setSynced(r.ok);
        } else {
          setSynced(true);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  const pushToAccount = useCallback(
    (p: Profile | null) => {
      if (!signedIn) return;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        saveProfileToAccount(p)
          .then((r) => setSynced(r.ok))
          .catch(() => setSynced(false));
      }, 800);
    },
    [signedIn],
  );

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

  const value = useMemo(() => ({ profile, ready, synced, update, clear }), [profile, ready, synced, update, clear]);
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileContextValue {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile must be used inside <ProfileProvider>");
  return ctx;
}
