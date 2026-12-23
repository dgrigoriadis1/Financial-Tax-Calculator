"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { RichText } from "./RichText";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { STACK_HREF, STACK_IDS, stackForPath, visibleStacks, type StackId } from "@/lib/dashboard/stacks";

/** The pages that count as tools: every stack's own page and every page in the Tools list. */
function toolPaths(tools: { href: string }[]): Set<string> {
  return new Set([...STACK_IDS.map((id) => STACK_HREF[id].split("#")[0]), ...tools.map((t) => t.href)]);
}

/**
 * A tool page on an iPad held sideways (design hand-off step 11, Dec 23): Home's stacks list on the left (360 px) with
 * the open tool's stack selected, and the tool on the right at its phone sizes. A tool that isn't on Home gets one
 * selected row at the bottom under "Open now", gone once the person leaves it. Every other layout hides the list
 * (globals.css), so phones, an iPad upright and computers are unchanged.
 */
export function ToolFrame({
  children,
  tools,
  labels,
}: {
  children: ReactNode;
  tools: { href: string; label: string }[];
  labels: { label: string; openNow: string; names: Record<StackId, string> };
}) {
  const pathname = usePathname() ?? "/";
  const { profile, ready } = useProfile();
  const path = pathname.replace(/\/+$/, "") || "/";
  if (!toolPaths(tools).has(path)) return <>{children}</>;

  const here = stackForPath(path);
  const shown = ready ? visibleStacks(profile.stacks, profile) : [];
  const onHome = here !== null && shown.includes(here);
  const extra = onHome ? null : here !== null ? labels.names[here] : (tools.find((t) => t.href === path)?.label ?? null);
  const row = (key: string, href: string, name: string, current: boolean) => (
    <li key={key}>
      <Link href={href} aria-current={current ? "page" : undefined}>
        <RichText text={name} />
      </Link>
    </li>
  );
  return (
    <div className="tool-frame">
      <nav className="tool-rail" aria-label={labels.label}>
        <ul>{shown.map((id) => row(id, STACK_HREF[id], labels.names[id], id === here))}</ul>
        {extra && (
          <>
            <p className="tool-rail-now">{labels.openNow}</p>
            <ul>{row("now", path, extra, true)}</ul>
          </>
        )}
      </nav>
      <div className="tool-body">{children}</div>
    </div>
  );
}
