"use client";

import { Card } from "@/components/Card";
import { humanDate } from "@/lib/ui/dates";
import { formatMoney } from "@/lib/ui/money";
import { useMasked } from "@/lib/ui/HideAmounts";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { todayIso } from "@/lib/budget/engine";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import {
  BANK_PLANS,
  CIBC_TIER1_FEE_2027,
  CIBC_TIER1_WAIVE,
  CIBC_BENEFITS_URL,
  CIBC_CARD_CHOICE,
  accountsByBank,
  tierStatus,
  waiveOn,
  type BankPlan,
} from "@/lib/accounts/banks";
import { activeOffers, offersElsewhere, offersFor, type BankOffer } from "@/lib/accounts/offers";
import { NewClientOffers } from "@/components/NewClientOffers";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

export type CardFact = { id: string; issuer: string; name: string; annualFee: number };

/**
 * Every account grouped by bank, with yearly costs, CIBC's tier and the chequing plans held (idea 55),
 * and each bank's new-client offers, plus those at banks the person doesn't use yet (idea 56).
 */
export function AccountsByBank({ t, locale, cards, offers = [] }: { t: Dictionary; locale: Locale; cards: CardFact[]; offers?: readonly BankOffer[] }) {
  const w = t.worth;
  const { profile, update } = useProfile();
  const { assets, currentCard, bankPlans } = profile;
  const money = useMasked((n: number) => formatMoney(n, locale));
  const date = (iso: string) => humanDate(iso, locale, { relative: false, withYear: true });
  const today = todayIso();
  const card = cards.find((c) => c.id === currentCard) ?? null;
  const groups = accountsByBank(assets, card);
  const named = groups.filter((g) => g.bank !== "");
  // Offers come filtered from the server; filter again on this device's date so a page left open past an end date hides it.
  const open = activeOffers(offers, today);
  const elsewhere = (
    <NewClientOffers t={t} locale={locale} offers={offersElsewhere(open, named.map((g) => g.bank))} heading={w.offers.elsewhere} showBank />
  );

  const planLine = (p: BankPlan) => {
    const waive = waiveOn(p, today);
    let fee = fill(w.planFee, { fee: money(p.monthlyFee) });
    if (waive) fee += fill(w.planWaive, { amount: money(waive) });
    if (p.waiveRelationship) fee += fill(w.planWaiveRel, { amount: money(p.waiveRelationship) });
    const parts = [`${fee}.`];
    if (p.waiveChange && today < p.waiveChange.from) parts.push(fill(w.planWaiveChange, { amount: money(p.waiveChange.amount), from: date(p.waiveChange.from) }));
    for (const r of p.rebates) {
      parts.push(r.once ? fill(w.planRebateOnce, { amount: money(r.upTo ?? 0) }) : r.upTo === null ? w.planRebateFull : fill(w.planRebateUpTo, { amount: money(r.upTo) }));
      if (r.condition) parts.push(w.planSpend[r.condition]);
    }
    if (p.freeTrades) parts.push(fill(w.planTrades, { count: String(p.freeTrades) }));
    if (p.note) parts.push(w.planNotes[p.note]);
    return parts.join(" ");
  };
  const togglePlan = (id: string, on: boolean) =>
    update({ bankPlans: on ? [...bankPlans.filter((x) => x !== id), id] : bankPlans.filter((x) => x !== id) });

  if (named.length === 0 && bankPlans.length === 0) {
    return (
      <Card>
        <h3>{w.byBankHeading}</h3>
        <p className="muted">{w.byBankIntro}</p>
        {elsewhere}
      </Card>
    );
  }

  return (
    <Card>
      <h3>{w.byBankHeading}</h3>
      <p className="muted">{w.byBankIntro}</p>
      {groups.map((g) => {
        const tier = g.bank === "" ? null : tierStatus(g.bank, assets);
        const plans = BANK_PLANS.filter((p) => p.bank === g.bank);
        return (
          <section key={g.bank || "none"}>
            <h4>{g.bank === "" ? w.noBankGroup : w.bankNames[g.bank]}</h4>
            <ul className="list">
              <li>
                <span>{w.bankHeld}</span>
                <strong>{money(g.total)}</strong>
              </li>
              {g.yearlyFees > 0 && (
                <li>
                  <span>{w.bankFees}</span>
                  <strong>{money(g.yearlyFees)}</strong>
                </li>
              )}
              {g.card && card && g.card.annualFee > 0 && (
                <li>
                  <span>{w.bankCardFee}: {card.name}</span>
                  <strong>{money(g.card.annualFee)}</strong>
                </li>
              )}
            </ul>
            {tier && (
              <>
                <p>{fill(w.tierLine, { amount: money(tier.eligible), level: String(tier.tier.level) })}</p>
                <p>
                  {tier.tier.monthlyFee !== null
                    ? fill(w.tierFee, {
                        fee: money(tier.tier.monthlyFee),
                        fee2027: money(CIBC_TIER1_FEE_2027.monthlyFee),
                        from: date(CIBC_TIER1_FEE_2027.from),
                        waive: money(CIBC_TIER1_WAIVE),
                      })
                    : fill(w.tierNoFee, { level: String(tier.tier.level) })}
                  {tier.tier.cardRebate?.choiceFrom && (
                    <>
                      {" "}
                      {fill(today < tier.tier.cardRebate.choiceFrom ? w.tierRebateBefore : w.tierRebateChoice, {
                        amount: money(tier.tier.cardRebate.upTo),
                        from: date(tier.tier.cardRebate.choiceFrom),
                      })}{" "}
                      <a href={CIBC_BENEFITS_URL} rel="noopener noreferrer" target="_blank">{w.bankSource}</a>
                    </>
                  )}
                </p>
                {tier.tier.cardRebate?.choiceFrom && (
                  <label className="checkbox">
                    <input type="checkbox" checked={bankPlans.includes(CIBC_CARD_CHOICE)} onChange={(e) => togglePlan(CIBC_CARD_CHOICE, e.target.checked)} />{" "}
                    {w.cibcChoice}
                  </label>
                )}
                <p className="muted">
                  {tier.next ? fill(w.tierNext, { next: String(tier.next.level), min: money(tier.next.min), gap: money(tier.gap) }) : w.tierTop}{" "}
                  <a href={tier.tier.sourceUrl} rel="noopener noreferrer" target="_blank">{w.bankSource}</a>, {fill(w.bankRead, { date: date(tier.tier.checkedOn) })}.
                </p>
              </>
            )}
            {plans.length > 0 && (
              <fieldset>
                <legend>{w.plansHeading}</legend>
                <p className="muted">{w.plansIntro}</p>
                {plans.map((p) => (
                  <label key={p.id} className="checkbox">
                    <input type="checkbox" checked={bankPlans.includes(p.id)} onChange={(e) => togglePlan(p.id, e.target.checked)} />
                    <span>
                      <strong>{p.name}</strong>. {planLine(p)}{" "}
                      <a href={p.sourceUrl} rel="noopener noreferrer" target="_blank">{w.bankSource}</a>, {fill(w.bankRead, { date: date(p.checkedOn) })}.
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
            {g.bank !== "" && <NewClientOffers t={t} locale={locale} offers={offersFor(open, g.bank)} heading={w.offers.heading} />}
          </section>
        );
      })}
      {elsewhere}
    </Card>
  );
}
