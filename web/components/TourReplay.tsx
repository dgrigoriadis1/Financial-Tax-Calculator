"use client";

import { useRouter } from "next/navigation";
import { useProfile } from "@/lib/profile/ProfileProvider";

/** Settings, Make it yours: "Replay the tour" sets the quick tour as due in the profile and opens Home, where it starts. */
export function TourReplay({ label }: { label: string }) {
  const { update } = useProfile();
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn secondary"
      onClick={() => {
        update({ tour: "due" }, { optimistic: true });
        router.push("/dashboard");
      }}
    >
      {label}
    </button>
  );
}
