"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Card } from "@/components/Card";
import { GoalCostsEditor } from "@/components/GoalCostsEditor";
import { RichText } from "@/components/RichText";
import { monthlyShare, todayIso } from "@/lib/budget/engine";
import { newId } from "@/lib/budget/schema";
import { goalPlan } from "@/lib/goals/engine";
import { MAX_GOALS, type Goal } from "@/lib/goals/schema";
import { HOME_INSURANCE, monthlyAverage } from "@/lib/housing/insurance";
import { CLOSING_CHECKED_ON, CLOSING_SOURCES, QUEBEC_ACCESS_MAX, hasFirstTimeRelief } from "@/lib/housing/closing";
import { MAX_YEARS, MIN_YEARS, MORTGAGE_SOURCES, POSTED_FIVE_YEAR, PREMIUM_TAX_SOURCES, TERM_YEARS } from "@/lib/housing/mortgage";
import { compareBudget, findMove, insuranceTenure, ownCosts, placeClosing, placeInsurance, placeMortgage, placeRate, planMove, rentFor, type NewPlace as Place } from "@/lib/housing/newPlace";
import { RENT_CITIES, RENT_SIZES, RENT_SURVEY } from "@/lib/housing/rents";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { PROVINCES } from "@/lib/tax/provinces";
import { humanDate } from "@/lib/ui/dates";
import { useMasked } from "@/lib/ui/HideAmounts";
import { formatMoney, formatMonth, numberLocale } from "@/lib/ui/money";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

const num = (raw: string) => {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
};

const YEARS = Array.from({ length: (MAX_YEARS - MIN_YEARS) / 5 + 1 }, (_, i) => MIN_YEARS + i * 5);

/**
 * Try a new place (idea 50, design step 18): what a place would cost to rent, from CMHC's average
 * rents by city and part of the city, or to buy, with the mortgage worked out the Canadian way;
 * how it sits in the living budget next to what the person pays now; and, when they decide to
 * move, a moving-out goal with a box for each cost. Facts, no advice: the choice is theirs.
 */
