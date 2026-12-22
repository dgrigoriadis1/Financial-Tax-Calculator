import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { formStamp } from "@/lib/security/limits";
import { FeedbackForm } from "./FeedbackForm";

export default async function FeedbackPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { t } = await getDictionary();
  const { from } = await searchParams;
  // Only keep a same-site path, never a full address.
  const page = typeof from === "string" && /^\/[A-Za-z0-9/_-]{0,199}$/.test(from) ? from : "";
  return (
    <>
      <h1>{t.feedback.title}</h1>
      <p className="muted"><RichText text={t.feedback.body} /></p>
      <FeedbackForm t={t} page={page} shown={formStamp()} />
    </>
  );
}
