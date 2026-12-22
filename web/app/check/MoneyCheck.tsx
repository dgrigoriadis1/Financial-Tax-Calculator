"use client";

import { humanDate } from "@/lib/ui/dates";
import { Card } from "@/components/Card";
import { WasThisUseful } from "@/components/WasThisUseful";
import { useMasked } from "@/lib/ui/HideAmounts";
import { useMemo } from "react";
import Link from "next/link";
import { RichText } from "@/components/RichText";
import { Figure } from "@/components/Figure";
import { DERIVED } from "@/lib/profile/source";
import { formatMoney, typedAmount } from "@/lib/ui/money";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import type { SpendCategory } from "@/lib/cards/engine";
import type { LoadedCard } from "@/lib/cards/load";
import { runMoneyCheck } from "@/lib/check/engine";
import { checkBenefits } from "@/lib/benefits/engine";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { compareForProfile, optionLabel } from "@/lib/next1000/engine";
import { idleCashCost } from "@/lib/cash/engine";
import { RATES_CHECKED_ON, ratesByRegular } from "@/lib/cash/rates";
import { feeCheck } from "@/lib/networth/engine";
import { PROVINCES, PROVINCE_CODES, isProvinceCode } from "@/lib/tax/provinces";
import { TableScroll } from "@/components/TableScroll";

/** The few spending categories the quick check asks about; the card optimizer has them all. */
const CHECK_CATEGORIES: SpendCategory[] = ["grocery", "dining", "gas", "transit", "online", "other"];

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

