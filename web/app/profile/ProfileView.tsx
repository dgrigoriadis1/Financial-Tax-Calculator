"use client";

import Link from "next/link";
import { useMasked } from "@/lib/ui/HideAmounts";
import { useState } from "react";
import { UndoToast } from "@/components/UndoToast";
import type { Profile } from "@/lib/profile/schema";
import { SPEND_CATEGORIES } from "@/lib/cards/engine";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { hasDetails } from "@/lib/profile/schema";
import { hasBudget } from "@/lib/budget/schema";
import { todayIso } from "@/lib/budget/engine";
import { goalsMonthly } from "@/lib/goals/engine";
import { PROVINCES } from "@/lib/tax/provinces";
import { downloadProfile } from "@/lib/export/download";
import { estimateCredit, MIN_KNOWN } from "@/lib/credit/estimate";
import { brokerageCost } from "@/lib/brokerage/engine";
import { rainyFromProfile } from "@/lib/rainy/engine";
import { formatOneDecimal } from "@/lib/ui/money";
import { hasNewPlace } from "@/lib/housing/placeSchema";
import { newHousing, rentFor } from "@/lib/housing/newPlace";

export function ProfileView({ t, locale, cardNames }: { t: Dictionary; locale: Locale; cardNames: Record<string, string> }) {
  const { profile, ready, clear, update } = useProfile();
  const [cleared, setCleared] = useState<Profile | null>(null);
  const money = useMasked((n: number) =>
    new Intl.NumberFormat(locale === "fr" ? "fr-CA" : "en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));

  const download = () => downloadProfile(profile, t);

  if (!ready) return null;
  if (cleared) {
    return (
      <>
        <p className="notice">{t.profile.cleared}</p>
        <UndoToast message={t.profile.cleared} undoLabel={t.budget.undo} onUndo={() => update(cleared)} onDone={() => setCleared(null)} />
      </>
    );
  }
  if (!hasDetails(profile)) {
    return (
      <p>
        {t.profile.empty} <Link href="/check">{t.nav.moneyCheck}</Link>
      </p>
    );
  }

  const debtCount = profile.debts.filter((d) => d.balance > 0).length;
  const creditEst = estimateCredit(profile.credit, profile.debts, profile.studentLoanPayment);
  const rainy = rainyFromProfile(profile, todayIso());
  const brokerage = brokerageCost({ setup: profile.brokerage, fx: profile.fx, assets: profile.assets, savingsRate: profile.idleCash.savingsRate, province: profile.province, income: profile.income });
  const debtTotal = profile.debts.reduce((sum, d) => sum + d.balance, 0);
  const spendLines = SPEND_CATEGORIES.filter((c) => (profile.spend[c] ?? 0) > 0).map(
    (c) => `${t.cards.categories[c]}: ${money(profile.spend[c] ?? 0)}`,
  );
  const card =
    profile.currentCard === "none" ? t.check.cardNone : profile.currentCard === "other" ? t.check.cardOther : cardNames[profile.currentCard] ?? t.profile.notSet;
  const fill = (text: string, vars: Record<string, string>) => Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);
  const b = profile.budget;
  const freq = { weekly: t.budget.freqWeekly, biweekly: t.budget.freqBiweekly, semimonthly: t.budget.freqSemimonthly, monthly: t.budget.freqMonthly }[b.payFrequency];
  const roomLines = [
    profile.rrspRoom > 0 && fill(t.dash.roomRrsp, { room: money(profile.rrspRoom) }),
    profile.tfsaRoom > 0 && fill(t.dash.roomTfsa, { room: money(profile.tfsaRoom) }),
    profile.fhsaRoom > 0 && fill(t.dash.roomFhsa, { room: money(profile.fhsaRoom) }),
  ].filter(Boolean) as string[];
  const hh = profile.household;
  const kids = hh.childrenUnder6 + hh.children6to17;
  const householdLine = [
    hh.partner ? fill(t.profile.householdPartner, { income: money(hh.partnerIncome) }) : t.profile.householdAlone,
    kids > 0 && fill(t.profile.householdChildren, { count: String(kids) }),
  ]
    .filter(Boolean)
    .join(", ");
  const travel = { no: t.cards.travelNo, sometimes: t.cards.travelSometimes, often: t.cards.travelOften }[profile.travel];

  return (
    <section>
      <dl>
        <dt>{t.profile.province}</dt>
        <dd>{PROVINCES[profile.province].name}</dd>
        <dt>{t.profile.income}</dt>
        <dd>{profile.income > 0 ? money(profile.income) : t.profile.notSet}</dd>
        <dt>{t.profile.rrsp}</dt>
        <dd>{profile.rrsp > 0 ? money(profile.rrsp) : t.profile.notSet}</dd>
        <dt>{t.profile.spend}</dt>
        <dd>{spendLines.length > 0 ? spendLines.join(", ") : t.profile.notSet}</dd>
        <dt>{t.profile.currentCard}</dt>
        <dd>{card}</dd>
        <dt>{t.profile.travel}</dt>
        <dd>{travel}</dd>
        <dt>{t.profile.budgetRow}</dt>
        <dd>
          {hasBudget(b)
            ? fill(t.profile.budgetSummary, { freq, costs: String(b.bills.length), planned: String(b.planned.length), changes: String(b.changes.length) })
            : t.profile.notSet}{" "}
          <Link href="/budget">{t.profile.openTool}</Link>
        </dd>
        <dt>{t.profile.goalsRow}</dt>
        <dd>
          {profile.goals.length > 0
            ? fill(t.profile.goalsSummary, { count: String(profile.goals.length), amount: money(goalsMonthly(profile.goals, todayIso())) })
            : t.profile.notSet}{" "}
          <Link href="/budget#goals">{t.profile.openTool}</Link>
        </dd>
        <dt>{t.profile.householdRow}</dt>
        <dd>
          {householdLine} <Link href="/tools/benefits">{t.profile.openTool}</Link>
        </dd>
        <dt>{t.profile.variableDebtRow}</dt>
        <dd>
          {profile.variableDebt > 0 ? money(profile.variableDebt) : t.profile.notSet} <Link href="/tools/rate-change">{t.profile.openTool}</Link>
        </dd>
        <dt>{t.profile.debtsRow}</dt>
        <dd>
          {debtCount > 0 ? fill(t.profile.debtsSummary, { count: String(debtCount), total: money(debtTotal) }) : t.profile.notSet}{" "}
          <Link href="/tools/next-1000">{t.profile.openTool}</Link>
        </dd>
        <dt>{t.profile.placeRow}</dt>
        <dd data-testid="profile-place">
          {hasNewPlace(profile.newPlace)
            ? profile.newPlace.mode === "buy"
              ? fill(t.stacks.placeBuy, { price: money(profile.newPlace.price), amount: money(newHousing(profile.newPlace, profile.province)) })
              : (() => {
                  const look = rentFor(profile.newPlace, profile.province);
                  return fill(t.stacks.placeRent, { where: look.zone ? `${look.zone}, ${look.city.name}` : look.city.name, amount: money(newHousing(profile.newPlace, profile.province)) });
                })()
            : t.profile.notSet}{" "}
          <Link href="/tools/new-place">{t.profile.openTool}</Link>
        </dd>
        <dt>{t.nav.creditScore}</dt>
        <dd>
          {profile.credit.score > 0
            ? fill(t.stacks.creditYours, { score: String(profile.credit.score) })
            : creditEst.known >= MIN_KNOWN
              ? fill(t.stacks.creditLine, { low: String(creditEst.low), high: String(creditEst.high) })
              : t.profile.notSet}{" "}
          <Link href="/tools/credit-score">{t.profile.openTool}</Link>
        </dd>
        <dt>{t.nav.brokerageCost}</dt>
        <dd>
          {brokerage.counted > 0 ? fill(t.stacks.brokerageLine, { amount: money(brokerage.total) }) : t.profile.notSet}{" "}
          <Link href="/tools/brokerage-cost">{t.profile.openTool}</Link>
        </dd>
        <dt>{t.nav.rainyDay}</dt>
        <dd data-testid="profile-rainy">
          {rainy.coverMonths === null
            ? t.profile.notSet
            : rainy.coverMonths === 1
              ? t.stacks.rainyCoverOne
              : fill(t.stacks.rainyCover, { months: formatOneDecimal(rainy.coverMonths, locale) })}
          {rainy.weeklyYear > 0 && <>. {fill(t.stacks.rainyWeekly, { weekly: money(profile.rainyDay.weekly), year: money(rainy.weeklyYear) })}</>}{" "}
          <Link href="/tools/rainy-day">{t.profile.openTool}</Link>
        </dd>
        <dt>{t.profile.countRow}</dt>
        <dd>
          <label className="checkbox">
            <input type="checkbox" checked={profile.countChecks} onChange={(e) => update({ countChecks: e.target.checked })} />{" "}
            {profile.countChecks ? t.profile.countOn : t.profile.countOff}
          </label>
        </dd>
        <dt>{t.profile.roomRow}</dt>
        <dd>
          {roomLines.length > 0 ? roomLines.join(", ") : t.profile.notSet} <Link href="/tools/savings-room">{t.profile.openTool}</Link>
        </dd>
      </dl>
      <p className="muted">
        {t.profile.usedBy}: {t.profile.tools}
      </p>
      <p className="muted">{t.exportData.hint}</p>
      <div className="btn-row">
        <Link className="btn" href="/dashboard">{t.nav.dashboard}</Link>
        <button className="btn secondary" type="button" onClick={download}>{t.exportData.button}</button>
        <Link className="btn secondary" href="/summary">{t.summary.link}</Link>
        <button
          className="btn secondary"
          type="button"
          onClick={() => {
            const before = profile;
            clear();
            setCleared(before);
          }}
        >
          {t.profile.clear}
        </button>
      </div>
    </section>
  );
}
