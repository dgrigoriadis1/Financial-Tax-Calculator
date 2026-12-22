"use client";

import Link from "next/link";
import { useMemo, type CSSProperties } from "react";
import { RichText } from "@/components/RichText";
import { STACK_IDS, visibleStacks } from "@/lib/dashboard/stacks";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";

/**
 * The first screen's stack (design direction, Dec 19: "Stack Liquid, the layers
 * forming the logo"). One layer per stack the person has on, narrowest on top,
 * so the shape grows as they stack more of their money. Each layer takes its own
 * colour from the look (globals.css, never two of the same in one stack). Layers
 * settle in once on load; with Reduce motion they simply appear. On hover or
 * press the layers fan apart a little, like the mark opening (transitions doc, row 9).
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
      <ol className="home-stack-layers" aria-label={t.stacks.label} style={{ "--n": n } as CSSProperties}>
        {shown.map((id, i) => (
          <li
            key={id}
            style={{
              width: `${n > 1 ? 64 + (36 * i) / (n - 1) : 100}%`,
              animationDelay: `calc(var(--stagger) * ${i})`,
              // Its place from the top, so the layers fan apart on hover (transitions doc, row 9).
              "--i": i,
            } as CSSProperties}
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