export function MoneyCheck({ t, locale, cards }: { t: Dictionary; locale: Locale; cards: LoadedCard[] }) {
  const { profile, update } = useProfile();
  const { province, income, rrsp, spend, currentCard, travel, household } = profile;

  const result = useMemo(
    () => runMoneyCheck({ province, income, rrsp, spend, currentCard, travel }, cards),
    [province, income, rrsp, spend, currentCard, travel, cards],
  );
  // Benefits are "may qualify", so they get their own card and stay out of the total.
  const benefitsMayGet = useMemo(
    () => checkBenefits({ province, income, workIncome: income, household }).filter((b) => b.status === "likely" || b.status === "reduced").length,
    [province, income, household],
  );
  const next = useMemo(() => compareForProfile(profile), [profile]);
  const cash = useMemo(() => idleCashCost(profile.idleCash, province, income), [profile.idleCash, province, income]);
  const fees = useMemo(() => feeCheck(profile.assets), [profile.assets]);
  const setCash = (patch: Partial<typeof profile.idleCash>) => update({ idleCash: { ...profile.idleCash, ...patch } });
  const [cardsPart, rrspPart] = result.parts;
  const ready = income > 0 && (rrsp > 0 || CHECK_CATEGORIES.some((c) => (spend[c] ?? 0) > 0));

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((n: number) => formatMoney(n, locale));
  const pctRate = (v: number) => new Intl.NumberFormat(fmt, { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v / 100);
  const dateLong = (d: string) => humanDate(d, locale, { relative: false, withYear: true });
  const pct = (n: number) => new Intl.NumberFormat(fmt, { style: "percent", maximumFractionDigits: 1 }).format(n);
  // Typed numbers are capped, so 50 pasted digits never reach a figure (docs/RESILIENCE.md case 13).
  const num = typedAmount;

  return (
    <div>
      <p className="muted"><RichText text={t.profile.sharedNote} /> <Link href="/profile">{t.profile.linkShort}</Link></p>
      <fieldset>
        <legend>{t.check.aboutYou}</legend>
        <div className="form-grid">
          <label>
            {t.check.province}
            <select value={province} onChange={(e) => isProvinceCode(e.target.value) && update({ province: e.target.value })}>
              {PROVINCE_CODES.map((code) => (
                <option key={code} value={code}>{PROVINCES[code].name}</option>
              ))}
            </select>
          </label>
          <label>
            {t.check.income}
            <input type="number" inputMode="decimal" min={0} step={1000} value={income || ""} onChange={(e) => update({ income: num(e.target.value) })} />
          </label>
          <label>
            {t.check.rrsp}
            <input type="number" inputMode="decimal" min={0} step={500} aria-describedby="rrsp-hint" value={rrsp || ""} onChange={(e) => update({ rrsp: num(e.target.value) })} />
            <span id="rrsp-hint" className="muted">{t.check.rrspHint}</span>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>{t.check.spendHeading}</legend>
        <div className="form-grid">
          {CHECK_CATEGORIES.map((c) => (
            <label key={c}>
              {t.cards.categories[c]}
              <input type="number" inputMode="decimal" min={0} step={10} value={spend[c] || ""} onChange={(e) => update({ spend: { ...spend, [c]: num(e.target.value) } })} />
            </label>
          ))}
          <label>
            {t.check.currentCard}
            <select value={currentCard} onChange={(e) => update({ currentCard: e.target.value })}>
              <option value="none">{t.check.cardNone}</option>
              {cards.map((card) => (
                <option key={card.id} value={card.id}>{card.issuer} {card.name}</option>
              ))}
              <option value="other">{t.check.cardOther}</option>
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>{t.cash.heading}</legend>
        <p className="muted"><RichText text={t.cash.hint} /></p>
        <div className="form-grid">
          <label>
            {t.cash.balance}
            <input type="number" inputMode="decimal" min={0} step={500} value={profile.idleCash.balance || ""} onChange={(e) => setCash({ balance: num(e.target.value) })} />
          </label>
          <label>
            {t.cash.chequingRate}
            <input type="number" inputMode="decimal" min={0} max={30} step={0.05} value={profile.idleCash.chequingRate || ""} onChange={(e) => setCash({ chequingRate: num(e.target.value) })} />
          </label>
          <label>
            {t.cash.savingsRate}
            <input type="number" inputMode="decimal" min={0} max={30} step={0.05} value={profile.idleCash.savingsRate || ""} onChange={(e) => setCash({ savingsRate: num(e.target.value) })} />
          </label>
        </div>
        <details>
          <summary>{fill(t.cash.postedTitle, { date: dateLong(RATES_CHECKED_ON) })}</summary>
          <TableScroll label={t.cash.postedTitle.replace(" {date}", "")}>
          <table>
            <caption className="visually-hidden">{t.cash.postedTitle.replace(" {date}", "")}</caption>
            <thead>
              <tr><th scope="col">{t.cash.colAccount}</th><th scope="col">{t.cash.colRegular}</th></tr>
            </thead>
            <tbody>
              {ratesByRegular().map((r) => (
                <tr key={r.bank}>
                  <th scope="row"><a href={r.source} target="_blank" rel="noopener noreferrer">{r.bank} {r.account}</a></th>
                  <td>
                    {r.regular[0] === r.regular[1] ? pctRate(r.regular[0]) : fill(t.cash.range, { low: pctRate(r.regular[0]), high: pctRate(r.regular[1]) })}
                    {r.promo && <> <span className="muted">{t.cash.promo}</span></>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </TableScroll>
          <p className="muted"><RichText text={t.cash.postedNote} /></p>
        </details>
      </fieldset>

      <section>
        {!ready ? (
          <p className="muted">{t.check.enterSomething}</p>
        ) : (
          <>
            {result.total > 0 ? (
              <Figure as="h2" locale={locale} labels={t.figure} source={DERIVED} amount={result.total} line={t.check.found} live />
            ) : (
              <h2><RichText text={t.check.nothingFound} /></h2>
            )}

            <div className="cards">
              <Card>
                <h3>{t.check.cardsTitle}</h3>
                {!cardsPart.counted || !cardsPart.best ? (
                  <p className="muted"><RichText text={t.check.cardsSkipped} /></p>
                ) : cardsPart.amount === 0 ? (
                  <p><RichText text={t.check.cardsSame} /></p>
                ) : (
                  <p><strong>{fill(t.check.cardsLine, { best: `${cardsPart.best.issuer} ${cardsPart.best.name}`, amount: money(cardsPart.amount) })}</strong></p>
                )}
                {cardsPart.counted && cardsPart.best && (
                  <details>
                    <summary><span className="learn-more">{t.check.showMath}</span></summary>
                    <p>{cardsPart.current.name ? fill(t.check.cardsMine, { amount: money(cardsPart.current.netAnnual) }) : t.check.cardsNoRewards}</p>
                    <p>
                      {fill(t.check.cardsBest, {
                        best: `${cardsPart.best.issuer} ${cardsPart.best.name}`,
                        amount: money(cardsPart.best.netAnnual),
                        date: humanDate(cardsPart.best.checkedOn, locale, { relative: false, withYear: true }),
                      })}{" "}
                      <a href={cardsPart.best.sourceUrl} rel="noopener noreferrer" target="_blank">{t.check.source}</a>
                    </p>
                    {cardsPart.amount > 0 && (
                      <p>{fill(t.check.cardsPreTax, { amount: money(cardsPart.amount), preTax: money(cardsPart.preTax), rate: pct(cardsPart.marginalRate) })}</p>
                    )}
                    <p className="muted"><RichText text={t.check.noAffiliate} /></p>
                  </details>
                )}
              </Card>

              <Card>
                <h3>{t.check.rrspTitle}</h3>
                {!rrspPart.counted ? (
                  <p className="muted">{t.check.rrspSkipped}</p>
                ) : (
                  <>
                    <p><strong>{fill(t.check.rrspLine, { contribution: money(rrspPart.contribution), amount: money(rrspPart.amount) })}</strong></p>
                    <details>
                      <summary><span className="learn-more">{t.check.showMath}</span></summary>
                      <p>{fill(t.check.rrspMath, { without: money(rrspPart.taxWithout), with: money(rrspPart.taxWith) })}</p>
                      <p className="muted">{t.check.rrspSource}</p>
                    </details>
                  </>
                )}
              </Card>
              <Card>
                <h3>{t.worth.feesTitle}</h3>
                {fees ? (
                  <>
                    <p><strong>{fill(t.worth.feesLine, { amount: money(fees.yearly) })}</strong></p>
                    <p className="muted">{fill(t.worth.feesOver, { amount: money(fees.over25) })}</p>
                  </>
                ) : (
                  <p className="muted">{t.worth.feesNone}</p>
                )}
                <Link href="/net-worth">{t.worth.feesOpen}</Link>
              </Card>
              <Card>
                <h3 id="idle-cash">{t.cash.title}</h3>
                {cash ? (
                  <>
                    <p><strong>{fill(t.cash.line, { amount: money(cash.yearly) })}</strong></p>
                    <p className="muted"><RichText text={fill(t.cash.afterTax, { amount: money(cash.afterTax) })} /></p>
                    <p className="muted">{t.cash.note}</p>
                  </>
                ) : (
                  <p className="muted">{t.cash.none}</p>
                )}
                <Link href="/tools/brokerage-cost">{t.brokerage.openFrom}</Link>
              </Card>
              <Card>
                <h3>{t.next.dashTitle}</h3>
                {next.top ? (
                  <>
                    <p><strong>{fill(t.next.dashLine, { option: optionLabel(next.top, profile.debts, t.next, (n) => pct(n / 100)), amount: money(next.top.total) })}</strong></p>
                    {next.top.withReturn + next.top.benefitsLater > 0 && (
                      <p className="muted">{fill(t.next.dashBenefits, { amount: money(next.top.withReturn + next.top.benefitsLater) })}</p>
                    )}
                  </>
                ) : (
                  <p className="muted">{t.next.dashNone}</p>
                )}
                <Link href="/tools/next-1000">{t.next.dashOpen}</Link>
              </Card>
              <Card>
                <h3>{t.check.benefitsTitle}</h3>
                <p>{benefitsMayGet > 0 ? fill(t.check.benefitsLine, { count: String(benefitsMayGet) }) : t.check.benefitsNone}</p>
                <p className="muted">{t.check.benefitsNote}</p>
                <Link href="/tools/benefits">{t.check.benefitsLink}</Link>
              </Card>
            </div>
          </>
        )}
      </section>
      <WasThisUseful t={t} tool="money_check" shown={ready} />
    </div>
  );
}
