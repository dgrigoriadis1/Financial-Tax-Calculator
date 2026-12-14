"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { EMPTY_PROFILE, PROFILE_STORAGE_KEY, parseProfile, type Profile } from "./schema";

type ProfileContextValue = {
  profile: Profile;
  /** False until the saved profile has been read from this browser. */
  ready: boolean;
  update: (change: Partial<Profile>) => void;
  clear: () => void;
};

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setProfile(parseProfile(window.localStorage.getItem(PROFILE_STORAGE_KEY)));
    } catch {
      // Storage blocked (private mode): the tools still work, they just won't remember.
    }
    setReady(true);
  }, []);

  const update = useCallback((change: Partial<Profile>) => {
    setProfile((prev) => {
      const next = parseProfile({ ...prev, ...change });
      try {
        window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore: storage may be full or blocked.
      }
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    try {
      window.localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // Ignore.
    }
    setProfile(EMPTY_PROFILE);
  }, []);

  const value = useMemo(() => ({ profile, ready, update, clear }), [profile, ready, update, clear]);
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileContextValue {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile must be used inside <ProfileProvider>");
  return ctx;
}
