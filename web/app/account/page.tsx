import { redirect } from "next/navigation";
import { getDictionary } from "@/lib/i18n/server";
import { getUser } from "@/lib/supabase/server";
import { deleteScenario } from "./actions";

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
                <strong>{r.name}</strong>{" "}
                <span className="muted">{r.province} {r.tax_year} · {money.format(r.result?.totalTax ?? 0)}</span>
              </span>
              <form action={deleteScenario}>
                <input type="hidden" name="id" value={r.id} />
                <button className="btn secondary" type="submit">{t.account.delete}</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
