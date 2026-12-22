import { QuickQuestion } from "@/components/QuickQuestion";
import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { formStamp } from "@/lib/security/limits";
import { FeedbackForm } from "./FeedbackForm";

export default async function FeedbackPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { t } = await getDictionary();
  const { from } = await searchParams;
  const q = t.quick.feedback;
  // Only keep a same-site path, never a full address.
  const page = typeof from === "string" && /^\/[A-Za-z0-9/_-]{0,199}$/.test(from) ? from : "";
  return (
    <>
      <h1>{t.feedback.title}</h1>
      <p className="muted"><RichText text={t.feedback.body} /></p>
      <FeedbackForm t={t} page={page} shown={formStamp()} />
      {/* A thin page ends with one easy question (design hand-off step 4, item 5). */}
      <QuickQuestion
        name="feedback"
        heading={t.quick.whileHere}
        question={q.question}
        note={q.note}
        options={[
          { id: "bills", label: q.options.bills, reply: q.replies.bills, href: "/budget", link: q.links.bills },
          { id: "tax", label: q.options.tax, reply: q.replies.tax, href: "/tools/tax-calculator", link: q.links.tax },
          { id: "purchase", label: q.options.purchase, reply: q.replies.purchase, href: "/budget#goals", link: q.links.purchase },
          { id: "other", label: q.options.other, reply: q.replies.other, focus: "feedback-message" },
        ]}
      />
    </>
  );
}