export function NewPlace({ t, locale }: { t: Dictionary; locale: Locale }) {
  const p = t.place;
  const { profile, ready, update } = useProfile();
  const today = useMemo(() => todayIso(), []);
  const money = useMasked((n: number) => formatMoney(n, locale));
  const pct = (n: number) => new Intl.NumberFormat(numberLocale(locale), { style: "percent", maximumFractionDigits: 1 }).format(n / 100);
  const rateText = (n: number) => new Intl.NumberFormat(numberLocale(locale), { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n / 100);
  const checked = humanDate(RENT_SURVEY.checkedOn, locale, { relative: false, withYear: true });

  const place = profile.newPlace;
  const lookup = useMemo(() => rentFor(place, profile.province), [place, profile.province]);
  const loan = useMemo(() => placeMortgage(place), [place]);
  const closing = useMemo(() => placeClosing(place, profile.province), [place, profile.province]);
  const compare = useMemo(() => compareBudget(profile, today), [profile, today]);
  if (!ready) return null;

  const set = (patch: Partial<Place>) => update({ newPlace: { ...place, ...patch } });
  const city = lookup.city;
  const sizeName = p.sizes[place.size];
  const where = lookup.zone ? fill(p.inZone, { zone: lookup.zone, city: city.name }) : city.name;
  const move = findMove(profile.goals);
  const setGoal = (id: string, patch: Partial<Goal>) => update({ goals: profile.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) });
  const startMove = () => {
    const goals = planMove(profile.goals, {
      today,
      name: t.goals.kinds.move,
      labels: p.moveCosts,
      firstRent: place.mode === "rent" ? (place.rent > 0 ? place.rent : (lookup.average ?? 0)) : 0,
      newId,
      ...(place.mode === "buy"
        ? { buy: { downPayment: place.down, transferTax: closing.transferDue ?? 0, insuranceTax: closing.premiumTax, legal: place.legalFee, inspection: place.inspection } }
        : {}),
    });
    if (goals) update({ goals });
  };
  const movePlan = move ? goalPlan(move, today) : null;
  // Home or tenant insurance: Statistics Canada's average to start, the person's own figure once they type one.
  const tenure = insuranceTenure(place);
  const insurance = placeInsurance(place);
  const rentBase = place.rent > 0 ? place.rent : (lookup.average ?? 0);
  const ownExtra = ownCosts(place) + insurance;
  const insuranceInput = (label: string) => (
    <label>
      {label}
      <input
        id="place-insurance"
        type="number"
        inputMode="decimal"
        min={0}
        step={5}
        value={place.insurance === null ? monthlyAverage(tenure) : place.insurance || ""}
        placeholder="0"
        onChange={(e) => set({ insurance: num(e.target.value) })}
      />
    </label>
  );
  const insuranceSource = (
    <>
      {place.insurance !== null && (
        <p>
          <button type="button" className="link-button in-page underline" onClick={() => set({ insurance: null })} data-testid="place-insurance-reset">
            {p.insuranceReset}
          </button>
        </p>
      )}
      <p className="figure-source" data-testid="place-insurance-source">
        {fill(p.insuranceSource, {
          amount: money(monthlyAverage(tenure)),
          yearly: money(HOME_INSURANCE.yearly[tenure]),
          who: p.insuranceWho[tenure],
          date: humanDate(HOME_INSURANCE.checkedOn, locale, { relative: false, withYear: true }),
        })}{" "}
        <a href={HOME_INSURANCE.sourceUrl}>{p.insuranceSourceLink}</a>
      </p>
    </>
  );
  const tab = (mode: Place["mode"]) => (
    <button type="button" aria-pressed={place.mode === mode} onClick={() => set({ mode })} data-testid={`place-tab-${mode}`}>
      {p.modes[mode]}
    </button>
  );

  return (
    <>
      <div className="choice-row" role="group" aria-label={p.modeLabel}>
        {tab("rent")}
        {tab("buy")}
      </div>

      {place.mode === "rent" ? (
        <Card as="section" className="space-below" aria-labelledby="place-rent">
          <h2 id="place-rent" className="flush-top">{p.rentHeading}</h2>
          <div className="form-grid">
            <label>
              {p.city}
              <select id="place-city" value={city.id} onChange={(e) => set({ city: e.target.value, zone: "" })}>
                {RENT_CITIES.map((c) => (
                  <option key={c.id} value={c.id}>{`${c.name}, ${c.province}`}</option>
                ))}
              </select>
            </label>
            {city.zones && city.zones.length > 0 && (
              <label>
                {p.zone}
                <select id="place-zone" value={lookup.zone} onChange={(e) => set({ zone: e.target.value })}>
                  <option value="">{p.wholeCity}</option>
                  {city.zones.map((z) => (
                    <option key={z.name} value={z.name}>{z.name}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="choice-row" role="group" aria-label={p.size}>
            {RENT_SIZES.map((s) => (
              <button key={s} type="button" aria-pressed={place.size === s} onClick={() => set({ size: s })} data-testid={`place-size-${s}`}>
                {p.sizes[s]}
              </button>
            ))}
          </div>
          <div className="result-card" data-testid="place-average">
            {lookup.average !== null ? (
              <>
                <p className="stat-value">{fill(p.perMonth, { amount: money(lookup.average) })}</p>
                <p>{fill(lookup.fromCity ? p.averageCity : p.average, { size: sizeName, where, city: city.name })}</p>
              </>
            ) : (
              <p>{fill(p.noFigure, { size: sizeName, where })}</p>
            )}
            <p className="figure-source">
              {fill(p.rentSource, { date: checked })} <a href={city.source}>{p.rentSourceLink}</a>
            </p>
          </div>
          <div className="form-grid">
            <label>
              {p.ownRent}
              <input type="number" inputMode="decimal" min={0} step={25} value={place.rent || ""} onChange={(e) => set({ rent: num(e.target.value) })} />
            </label>
            {insuranceInput(p.insuranceRent)}
          </div>
          <p className="muted"><RichText text={p.ownRentHint} /></p>
          {rentBase > 0 && insurance > 0 && (
            <p data-testid="place-rent-total">{fill(p.withInsurance, { insurance: money(insurance), total: money(rentBase + insurance) })}</p>
          )}
          {insuranceSource}
        </Card>
      ) : (
        <Card as="section" className="space-below" aria-labelledby="place-buy">
          <h2 id="place-buy" className="flush-top">{p.buyHeading}</h2>
          <div className="form-grid">
            <label>
              {p.price}
              <input id="place-price" type="number" inputMode="decimal" min={0} step={5000} value={place.price || ""} onChange={(e) => set({ price: num(e.target.value) })} />
            </label>
            <label>
              {p.down}
              <input id="place-down" type="number" inputMode="decimal" min={0} step={1000} value={place.down || ""} onChange={(e) => set({ down: num(e.target.value) })} />
            </label>
            <label>
              {p.rate}
              <input id="place-rate" type="number" inputMode="decimal" min={0} max={25} step={0.01} value={place.rate || ""} placeholder={String(POSTED_FIVE_YEAR.rate)} onChange={(e) => set({ rate: num(e.target.value) })} />
            </label>
            <label>
              {p.years}
              <select id="place-years" value={place.years} onChange={(e) => set({ years: Number(e.target.value) })}>
                {(YEARS.includes(place.years) ? YEARS : [...YEARS, place.years].sort((a, b) => a - b)).map((y) => (
                  <option key={y} value={y}>{fill(p.yearsOption, { n: String(y) })}</option>
                ))}
              </select>
            </label>
            <label>
              {p.condoFees}
              <input id="place-condo" type="number" inputMode="decimal" min={0} step={25} value={place.condoFees || ""} onChange={(e) => set({ condoFees: num(e.target.value) })} />
            </label>
            <label>
              {p.propertyTax}
              <input id="place-tax" type="number" inputMode="decimal" min={0} step={100} value={place.propertyTax || ""} onChange={(e) => set({ propertyTax: num(e.target.value) })} />
            </label>
            {insuranceInput(p.insuranceBuy)}
          </div>
          {insuranceSource}
          <label className="checkbox">
            <input id="place-first" type="checkbox" checked={place.firstTime} onChange={(e) => set({ firstTime: e.target.checked })} /> {p.firstTime}
          </label>
          {place.rate === 0 && (
            <p className="muted">
              {fill(p.rateHint, { rate: rateText(POSTED_FIVE_YEAR.rate), month: formatMonth(POSTED_FIVE_YEAR.month, locale) })} <a href={MORTGAGE_SOURCES.rate}>{p.rateSourceLink}</a>
            </p>
          )}
          {loan.belowMinimum && <p className="notice" data-testid="place-below-min">{fill(p.belowMin, { min: money(loan.minDown) })}</p>}
          <div className="result-card" data-testid="place-payment">
            <p className="stat-value">{fill(p.perMonth, { amount: money(loan.payment) })}</p>
            <p>{fill(p.paymentLine, { rate: rateText(placeRate(place)), years: String(place.years) })}</p>
            <ul className="plain-list">
              {loan.insured ? (
                <li>{fill(p.insurance, { premium: money(loan.premium), rate: rateText(loan.premiumRate * 100), mortgage: money(loan.mortgage) })}</li>
              ) : (
                <li>{fill(p.noInsurance, { mortgage: money(loan.mortgage) })}</li>
              )}
              <li>{fill(p.firstYear, { interest: money(loan.firstYear.interest), principal: money(loan.firstYear.principal) })}</li>
              <li>{fill(p.afterTerm, { years: String(TERM_YEARS), balance: money(loan.balanceAfterTerm) })}</li>
              {ownExtra > 0 && <li data-testid="place-own-costs">{fill(p.withOwnCosts, { extra: money(ownExtra), total: money(loan.payment + ownExtra) })}</li>}
            </ul>
            {loan.longInsured && <p className="muted">{p.longInsured}</p>}
            <p className="figure-source">
              {fill(p.buySource, { date: checked })} <a href={MORTGAGE_SOURCES.downPayment}>{p.buySourceFcac}</a> <a href={MORTGAGE_SOURCES.insurance}>{p.buySourceCmhc}</a>
            </p>
          </div>
          <div className="result-card" data-testid="place-closing">
            <h3 className="flush-top">{p.closingHeading}</h3>
            {closing.region === null ? (
              <p>{fill(p.closingNotYet, { province: PROVINCES[city.province].name })}</p>
            ) : (
              <>
                <p className="stat-value">{fill(p.closingCash, { amount: money(closing.cashAtClosing) })}</p>
                <ul className="plain-list">
                  <li>{fill(p.closingDown, { amount: money(place.down) })}</li>
                  <li data-testid="place-transfer">{fill(p.transferNames[closing.region], { amount: money(closing.transferTax ?? 0), city: city.name })}</li>
                  {closing.firstTimeRelief > 0 && <li data-testid="place-relief">{fill(closing.region === "bc" ? p.reliefBc : p.reliefOntario, { amount: money(closing.firstTimeRelief) })}</li>}
                  {closing.cityTax > 0 && <li data-testid="place-city-tax">{fill(p.torontoTax, { amount: money(closing.cityTax) })}</li>}
                  {closing.cityRelief > 0 && <li>{fill(p.torontoRebate, { amount: money(closing.cityRelief) })}</li>}
                  {closing.premiumTax > 0 && <li data-testid="place-premium-tax">{fill(p.premiumTaxLine, { amount: money(closing.premiumTax), province: PROVINCES[city.province].name })}</li>}
                  {place.legalFee > 0 && <li>{fill(p.legalLine, { amount: money(place.legalFee) })}</li>}
                  {place.inspection > 0 && <li>{fill(p.inspectionLine, { amount: money(place.inspection) })}</li>}
                </ul>
                <div className="form-grid">
                  <label>
                    {p.legalFee}
                    <input id="place-legal" type="number" inputMode="decimal" min={0} step={50} value={place.legalFee || ""} placeholder={p.addQuote} onChange={(e) => set({ legalFee: num(e.target.value) })} />
                  </label>
                  <label>
                    {p.inspection}
                    <input id="place-inspection" type="number" inputMode="decimal" min={0} step={50} value={place.inspection || ""} placeholder={p.addQuote} onChange={(e) => set({ inspection: num(e.target.value) })} />
                  </label>
                </div>
                {closing.region === "quebec" && <p className="muted">{p.quebecCities}</p>}
                {(closing.region === "montreal" || closing.region === "quebec") && <p className="muted">{p.quebecBase}</p>}
                {closing.region === "newBrunswick" && <p className="muted">{p.assessedNote}</p>}
                {closing.region === "alberta" && <p className="muted">{p.albertaNote}</p>}
                {closing.region === "saskatchewan" && <p className="muted">{p.saskatchewanNote}</p>}
                {closing.region === "newfoundland" && <p className="muted">{p.newfoundlandNote}</p>}
                {!place.firstTime && hasFirstTimeRelief(closing.region) && <p className="muted">{p.reliefHint}</p>}
                <p className="muted">{p.closingNotIn}</p>
              </>
            )}
            {place.firstTime && (
              <>
                <h3>{p.creditsHeading}</h3>
                <ul className="plain-list" data-testid="place-credits">
                  <li>{fill(p.federalCredit, { amount: money(closing.federalCredit) })}</li>
                  {closing.quebecCredit > 0 && <li>{fill(p.quebecCredit, { amount: money(closing.quebecCredit) })}</li>}
                </ul>
                {city.province === "QC" && <p className="muted">{fill(p.quebecAccess, { amount: money(QUEBEC_ACCESS_MAX) })} <a href={CLOSING_SOURCES.quebecAccess}>{p.quebecAccessLink}</a></p>}
              </>
            )}
            <p className="figure-source">
              {fill(p.closingSource, { date: humanDate(CLOSING_CHECKED_ON, locale, { relative: false, withYear: true }) })}{" "}
              {closing.region === "montreal" && <a href={CLOSING_SOURCES.montreal}>{p.srcMontreal}</a>}
              {closing.region === "quebec" && <a href={CLOSING_SOURCES.quebec}>{p.srcQuebec}</a>}
              {(closing.region === "ontario" || closing.region === "toronto") && (
                <>
                  <a href={CLOSING_SOURCES.ontario}>{p.srcOntario}</a> <a href={CLOSING_SOURCES.ontarioRefund}>{p.srcOntarioRefund}</a>
                  {closing.region === "toronto" && (
                    <>
                      {" "}
                      <a href={CLOSING_SOURCES.toronto}>{p.torontoLink}</a>
                    </>
                  )}
                </>
              )}
              {closing.region === "bc" && (
                <>
                  <a href={CLOSING_SOURCES.bc}>{p.srcBc}</a> <a href={CLOSING_SOURCES.bcFirstTime}>{p.srcBcFirstTime}</a>
                </>
              )}
              {closing.region === "manitoba" && <a href={CLOSING_SOURCES.manitoba}>{p.srcManitoba}</a>}
              {closing.region === "newBrunswick" && <a href={CLOSING_SOURCES.newBrunswick}>{p.srcNewBrunswick}</a>}
              {closing.region === "halifax" && <a href={CLOSING_SOURCES.halifax}>{p.srcHalifax}</a>}
              {closing.region === "alberta" && <a href={CLOSING_SOURCES.alberta}>{p.srcAlberta}</a>}
              {closing.region === "saskatchewan" && <a href={CLOSING_SOURCES.saskatchewan}>{p.srcSaskatchewan}</a>}{" "}
              {closing.region === "newfoundland" && <a href={CLOSING_SOURCES.newfoundland}>{p.srcNewfoundland}</a>}{" "}
              {closing.premiumTax > 0 && PREMIUM_TAX_SOURCES[city.province] && (
                <>
                  <a href={PREMIUM_TAX_SOURCES[city.province]}>{p.srcPremiumTax}</a>{" "}
                </>
              )}
              <a href={CLOSING_SOURCES.federalCredit}>{p.srcCra}</a>
              {city.province === "QC" && (
                <>
                  {" "}
                  <a href={CLOSING_SOURCES.quebecCredit}>{p.srcRq}</a>
                </>
              )}
            </p>
          </div>
          <details data-testid="place-schedule">
            <summary>{p.schedule}</summary>
            <div className="table-fit">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{p.scheduleYear}</th>
                    <th scope="col" className="num">{p.scheduleInterest}</th>
                    <th scope="col" className="num">{p.schedulePrincipal}</th>
                    <th scope="col" className="num">{p.scheduleBalance}</th>
                  </tr>
                </thead>
                <tbody>
                  {loan.schedule.map((row) => (
                    <tr key={row.year}>
                      <th scope="row">{row.year}</th>
                      <td className="num">{money(row.interest)}</td>
                      <td className="num">{money(row.principal)}</td>
                      <td className="num">{money(row.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted">{fill(p.totalInterest, { total: money(loan.totalInterest), years: String(place.years) })}</p>
          </details>
        </Card>
      )}

      <Card as="section" className="space-below" aria-labelledby="place-budget">
        <h2 id="place-budget" className="flush-top">{p.budgetHeading}</h2>
        <div className="form-grid">
          <label>
            {p.nowBill}
            <select id="place-now" value={place.nowBill} onChange={(e) => set({ nowBill: e.target.value })}>
              <option value="">{p.nowNone}</option>
              {profile.budget.bills.map((b) => (
                <option key={b.id} value={b.id}>{`${b.name}, ${fill(p.perMonth, { amount: money(monthlyShare(b.amount, b.every)) })}`}</option>
              ))}
            </select>
          </label>
        </div>
        {compare.pay <= 0 ? (
          <p className="notice">
            <RichText text={p.needPay} /> <Link href="/budget">{t.nav.budget}</Link>
          </p>
        ) : (
          <div className="results" data-testid="place-compare">
            <Card size="sm">
              <h3>{p.now}</h3>
              <p>{compare.nowShare === null ? "" : fill(p.share, { share: pct(compare.nowShare), amount: money(compare.nowHousing) })}</p>
              <p className="stat-value">{money(compare.leftNow)}</p>
              <p className="muted">{p.left}</p>
            </Card>
            <Card size="sm">
              <h3>{p.newPlace}</h3>
              <p>{compare.newShare === null ? "" : fill(p.share, { share: pct(compare.newShare), amount: money(compare.newHousing) })}</p>
              <p className="stat-value">{money(compare.leftNew)}</p>
              <p className="muted">{p.left}</p>
            </Card>
          </div>
        )}
        {place.mode === "buy" && <p className="muted">{ownCosts(place) > 0 ? p.buyNotInSome : p.buyNotIn}</p>}
        <p className="muted">{p.factsOnly}</p>
      </Card>

      <Card as="section" className="space-below" aria-labelledby="place-move">
        <h2 id="place-move" className="flush-top">{p.moveHeading}</h2>
        {move ? (
          <>
            <p className="muted">{p.moveIntro}</p>
            <GoalCostsEditor t={t} locale={locale} goal={move} onChange={(patch) => setGoal(move.id, patch)} />
            <div className="form-grid">
              <label>
                {t.goals.saved}
                <input type="number" inputMode="decimal" min={0} step={100} value={move.saved || ""} onChange={(e) => setGoal(move.id, { saved: num(e.target.value) })} />
              </label>
            </div>
            {movePlan && move.target > 0 && (
              <p data-testid="place-move-monthly">
                {movePlan.done ? t.goals.lineDone : fill(p.moveMonthly, { monthly: money(movePlan.monthly), date: formatMonth(move.date, locale) })}
              </p>
            )}
            <p className="muted">
              {p.moveDateLead} <Link href="/budget#goals">{t.goals.heading}</Link>
            </p>
          </>
        ) : (
          <>
            <p className="muted"><RichText text={p.moveStart} /></p>
            {profile.goals.length >= MAX_GOALS ? (
              <p className="notice"><RichText text={p.goalsFull} /></p>
            ) : (
              <button type="button" className="btn" onClick={startMove} data-testid="place-plan-move">
                {p.planMove}
              </button>
            )}
          </>
        )}
      </Card>
    </>
  );
}
