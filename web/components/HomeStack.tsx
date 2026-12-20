"use client";

import Link from "next/link";
import { useMemo } from "react";
import { RichText } from "@/components/RichText";
import { STACK_IDS, visibleStacks } from "@/lib/dashboard/stacks";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";

/**
 * The first screen's stack (design direction, Dec 19: "Stack Liquid, the layers
 * forming the logo"). One layer per stack the person has on, narrowest on top,
 * so the shape grows as they stack more of their money. Layers settle in once
 * on load; with Reduce motion they simply appear.
 */
export function HomeStack({ t }: { t: Dictionary }) {
  const { profile } = useProfile();
  const shown = useMemo(() => visibleStacks(profile.stacks, profile), [profile]);
  const more = STACK_IDS.length - shown.length;
  const n = shown.length;
  return (
    <section className="home-stack" aria-labelledby="home-stack-heading">
      <h2 id="home-stack-heading">{t.home.stackHeading}</h2>
      <p className="muted"><RichText text={t.home.stackLead} /></p>
      <ol className="home-stack-layers" aria-label={t.stacks.label}>
        {shown.map((id, i) => (
          <li
            key={id}
            style={{
              width: `${n > 1 ? 64 + (36 * i) / (n - 1) : 100}%`,
              boxShadow: `0 5px 0 color-mix(in srgb, var(--forest) ${100 - Math.round((60 * i) / Math.max(1, n - 1))}%, var(--card))`,
              animationDelay: `${i * 70}ms`,
            }}
          >
            <RichText text={t.stacks.names[id]} />
          </li>
        ))}
      </ol>
      <p>
        <Link className="btn secondary" href="/dashboard">{t.home.stackOpen}</Link>
        {more > 0 ? <span className="muted"> {t.home.stackMore.replace("{n}", String(more))}</span> : null}
      </p>
    </section>
  );
}
