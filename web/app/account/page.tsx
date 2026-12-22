import { redirect } from "next/navigation";
import { getDictionary } from "@/lib/i18n/server";
import { getUser } from "@/lib/supabase/server";
import { humanDate, withHumanDates } from "@/lib/ui/dates";
import { deleteScenario } from "./actions";
import { DeleteAccount } from "./DeleteAccount";

type Row = { id: string; name: string; province: string; tax_year: number; created_at: string; result: { totalTax?: number } | null };

export default async function AccountPage() {
  const { t, locale } = await getDictionary();
  const { supabase, user } = await getUser();
  if (!supabase || !user) redirect("/sign-in");

  const { data } = await supabase
    .from("tax_scenarios")
    .select("id, name, province, tax_year, created_at, result")
    .order("created_at", { ascending: false })
    .limit(50);
  const rows = (data ?? []) as Row[];
  // The person's own security log: event and time only.
  const { data: events } = await supabase.from("audit_events").select("id, event, created_at").order("created_at", { ascending: false }).limit(20);
  // Human dates (design system check 16): "Today, 9:41 a.m.", "Dec 18, 2:05 p.m.", Toronto time as the page says.
  const toronto = (at: string) => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "America/Toronto" }).format(new Date(at));
  const clock = new Intl.DateTimeFormat(locale === "fr" ? "fr-CA" : "en-CA", { timeStyle: "short", timeZone: "America/Toronto" });
  const today = toronto(new Date().toISOString());
  const when = (at: string) => `${humanDate(toronto(at), locale, { today })}, ${clock.format(new Date(at))}`;
  const names = t.account.events as Record<string, string>;
  const money = new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 });

  return (
    <>
      <h1>{t.account.title}</h1>
      <p className="muted">{t.account.signedInAs} {user.email}</p>
      <h2>{t.account.scenarios}</h2>
      {rows.length === 0 ? (
        <p>{t.account.empty}</p>
      ) : (
        <ul className="list">
          {rows.map((r) => (
            <li key={r.id}>
              <span>
                <strong>{withHumanDates(r.name, locale)}</strong>{" "}
                <span className="muted">{r.province} {r.tax_year}, {money.format(r.result?.totalTax ?? 0)}, {humanDate(toronto(r.created_at), locale, { today, inSentence: true })}</span>
              </span>
              <form action={deleteScenario}>
                <input type="hidden" name="id" value={r.id} />
                <button className="btn secondary" type="submit">{t.account.delete}</button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <h2>{t.account.activity}</h2>
      <p className="muted">{t.account.activityHint}</p>
      {(events ?? []).length === 0 ? (
        <p>{t.account.activityNone}</p>
      ) : (
        <ul className="list">
          {(events ?? []).map((e) => (
            <li key={e.id}>
              <span>{names[e.event] ?? e.event}</span> <span className="muted">{when(e.created_at)}</span>
            </li>
          ))}
        </ul>
      )}
      <DeleteAccount t={t} />
    </>
  );
}
