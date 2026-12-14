"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { getMyShared } from "@/app/budget/shared/actions";
import type { MyShared } from "./schema";

type SharedContextValue = {
  /** The signed-in person's share of their household's shared costs and plans, or null. */
  mine: MyShared | null;
  /** Read it again after the shared budget changes. */
  refresh: () => void;
};

const SharedContext = createContext<SharedContextValue>({ mine: null, refresh: () => {} });

/** Loads the person's share of a shared budget once they're signed in. Signed out, there's nothing to load. */
export function SharedProvider({ children, signedIn }: { children: ReactNode; signedIn: boolean }) {
  const [mine, setMine] = useState<MyShared | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!signedIn) {
      setMine(null);
      return;
    }
    let cancelled = false;
    getMyShared()
      .then((m) => {
        if (!cancelled) setMine(m);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [signedIn, version]);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  return <SharedContext.Provider value={{ mine, refresh }}>{children}</SharedContext.Provider>;
}

export const useMyShared = () => useContext(SharedContext);
