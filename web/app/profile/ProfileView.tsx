"use client";

import Link from "next/link";
import { useState } from "react";
import { SPEND_CATEGORIES } from "@/lib/cards/engine";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { hasDetails } from "@/lib/profile/schema";
import { PROVINCES } from "@/lib/tax/provinces";

export function ProfileView({ t, locale, cardNames }: { t: Dictionary; locale: Locale; cardNames: Record<string, string> }) {
  const { profile, ready, clear } = useProfile();
  const [cleared, setCleared] = useState(false);
  const money = (n: number) =>
    new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n);

  if (!ready) return null;
  if (cleared) return <p className="notice">{t.profile.cleared}</p>;
  if (!hasDetails(profile)) {
    return (
      <p>
        {t.profile.empty} <Link href="/check">{t.nav.moneyCheck}</Link>
      </p>
    );
  }

  const spendLines = SPEND_CATEGORIES.filter((c) => (profile.spend[c] ?? 0) > 0).map(
    (c) => `${t.cards.categories[c]}: ${money(profile.spend[c] ?? 0)}`,
  );
  const card =
    profile.currentCard === "none" ? t.check.cardNone : profile.currentCard === "other" ? t.check.cardOther : cardNames[profile.currentCard] ?? t.profile.notSet;
  const travel = { no: t.cards.travelNo, sometimes: t.cards.travelSometimes, often: t.cards.travelOften }[profile.travel];

  return (
    <section>
      <dl>
        <dt>{t.profile.province}</dt>
        <dd>{PROVINCES[profile.province].name}</dd>
        <dt>{t.profile.income}</dt>
        <dd>{profile.income > 0 ? money(profile.income) : t.profile.notSet}</dd>
        <dt>{t.profile.rrsp}</dt>
        <dd>{profile.rrsp > 0 ? money(profile.rrsp) : t.profile.notSet}</dd>
        <dt>{t.profile.spend}</dt>
        <dd>{spendLines.length > 0 ? spendLines.join(" · ") : t.profile.notSet}</dd>
        <dt>{t.profile.currentCard}</dt>
        <dd>{card}</dd>
        <dt>{t.profile.travel}</dt>
        <dd>{travel}</dd>
      </dl>
      <p className="muted">
        {t.profile.usedBy}: {t.profile.tools}
      </p>
      <div className="btn-row">
        <Link className="btn" href="/check">{t.nav.moneyCheck}</Link>
        <button
          className="btn secondary"
          type="button"
          onClick={() => {
            clear();
            setCleared(true);
          }}
        >
          {t.profile.clear}
        </button>
      </div>
    </section>
  );
}
