"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect } from "react";

/**
 * Re-applies the look after moving to another page, so the first screen's look
 * (Stack Liquid, home page only, until a look is picked) doesn't follow the
 * person to other pages. The rule itself lives in lib/ui/prepaint.ts.
 */
export function LookRoute() {
  const pathname = usePathname();
  useLayoutEffect(() => {
    (window as Window & { annaApplyLook?: () => void }).annaApplyLook?.();
  }, [pathname]);
  return null;
}
