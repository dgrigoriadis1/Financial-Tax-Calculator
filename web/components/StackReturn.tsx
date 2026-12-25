"use client";

import { useStackReturn } from "@/lib/ui/view-transition";

/** The way back to Home shrinks the page into the stack that opened it (design step 22; lib/ui/view-transition.ts). */
export function StackReturn() {
  useStackReturn();
  return null;
}
