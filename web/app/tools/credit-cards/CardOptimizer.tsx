"use client";

import { Card } from "@/components/Card";
import { humanDate } from "@/lib/ui/dates";
import { WasThisUseful } from "@/components/WasThisUseful";
import { useMasked } from "@/lib/ui/HideAmounts";
import { useMemo, useState } from "react";
import Link from "next/link";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import {
  SPEND_CATEGORIES,
  projectValue,
  rankCards,
  daysSince,
  type RankMethod,
  type SpendCategory,
  type TravelHabit,
  type PointValue,
} from "@/lib/cards/engine";
import type { LoadedCard } from "@/lib/cards/load";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { cardPart } from "@/lib/check/engine";
import { todayIso } from "@/lib/budget/engine";
import { BANK_IDS, BANK_TIERS, cardPerks, heldPerk, tierStatus, type CardPerk } from "@/lib/accounts/banks";

const fill = (text: string, vars: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? vars[k] : m));

export function CardOptimizer({ t, locale, cards }: { t: Dictionary; locale: Locale; cards: LoadedCard[] }) {
  const { profile, update } = useProfile();
  const { spend, income, travel, province, currentCard, assets, bankPlans } = profile;
  const today = todayIso();
  // CIBC's tier from what the person holds there (lib/accounts/banks.ts); other banks have no tiers.
  const tiers = useMemo(() => BANK_IDS.map((b) => tierStatus(b, assets)).filter((x) => x !== null), [assets]);
  const [method, setMethod] = useState<RankMethod>("net");
  const [months, setMonths] = useState<12 | 24>(12);
  const [pointValue, setPointValue] = useState<PointValue>("low");

  const ranked = useMemo(
    () => rankCards(cards, spend, { method, income, travel, pointValue }),
    [cards, spend, method, income, travel, pointValue],
  );
  const hasSpend = SPEND_CATEGORIES.some((c) => (spend[c] ?? 0) > 0);

  const money = useMasked((n: number) =>
    new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const num = (n: number) => new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", { maximumFractionDigits: 0 }).format(n);

  const setCat = (c: SpendCategory, raw: string) => {
    const v = raw === "" ? 0 : Number(raw);
    update({ spend: { ...spend, [c]: Number.isFinite(v) && v > 0 ? v : 0 } });
  };

  // The same card gap the money check shows: your card against the best
  // eligible card, after fees, and as pre-tax salary.
  const gap = useMemo(
    () => cardPart({ province, income, rrsp: 0, spend, currentCard, travel }, cards),
    [province, income, spend, currentCard, travel, cards],
  );
  const pct = (n: number) => new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", { style: "percent", maximumFractionDigits: 1 }).format(n);

  // "(today)" or "(12 days ago)" after each card's check date.
  const ago = (checkedOn: string) => {
    const d = daysSince(checkedOn);
    if (d === null) return "";
    return " " + (d === 0 ? t.cards.checkedToday : fill(d === 1 ? t.cards.checkedDayAgo : t.cards.checkedDaysAgo, { n: String(d) }));
  };

  const top = ranked[0];
  const projection = top && hasSpend ? projectValue(top.value, months) : null;

  return (
    <div>
      <p className="muted"><RichText text={t.profile.sharedNote} /> <Link href="/profile">{t.profile.linkShort}</Link></p>
      <fieldset>
        <legend>{t.cards.spendHeading}</legend>
        <div className="form-grid">
          {SPEND_CATEGORIES.map((c) => (
            <label key={c}>
              {t.cards.categories[c]}
              <input type="number" inputMode="decimal" min={0} step={10} value={spend[c] || ""} onChange={(e) => setCat(c, e.target.value)} />
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>{t.cards.aboutYou}</legend>
        <label>
          {t.cards.income}
          <input type="number" inputMode="decimal" min={0} step={1000} value={income || ""} onChange={(e) => update({ income: Number(e.target.value) || 0 })} />
        </label>
        <label>
          {t.cards.travel}
          <select value={travel} onChange={(e) => update({ travel: e.target.value as TravelHabit })}>
            <option value="no">{t.cards.travelNo}</option>
            <option value="sometimes">{t.cards.travelSometimes}</option>
            <option value="often">{t.cards.travelOften}</option>
          </select>
        </label>
        <label>
          {t.cards.pointUse}
          <select value={pointValue} onChange={(e) => setPointValue(e.target.value as PointValue)} aria-describedby="point-use-note">
            <option value="low">{t.cards.pointUseLow}</option>
            <option value="high">{t.cards.pointUseHigh}</option>
          </select>
        </label>
        <p id="point-use-note" className="muted">{t.cards.pointUseNote}</p>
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
        <label>
          {t.cards.rankBy}
          <select value={method} onChange={(e) => setMethod(e.target.value as RankMethod)}>
            <option value="net">{t.cards.rankNet}</option>
            <option value="firstYear">{t.cards.rankFirstYear}</option>
            <option value="perks">{t.cards.rankPerks}</option>
            <option value="points">{t.cards.rankPoints}</option>
          </select>
        </label>
      </fieldset>

      {!hasSpend ? (
        <p className="muted">{t.cards.enterSpend}</p>
      ) : (
        <section>
          <Card>
            <h2>{t.cards.gapHeading}</h2>
            {!gap.counted || !gap.best ? (
              <p className="muted"><RichText text={t.check.cardsSkipped} /></p>
            ) : gap.amount === 0 ? (
              <p><RichText text={t.check.cardsSame} /></p>
            ) : (
              <>
                <p aria-live="polite" aria-atomic="true"><strong>{fill(t.check.cardsLine, { best: `${gap.best.issuer} ${gap.best.name}`, amount: money(gap.amount) })}</strong></p>
                <p>{gap.current.name ? fill(t.check.cardsMine, { amount: money(gap.current.netAnnual) }) : t.check.cardsNoRewards}</p>
                {income > 0 && (
                  <p>{fill(t.check.cardsPreTax, { amount: money(gap.amount), preTax: money(gap.preTax), rate: pct(gap.marginalRate) })}</p>
                )}
              </>
            )}
            <p className="muted"><RichText text={t.check.noAffiliate} /></p>
          </Card>
          <h2>{t.cards.results}</h2>
          <ol className="results">
            {ranked.map(({ card, value, eligible }) => (
              <li key={card.id}>
                {/* Card-shaped slot for the issuer's own card picture, which needs the issuer's permission
                    before it can be shown (design direction, Dec 19). The source is named under it. */}
                <figure className="card-slot">
                  <div className="card-slot-shape" aria-hidden="true">
                    <span>{card.issuer}</span>
                  </div>
                  <figcaption className="muted">{t.cards.pictureSource.replace("{issuer}", card.issuer)}</figcaption>
                </figure>
                <h3>
                  {card.issuer} {card.name}
                  {card.id === currentCard && <span className="muted"> ({t.cards.yourCard})</span>}
                </h3>
                {!eligible && <p className="notice">{t.cards.incomeTooLow}</p>}
                <dl>
                  <dt>{t.cards.netAnnual}</dt>
                  <dd>{money(value.netAnnual)}</dd>
                  <dt>{t.cards.firstYear}</dt>
                  <dd>{money(value.firstYear)}</dd>
                  <dt>{t.cards.annualFee}</dt>
                  <dd>{money(value.fee)}</dd>
                  {value.feeRebate > 0 && (
                    <>
                      <dt>{t.cards.feeRebate}</dt>
                      <dd>{money(value.feeRebate)}</dd>
                    </>
                  )}
                  {card.kind === "points" && (
                    <>
                      <dt>{t.cards.pointsPerYear}</dt>
                      <dd>{num(value.annualPoints)}</dd>
                    </>
                  )}
                  {value.fxCost > 0 && (
                    <>
                      <dt>{t.cards.fxCost}</dt>
                      <dd>{money(-value.fxCost)}</dd>
                    </>
                  )}
                </dl>
                <BankPerks t={t} perks={cardPerks(card.id, value.fee, today)} held={bankPlans} tiers={tiers} fee={value.fee} money={money} locale={locale} />
                {card.perks.length > 0 && (
                  <ul>
                    {card.perks.map((p) => (
                      <li key={p.label}>{p.label}</li>
                    ))}
                  </ul>
                )}
                {card.nextFee && (
                  <p className="muted">
                    {fill(t.cards.nextFee, { issuer: card.issuer, amount: money(card.nextFee.amount), date: humanDate(card.nextFee.from, locale, { relative: false, withYear: true }) })}
                  </p>
                )}
                {card.stale && <p className="notice">{t.cards.staleNote}</p>}
                <p className="muted">
                  {t.cards.checkedOn} {humanDate(card.checkedOn, locale, { relative: false })}
                  <span suppressHydrationWarning>{ago(card.checkedOn)}</span>.{" "}
                  <a href={card.sourceUrl} rel="noopener noreferrer" target="_blank">
                    {t.cards.source}
                  </a>
                </p>
              </li>
            ))}
          </ol>

          {top && projection && (
            <>
              <h2>{t.cards.projection}</h2>
              <label>
                {t.cards.period}
                <select value={months} onChange={(e) => setMonths(Number(e.target.value) === 24 ? 24 : 12)}>
                  <option value={12}>{t.cards.months12}</option>
                  <option value={24}>{t.cards.months24}</option>
                </select>
              </label>
              <p>
                {top.card.issuer} {top.card.name}: {money(projection.total)}
              </p>
            </>
          )}
        </section>
      )}
      <WasThisUseful t={t} tool="cards" shown={hasSpend} />
    </div>
  );
}

/** The bank plans and tiers that take money off a card's annual fee, as facts (idea 55). */
function BankPerks({ t, perks, held, tiers, fee, money, locale }: {
  t: Dictionary;
  perks: CardPerk[];
  held: string[];
  tiers: NonNullable<ReturnType<typeof tierStatus>>[];
  fee: number;
  money: (n: number) => string;
  locale: Locale;
}) {
  if (perks.length === 0) return null;
  const w = t.worth;
  const today = todayIso();
  const mine = heldPerk(perks, held, tiers, today);
  const date = (iso: string) => humanDate(iso, locale, { relative: false, withYear: true });
  const planFee = (p: CardPerk) => {
    let out = fill(w.planFee, { fee: money(p.monthlyFee ?? 0) });
    if (p.waiveBalance) out += fill(w.planWaive, { amount: money(p.waiveBalance) });
    if (p.waiveRelationship) out += fill(w.planWaiveRel, { amount: money(p.waiveRelationship) });
    return out;
  };
  return (
    <div>
      {mine && (
        <dl>
          <dt>{t.cards.feeAfter}</dt>
          <dd>{money(Math.max(0, fee - mine.amount))}</dd>
        </dl>
      )}
      <p className="muted">{t.cards.perksHeading}</p>
      <ul>
        {perks.map((p) => (
          <li key={p.source}>
            {p.planName
              ? fill(t.cards.perkPlan, { plan: p.planName, amount: money(p.amount), fee: planFee(p) })
              : fill(p.choiceFrom && today >= p.choiceFrom ? t.cards.perkTierChoice : t.cards.perkTierBefore, {
                  level: String(p.tierLevel),
                  min: money(tierMin(p)),
                  amount: money(p.amount),
                  from: p.choiceFrom ? date(p.choiceFrom) : "",
                })}
            {p.once && <> {t.cards.perkOnce}</>}
            {p.condition && <> {w.planSpend[p.condition]}</>}
            {mine?.source === p.source && <> {t.cards.perkYours}</>}{" "}
            <a href={p.sourceUrl} rel="noopener noreferrer" target="_blank">{w.bankSource}</a>, {fill(w.bankRead, { date: date(p.checkedOn) })}.
          </li>
        ))}
      </ul>
    </div>
  );
}

const tierMin = (p: CardPerk) => BANK_TIERS.find((x) => x.bank === p.bank && x.level === p.tierLevel)?.min ?? 0;
