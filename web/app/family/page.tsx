import Link from "next/link";
import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { getUser } from "@/lib/supabase/server";
import { FamilyView } from "./FamilyView";

export default async function FamilyPage() {
  const { t, locale } = await getDictionary();
  const { user } = await getUser();
  return (
    <>
      <h1>{t.family.title}</h1>
      <p className="muted"><RichText text={t.family.intro} /></p>
      <FamilyView t={t} locale={locale} signedIn={Boolean(user)} />
      <p><Link href="/family/leave">{t.leave.familyLink}</Link></p>
      <p className="muted"><RichText text={t.family.nfa} /></p>
    </>
  );
}
