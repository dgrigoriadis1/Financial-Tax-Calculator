import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { Next1000 } from "./Next1000";

export default async function Next1000Page() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <h1>{t.next.title}</h1>
      <p className="muted"><RichText text={t.next.intro} /></p>
      <Next1000 t={t} locale={locale} />
      <p className="muted"><RichText text={t.next.nfa} /></p>
    </>
  );
}
