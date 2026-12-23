import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";

const ORDER = ["free", "sell", "data", "statement", "sources", "advice", "shared", "app", "gains", "guard", "loan", "counts"] as const;

export default async function FaqPage() {
  const { t } = await getDictionary();
  const items = t.faq.items as Record<string, string>;
  return (
    <div className="faq editorial">
      <h1>{t.faq.title}</h1>
      <p className="muted"><RichText text={t.faq.intro} /></p>
      {ORDER.map((k) => (
        <details key={k}>
          <summary><RichText text={items[`${k}Q`]} /></summary>
          <p><RichText text={items[`${k}A`]} /></p>
        </details>
      ))}
    </div>
  );
}
