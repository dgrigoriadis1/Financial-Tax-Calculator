import { LookPicker } from "@/components/LookPicker";
import { RichText } from "@/components/RichText";
import { loadCards } from "@/lib/cards/load";
import { getDictionary } from "@/lib/i18n/server";
import { getUser } from "@/lib/supabase/server";
import { ProfileView } from "./ProfileView";

export default async function ProfilePage() {
  const { t, locale } = await getDictionary();
  const cards = await loadCards(locale);
  const { user } = await getUser();
  return (
    <>
      <h1>{t.profile.title}</h1>
      <p><RichText text={t.profile.intro} /></p>
      <p className="muted"><RichText text={user ? t.profile.privacySignedIn : t.profile.privacy} /></p>
      <ProfileView t={t} locale={locale} cardNames={Object.fromEntries(cards.map((c) => [c.id, `${c.issuer} ${c.name}`]))} />
      <LookPicker t={t} />
    </>
  );
}
