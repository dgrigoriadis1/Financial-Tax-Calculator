import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { LeaveView } from "./LeaveView";

export default async function LeavePage() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <h1>{t.leave.title}</h1>
      <p className="muted"><RichText text={t.leave.intro} /></p>
      <LeaveView t={t} locale={locale} />
      <p className="muted"><RichText text={t.leave.nfa} /></p>
    </>
  );
}
