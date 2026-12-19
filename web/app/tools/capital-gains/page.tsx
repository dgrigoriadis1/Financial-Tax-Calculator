import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { GainsTracker } from "./GainsTracker";

export default async function CapitalGainsPage() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <h1>{t.gains.title}</h1>
      <p className="muted">{t.gains.intro}</p>
      <GainsTracker t={t} locale={locale} />
      <p className="muted"><RichText text={t.gains.nfa} /></p>
    </>
  );
}
