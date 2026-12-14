import Link from "next/link";
import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { StatementUpload } from "./StatementUpload";

export default async function StatementPage() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <p><Link href="/budget">{t.statement.back}</Link></p>
      <h1>{t.statement.title}</h1>
      <p className="muted"><RichText text={t.statement.intro} /></p>
      <StatementUpload t={t} locale={locale} />
      <p className="muted"><RichText text={t.statement.nfa} /></p>
    </>
  );
}
