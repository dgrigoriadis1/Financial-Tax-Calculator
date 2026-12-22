import Link from "next/link";
import type { ReactNode } from "react";
import { setLocale, signOut } from "@/app/actions";
import { Card } from "@/components/Card";
import { DownloadDetails } from "@/components/DownloadDetails";
import { GoalsIntro } from "@/components/GoalsIntro";
import { RichText } from "@/components/RichText";
import { TourReplay } from "@/components/TourReplay";
import { getDictionary } from "@/lib/i18n/server";
import { signInRows } from "@/lib/settings/sign-in-methods";
import { getUser } from "@/lib/supabase/server";

/** One setting: what it is, a line on what it does or holds, and the one thing to do about it. */
type Row = { id: string; label: ReactNode; detail?: ReactNode; action?: ReactNode };
type Group = { id: string; title: string; rows: Row[] };

/**
 * Settings: account, sign-in and data (idea 30, Dimitri Dec 21, 2026; design hand-off "Dec 22:
 * ideas 29 and 30"). Five groups, each a list of rows, one setting per row, so a setting is added
 * or removed by one row here without a redesign. The ways to sign in come from
 * lib/settings/sign-in-methods.ts. Below them, the goal questions (setup part 2) can be answered
 * again or hidden from Home.
 */
export default async function SettingsPage() {
  const { t, locale } = await getDictionary();
  const { user } = await getUser();
  const s = t.settings;
  const link = (href: string, text: string) => <Link href={href}>{text}</Link>;

  const account: Row[] = user
    ? [
        { id: "email", label: s.accountEmail, detail: user.email },
        { id: "saved", label: s.accountSaved, detail: s.accountBody, action: link("/account", s.accountLink) },
        {
          id: "sign-out",
          label: s.signOutLabel,
          detail: s.signOutBody,
          action: (
            <form action={signOut}>
              <button type="submit" className="btn secondary">{t.nav.signOut}</button>
            </form>
          ),
        },
        { id: "delete", label: s.deleteLabel, detail: s.deleteBody, action: link("/account#delete-heading", s.deleteLink) },
      ]
    : [
        { id: "signed-out", label: s.accountNone, detail: <RichText text={s.accountSignedOut} />, action: link("/sign-in", s.accountSignIn) },
      ];

  const methods: Row[] = signInRows().map((m) => ({
    id: m.id,
    label: s.methods[m.id],
    detail: m.id === "email" ? s.methodEmailBody : undefined,
    action: m.state === "active" ? <span className="badge">{s.methodActive}</span> : <span className="muted">{s.methodLater}</span>,
  }));

  const groups: Group[] = [
    { id: "account", title: s.accountTitle, rows: account },
    { id: "sign-in", title: s.signInTitle, rows: methods },
    {
      id: "notifications",
      title: s.notificationsTitle,
      rows: [{ id: "reminders", label: s.remindersLabel, detail: <RichText text={s.remindersBody} />, action: link("/budget#reminders", s.remindersLink) }],
    },
    {
      id: "display",
      title: s.displayTitle,
      rows: [
        { id: "look", label: s.lookLabel, detail: s.displayBody, action: link("/profile#display", s.displayLink) },
        { id: "stacks", label: s.stacksLabel, detail: s.stacksBody, action: link("/dashboard", s.stacksLink) },
        { id: "tour", label: s.tourLabel, detail: s.tourBody, action: <TourReplay label={s.tourReplay} /> },
        {
          id: "language",
          label: s.languageLabel,
          detail: s.languageNow,
          action: (
            <form action={setLocale}>
              <input type="hidden" name="locale" value={locale === "en" ? "fr" : "en"} />
              <button type="submit" className="btn secondary" lang={locale === "en" ? "fr" : "en"}>{t.nav.language}</button>
            </form>
          ),
        },
      ],
    },
    {
      id: "data",
      title: s.dataTitle,
      rows: [
        { id: "where", label: s.whereLabel, detail: <RichText text={user ? s.whereAccount : s.whereDevice} /> },
        { id: "details", label: s.profileTitle, detail: s.profileBody, action: link("/profile", s.profileLink) },
        { id: "download", label: s.downloadLabel, detail: t.exportData.hint, action: <DownloadDetails t={t} /> },
        { id: "connections", label: s.connectionsTitle, detail: <RichText text={s.connectionsBody} />, action: link("/connections", s.connectionsLink) },
        { id: "handling", label: <RichText text={s.handlingLabel} />, detail: <RichText text={s.dataBody} />, action: link("/data", s.dataLink) },
      ],
    },
  ];

  return (
    <>
      <h1>{s.title}</h1>
      <p className="muted"><RichText text={s.intro} /></p>
      <div className="settings-stack">
        {groups.map((g) => (
          <Card as="section" key={g.id} aria-labelledby={`settings-${g.id}`} data-group={g.id}>
            <h2 id={`settings-${g.id}`} className="minor">{g.title}</h2>
            <ul className="list settings-rows">
              {g.rows.map((r) => (
                <li key={r.id} data-row={r.id}>
                  <span>
                    <strong>{r.label}</strong>
                    {r.detail && <span className="muted settings-detail">{r.detail}</span>}
                  </span>
                  {r.action}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
      {/* Setup part 2: answer the goal questions again, or keep them off Home (components/GoalsIntro.tsx). */}
      <div className="space-above">
        <GoalsIntro t={t} locale={locale} place="settings" />
      </div>
    </>
  );
}
