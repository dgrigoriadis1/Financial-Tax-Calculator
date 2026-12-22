import Link from "next/link";
import { Card } from "@/components/Card";
import { GoalsIntro } from "@/components/GoalsIntro";
import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { getUser } from "@/lib/supabase/server";

/**
 * Settings in one grouped place (design system check 15, "group settings"): your details,
 * display, account, connections and your data, each a card with one line on what's in it and
 * one link to it. The top bar links here, so every setting is found the same way. Below them,
 * the goal questions (setup part 2) can be answered again or hidden from Home.
 */
export default async function SettingsPage() {
  const { t, locale } = await getDictionary();
  const { user } = await getUser();
  const s = t.settings;
  const groups = [
    { id: "profile", title: s.profileTitle, body: <RichText text={s.profileBody} />, href: "/profile", link: s.profileLink },
    { id: "display", title: s.displayTitle, body: <RichText text={s.displayBody} />, href: "/profile#display", link: s.displayLink },
    user
      ? { id: "account", title: s.accountTitle, body: <RichText text={s.accountBody} />, href: "/account", link: s.accountLink }
      : { id: "account", title: s.accountTitle, body: <RichText text={s.accountSignedOut} />, href: "/sign-in", link: s.accountSignIn },
    { id: "connections", title: s.connectionsTitle, body: <RichText text={s.connectionsBody} />, href: "/connections", link: s.connectionsLink },
    { id: "data", title: s.dataTitle, body: <RichText text={s.dataBody} />, href: "/data", link: s.dataLink },
  ];
  return (
    <>
      <h1>{s.title}</h1>
      <p className="muted"><RichText text={s.intro} /></p>
      <div className="settings-groups">
        {groups.map((g) => (
          <Card as="section" key={g.id} aria-labelledby={`settings-${g.id}`} data-group={g.id}>
            <h2 id={`settings-${g.id}`} className="minor">{g.title}</h2>
            <p className="muted">{g.body}</p>
            <p className="flush-bottom"><Link href={g.href}>{g.link}</Link></p>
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
