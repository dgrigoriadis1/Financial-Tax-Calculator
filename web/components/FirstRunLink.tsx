"use client";

import Link from "next/link";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { hasDetails } from "@/lib/profile/schema";

/** On the home page, for people with nothing in their profile yet: a link to the first run. Never a redirect. */
export function FirstRunLink({ t }: { t: Dictionary }) {
  const { profile, ready } = useProfile();
  if (!ready || hasDetails(profile) || profile.stacks.custom) return null;
  return (
    <p className="notice">
      {t.start.homeLine} <Link href="/start">{t.start.title}</Link>
    </p>
  );
}
