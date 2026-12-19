import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { AccountGuard } from "./AccountGuard";
import { SavingsRoom } from "./SavingsRoom";

export default async function SavingsRoomPage() {
  const { t, locale } = await getDictionary();
  return (
    <>
      <h1>{t.room.title}</h1>
      <p className="muted"><RichText text={t.room.intro} /></p>
      <SavingsRoom t={t} locale={locale} />
      <AccountGuard t={t} locale={locale} />
      <p className="muted"><RichText text={t.room.nfa} /></p>
    </>
  );
}
