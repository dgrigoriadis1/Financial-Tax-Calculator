import Link from "next/link";
import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { PRIVACY_OFFICER } from "@/lib/privacy";

const ORDER = ["purpose", "browser", "account", "where", "files", "shared", "never", "counts", "feedback", "keep", "rights", "cookies", "contact"] as const;

export default async function DataPage() {
  const { t } = await getDictionary();
  const s = t.data.sections as Record<string, string>;
  return (
    // A long read, so it takes the Editorial layout (design step 17): one reading column.
    <div className="editorial">
      <h1><RichText text={t.data.title} /></h1>
      <p className="muted"><RichText text={t.data.intro} /></p>
      {ORDER.map((k) => (
        <section key={k}>
          <h2><RichText text={s[`${k}H`]} /></h2>
          <p><RichText text={s[`${k}P`]} /></p>
          {k === "contact" && (
            <dl className="officer">
              <dt>{t.data.officerName}</dt>
              <dd>{PRIVACY_OFFICER.name || <span className="muted">{t.data.officerBlank}</span>}</dd>
              <dt>{t.data.officerEmail}</dt>
              <dd>
                {PRIVACY_OFFICER.email ? (
                  <a href={`mailto:${PRIVACY_OFFICER.email}`}>{PRIVACY_OFFICER.email}</a>
                ) : (
                  <span className="muted">{t.data.officerBlank}</span>
                )}
              </dd>
            </dl>
          )}
        </section>
      ))}
      <p><Link href="/faq">{t.data.faq}</Link></p>
    </div>
  );
}
