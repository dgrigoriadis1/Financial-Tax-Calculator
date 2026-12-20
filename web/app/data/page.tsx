import Link from "next/link";
import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";

const ORDER = ["purpose", "browser", "account", "where", "files", "shared", "never", "counts", "feedback", "keep", "rights", "cookies", "contact"] as const;

export default async function DataPage() {
  const { t } = await getDictionary();
  const s = t.data.sections as Record<string, string>;
  return (
    <>
      <h1><RichText text={t.data.title} /></h1>
      <p className="muted"><RichText text={t.data.intro} /></p>
      {ORDER.map((k) => (
        <section key={k}>
          <h2><RichText text={s[`${k}H`]} /></h2>
          <p><RichText text={s[`${k}P`]} /></p>
        </section>
      ))}
      <p><Link href="/faq">{t.data.faq}</Link></p>
    </>
  );
}
