import { RichText } from "@/components/RichText";
import { mapAccounts, sampleProvider, spendingFrom } from "@/lib/connections/engine";
import { getDictionary } from "@/lib/i18n/server";
import { humanDate } from "@/lib/ui/dates";

/**
 * Connected accounts. No real bank or brokerage is connected yet; this page
 * shows how a connection would come in, using made-up sample accounts, so the
 * layer can be checked end to end. Nothing here is saved.
 */
export default async function ConnectionsPage() {
  const { t, locale } = await getDictionary();
  const c = t.connections;
  const data = await sampleProvider.fetch();
  const mapped = mapAccounts(data.accounts);
  const spend = spendingFrom(data.transactions, data.accounts.map((a) => a.name));
  const money = new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", { style: "currency", currency: "CAD" });
  return (
    <>
      <h1>{c.title}</h1>
      <p><RichText text={c.intro} /></p>
      <p className="notice">{c.none}</p>
      <h2>{c.sampleHeading}</h2>
      <p className="muted"><RichText text={c.sampleIntro} /></p>
      <h3>{c.assets}</h3>
      <ul className="list">
        {mapped.assets.map((a) => (
          <li key={a.name}>{a.name}: {money.format(a.value)}</li>
        ))}
      </ul>
      <h3>{c.debts}</h3>
      <ul className="list">
        {mapped.debts.map((d, i) => (
          <li key={i}>{t.next.kinds[d.kind]}: {money.format(d.balance)}{d.rate > 0 ? `, ${d.rate}%` : ""}</li>
        ))}
      </ul>
      <h3>{c.spending}</h3>
      <ul className="list">
        {spend.map((s, i) => (
          <li key={i}>{s.description}, {humanDate(s.date, locale, { relative: false })}: {money.format(s.amount)}</li>
        ))}
      </ul>
      <h3>{c.left}</h3>
      <ul className="list">
        {mapped.skipped.map((s) => (
          <li key={s.name}>{s.name}: {c.reasons[s.reason]}</li>
        ))}
      </ul>
      <p className="muted"><RichText text={c.later} /></p>
    </>
  );
}
