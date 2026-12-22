import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { NoticeReader } from "./NoticeReader";

export default async function TaxNoticePage() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <h1>{t.notice.title}</h1>
      <p className="muted"><RichText text={t.notice.intro} /></p>
      <NoticeReader t={t} locale={locale} />
      <p className="muted"><RichText text={t.notice.nfa} /></p>
    </>
  );
}
