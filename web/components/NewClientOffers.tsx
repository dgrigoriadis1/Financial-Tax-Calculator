import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import type { BankOffer } from "@/lib/accounts/offers";
import { formatMoney } from "@/lib/ui/money";
import { humanDate } from "@/lib/ui/dates";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/**
 * A short list of new-client offers (idea 56): what each gives, its cap, its
 * length, the last day to join and a link to the institution's own terms.
 * Facts only. Renders nothing when there are no offers. Works on the server
 * and inside client components (no hooks).
 */
export function NewClientOffers({
  t,
  locale,
  offers,
  heading,
  showBank = false,
  level = 4,
}: {
  t: Dictionary;
  locale: Locale;
  offers: readonly BankOffer[];
  heading: string;
  /** Name the institution on each line, for lists that mix banks. */
  showBank?: boolean;
  level?: 3 | 4;
}) {
  if (offers.length === 0) return null;
  const o = t.worth.offers;
  const money = (n: number) => formatMoney(n, locale);
  const date = (iso: string) => humanDate(iso, locale, { relative: false, withYear: true });
  const H = level === 3 ? "h3" : "h4";
  return (
    <section className="new-client-offers">
      <H>{heading}</H>
      <p className="muted">{o.intro}</p>
      <ul className="offer-list">
        {offers.map((x) => {
          const parts = [x.gets];
          if (x.cap !== null && x.capBasis) parts.push(fill(o.cap[x.capBasis], { amount: money(x.cap) }));
          if (x.lengthDays) parts.push(fill(o.length, { days: String(x.lengthDays) }));
          parts.push(x.endsOn ? fill(o.ends, { date: date(x.endsOn) }) : o.noEnd);
          return (
            <li key={x.id}>
              <p>
                <strong>{showBank ? `${t.worth.bankNames[x.institution]}: ${x.title}` : x.title}</strong>
              </p>
              <p>{parts.join(" ")}</p>
              <p className="muted">
                {x.eligibility}{" "}
                <a href={x.termsUrl} rel="noopener noreferrer" target="_blank">{o.terms}</a>, {fill(o.read, { date: date(x.checkedOn) })}.
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
