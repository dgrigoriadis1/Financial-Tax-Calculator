"use client";

import { humanDate } from "@/lib/ui/dates";
import Link from "next/link";
import { useMemo } from "react";
import { RichText } from "@/components/RichText";
import { QuickQuestion } from "@/components/QuickQuestion";
import { todayIso } from "@/lib/budget/engine";
import { familySummary } from "@/lib/family/engine";
import { GUARD_CHECKED_ON, GUARD_SOURCES } from "@/lib/guard/engine";
import { useMyShared } from "@/lib/household/SharedProvider";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { useMasked } from "@/lib/ui/HideAmounts";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/** The family stack: saving for the kids, and the shared costs that tie the household together. */
export function FamilyView({ t, locale, signedIn }: { t: Dictionary; locale: Locale; signedIn: boolean }) {
  const f = t.family;
  const q = t.quick.family;
  const { profile } = useProfile();
  const { mine } = useMyShared();
  const today = useMemo(() => todayIso(), []);
  const s = useMemo(() => familySummary(profile.guard.resp, mine, today), [profile.guard.resp, mine, today]);
  const money = useMasked((n: number) =>
    new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const day = (iso: string) =>
    humanDate(iso, locale, { relative: false, withYear: true });

  return (
    <>
      <section aria-labelledby="kids-heading">
        <h2 id="kids-heading">{f.kidsHeading}</h2>
        {s.kids.length === 0 ? (
          <p className="muted">
            {f.kidsNone} <Link href="/tools/savings-room#guard-heading">{f.kidsAdd}</Link>
          </p>
        ) : (
          <>
            {s.kidsToFullGrant > 0 && (
              <p className="stat-value">{fill(f.kidsTotal, { amount: money(s.kidsToFullGrant), month: money(s.kidsPerMonth) })}</p>
            )}
            <ul className="list">
              {s.kids.map((k, i) => (
                <li key={`${k.name}-${i}`}>
                  <strong>{k.name || fill(f.childN, { n: String(i + 1) })}</strong>:{" "}
                  {!k.grantAge
                    ? f.pastGrant
                    : k.toFullGrant > 0
                      ? fill(f.kidLine, { grant: money(k.grantThisYear), left: money(k.toFullGrant), month: money(k.perMonth) })
                      : fill(f.kidFull, { grant: money(k.grantThisYear) })}{" "}
                  <span className="muted">{fill(f.lifetimeLeft, { left: money(k.lifetimeLeft) })}</span>
                </li>
              ))}
            </ul>
            <p><Link href="/tools/savings-room#guard-heading">{f.kidsEdit}</Link></p>
          </>
        )}
        <p className="muted">
          {f.grantRule}{" "}
          <a href={GUARD_SOURCES.cesg} rel="noopener noreferrer" target="_blank">{f.source}</a> ({fill(f.checked, { date: humanDate(GUARD_CHECKED_ON, locale, { relative: false, withYear: true }) })})
        </p>
      </section>

      <section aria-labelledby="shared-heading">
        <h2 id="shared-heading">{f.sharedHeading}</h2>
        {!signedIn ? (
          <p className="muted"><RichText text={f.sharedSignIn} /> <Link href="/sign-in">{t.home.ctaAccount}</Link></p>
        ) : !mine ? (
          <p className="muted">{f.sharedNone} <Link href="/budget/shared">{f.sharedStart}</Link></p>
        ) : (
          <>
            <p className="stat-value">{fill(f.sharedMonthly, { amount: money(s.sharedMonthly) })}</p>
            {s.upcoming.length > 0 ? (
              <>
                <h3>{f.upcomingHeading}</h3>
                <ul className="list">
                  {s.upcoming.map((u, i) => (
                    <li key={`${u.name}-${i}`}>
                      {u.name}: {fill(f.upcomingLine, { amount: money(u.myAmount), date: day(u.date) })}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="muted">{f.upcomingNone}</p>
            )}
            <p className="muted"><RichText text={f.sharedInBudget} /></p>
            <p>
              <Link href="/budget/shared">{f.sharedOpen}</Link> · <Link href="/net-worth">{f.worthOpen}</Link>
            </p>
          </>
        )}
      </section>

      {/* A thin page ends with one easy question (design hand-off step 4, item 5). */}
      <QuickQuestion
        name="family"
        heading={t.quick.heading}
        question={q.question}
        note={q.note}
        options={[
          { id: "child", label: q.options.child, reply: q.replies.child, href: "/family/leave", link: q.links.child },
          { id: "moving", label: q.options.moving, reply: q.replies.moving, href: "/budget", link: q.links.moving },
          { id: "partner", label: q.options.partner, reply: q.replies.partner, href: "/tools/benefits", link: q.links.partner },
          { id: "nothing", label: q.options.nothing, reply: q.replies.nothing, href: "/tools/benefits", link: q.links.nothing },
        ]}
      />
    </>
  );
}
