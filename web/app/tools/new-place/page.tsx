import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { NewPlace } from "./NewPlace";

export default async function NewPlacePage() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <h1>{t.place.title}</h1>
      <p className="muted"><RichText text={t.place.intro} /></p>
      <NewPlace t={t} locale={locale} />
      <p className="muted"><RichText text={t.place.nfa} /></p>
    </>
  );
}
