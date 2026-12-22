"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { shareMyWorth } from "@/app/budget/shared/actions";
import { settle } from "@/lib/ui/safe";
import { NETWORK, refusalMessage, type ActionRefusal, type ActionResult } from "@/lib/household/refusals";
import type { SharedWorth } from "@/lib/household/schema";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { netWorth } from "@/lib/networth/engine";
import { todayIso } from "@/lib/budget/engine";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { useMasked } from "@/lib/ui/HideAmounts";

export interface HouseholdMember {
  nickname: string;
  isMe: boolean;
  worth: SharedWorth | null;
}

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/** Each member's shared net worth and the total, for a shared budget's members. */
export function HouseholdWorth({ t, locale, members }: { t: Dictionary; locale: Locale; members: HouseholdMember[] | null }) {
  const h = t.household;
  const { profile, ready } = useProfile();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState<ActionRefusal | null>(null);
  const mine = useMemo(() => netWorth(profile.assets, profile.debts), [profile.assets, profile.debts]);
  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((n: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const monthName = (m: string) => new Intl.DateTimeFormat(fmt, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`));

  if (!ready) return null;
  if (!members) {
    return (
      <section>
        <h2>{h.title}</h2>
        <p className="muted">{h.none} <Link href="/budget/shared">{h.noneLink}</Link></p>
      </section>
    );
  }
  const me = members.find((m) => m.isMe);
  const shared = members.filter((m) => m.worth);
  const total = shared.reduce((s, m) => s + (m.worth?.net ?? 0), 0);
  const send = (value: SharedWorth | null) =>
    start(async () => {
      const r = await settle<ActionResult>(() => shareMyWorth(value), NETWORK);
      setFailed(r.ok ? null : r.reason);
      if (r.ok) router.refresh();
    });

  return (
    <section>
      <h2>{h.title}</h2>
      <p className="muted">{h.intro}</p>
      <ul className="list">
        {members.map((m, i) => (
          <li key={i}>
            <span>{m.isMe ? h.you : m.nickname}</span>
            {m.worth ? (
              <span>
                <strong>{money(m.worth.net)}</strong> <span className="muted">({fill(h.sharedOn, { month: monthName(m.worth.month) })})</span>
              </span>
            ) : (
              <span className="muted">{h.notShared}</span>
            )}
          </li>
        ))}
      </ul>
      {shared.length > 0 && <p className="stat-value">{fill(h.total, { amount: money(total), count: String(shared.length), members: String(members.length) })}</p>}
      <div className="btn-row">
        <button type="button" className="btn" disabled={pending} onClick={() => send({ own: mine.own, owe: mine.owe, net: mine.net, month: todayIso().slice(0, 7) })}>
          {me?.worth ? h.update : h.share}
        </button>
        {me?.worth && (
          <button type="button" className="btn secondary" disabled={pending} onClick={() => send(null)}>{h.stop}</button>
        )}
      </div>
      {failed && <p className="error" role="status">{failed === "error" ? h.error : refusalMessage(failed, t.shared)}</p>}
    </section>
  );
}
