"use client";

import { humanDate } from "@/lib/ui/dates";
import { RATE_CHANGE, rateChangeCost } from "@/lib/rates/prime";
import { useMasked } from "@/lib/ui/HideAmounts";
import { formatDay, formatMoney, formatMoneyCents, formatMonth, formatOneDecimal } from "@/lib/ui/money";
import { bestByCategory } from "@/lib/cards/engine";
import { BENEFITS_CHECKED_ON, checkBenefits } from "@/lib/benefits/engine";
import { CPP, PENSIONS_CHECKED_ON, timingTable } from "@/lib/pensions/engine";
import { goalsMonthly } from "@/lib/goals/engine";
import { PROVINCES } from "@/lib/tax/provinces";
import { useCallback, useMemo, useRef, useState } from "react";
import { useBackClose } from "@/lib/ui/sheet";
import { useStackTransition } from "@/lib/ui/view-transition";
import Link from "next/link";
import { RichText } from "@/components/RichText";
import { Card } from "@/components/Card";
import { Icon } from "@/components/Icon";
import { usePullToResync } from "@/lib/ui/pull";
import { Figure } from "@/components/Figure";
import { GoalsIntro } from "@/components/GoalsIntro";
import { Tour } from "@/components/Tour";
import { debtsSource, DERIVED, sourceText, TYPED, worthSource } from "@/lib/profile/source";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import type { LoadedCard } from "@/lib/cards/load";
import { todayIso } from "@/lib/budget/engine";
import { buildDashboard, type AgendaItem } from "@/lib/dashboard/engine";
import { hasDetails } from "@/lib/profile/schema";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { compareForProfile, optionLabel } from "@/lib/next1000/engine";
import { netWorth } from "@/lib/networth/engine";
import { SLIPS_CHECKED_ON, type SlipId } from "@/lib/slips/engine";
import { CURRENT_TAX_YEAR } from "@/lib/tax/years";

const SLIP_SHORT: Record<SlipId, string> = { t4: "T4", rl1: "RL-1", t5: "T5", t3: "T3", t4fhsa: "T4FHSA", rrspReceipt: "RRSP" };
import { useMyShared } from "@/lib/household/SharedProvider";
import { flyToHome } from "@/lib/ui/fly";
import { addStack, applyPreset, moveStack, moveStackTo, pinStack, removeStack, resetStacks, snoozeStack, STACK_IDS, suggestedStacks, visibleStacks, type StackId, type StackPrefs } from "@/lib/dashboard/stacks";
import { guard, respGuard } from "@/lib/guard/engine";
import { loanCheck } from "@/lib/studentloan/engine";
import { withShared } from "@/lib/household/schema";
import { familySummary } from "@/lib/family/engine";
import { estimateCredit, MIN_KNOWN } from "@/lib/credit/estimate";
import { brokerageCost } from "@/lib/brokerage/engine";
import { rainyFromProfile } from "@/lib/rainy/engine";
import { compareBudget, findMove, newHousing, placeClosing, rentFor } from "@/lib/housing/newPlace";

const plain = (text: string) => text.split("{anna}").join("Anna");

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

export function DashboardView({ t, locale, cards }: { t: Dictionary; locale: Locale; cards: LoadedCard[] }) {
  const d = t.dash;
  const { profile, ready, update, resync, signedIn } = useProfile();
  // Design step 19, moment 4: pulling down from the top re-reads the profile; the stack squeezes while it runs.
  const pulling = usePullToResync(resync, signedIn);
  const today = useMemo(() => todayIso(), []);
  const { mine: shared } = useMyShared();
  const dash = useMemo(() => buildDashboard({ ...profile, budget: withShared(profile.budget, shared) }, cards, today), [profile, shared, cards, today]);

  const next = useMemo(() => compareForProfile(profile), [profile]);
  const worth = useMemo(() => netWorth(profile.assets, profile.debts), [profile.assets, profile.debts]);
  const st = t.stacks;
  const shown = useMemo(() => visibleStacks(profile.stacks, profile), [profile]);
  const suggestions = useMemo(() => suggestedStacks(profile.stacks, profile, today), [profile, today]);
  const rowRef = useRef<HTMLDivElement>(null);
  // The stack just pinned, so only its pin settles in (nothing moves on load).
  const [justPinned, setJustPinned] = useState<StackId | null>(null);
  // Drag to reorder with a finger, mouse or pen; the arrow buttons stay for keyboards.
  const [dragging, setDragging] = useState<StackId | null>(null);
  // Which stack is in view on a phone, so its layer lights up next to the arrows.
  const [current, setCurrent] = useState(0);
  // An iPad held sideways (lib/ui/layout.ts, "wide-touch"): the stacks are listed on the left and the tapped
  // one opens on the right. The first stack is open until another is tapped; other layouts show them all.
  const [openStack, setOpenStack] = useState<StackId | null>(null);
  // The add-a-stack menu closes with Back before Back leaves Home (docs/design/ui-details.md row 12).
  const addMenu = useRef<HTMLDetailsElement>(null);
  const [addOpen, setAddOpen] = useState(false);
  useBackClose(addOpen, useCallback(() => {
    if (addMenu.current) addMenu.current.open = false;
  }, []));
  // A stack's link grows the stack into its page where the browser can (row 9).
  const growIntoPage = useStackTransition();
  const onRowScroll = () => {
    const row = rowRef.current;
    if (!row) return;
    const cards = Array.from(row.children) as HTMLElement[];
    let best = 0;
    cards.forEach((c, i) => {
      if (Math.abs(c.offsetLeft - row.offsetLeft - row.scrollLeft) < Math.abs(cards[best].offsetLeft - row.offsetLeft - row.scrollLeft)) best = i;
    });
    setCurrent(best);
  };
  const slide = (dir: -1 | 1) => rowRef.current?.scrollBy({ left: dir * rowRef.current.clientWidth * 0.85, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  // Stack taps show at once and are put back if the account save fails (docs/design/speed.md tip 2).
  const setStacks = (stacks: StackPrefs) => update({ stacks }, { optimistic: true });
  const guardOver = useMemo(() => {
    const g = profile.guard;
    const checks = [
      { name: t.guard.accounts.tfsa, r: profile.tfsaRoom > 0 ? guard("tfsa", profile.tfsaRoom, g.tfsaIn) : null },
      { name: t.guard.accounts.rrsp, r: profile.rrspRoom > 0 ? guard("rrsp", profile.rrspRoom, g.rrspIn) : null },
      { name: t.guard.accounts.fhsa, r: profile.fhsaRoom > 0 ? guard("fhsa", profile.fhsaRoom, g.fhsaIn) : null },
      ...g.resp.map((c, i) => ({ name: c.name ? fill(t.guard.respFor, { name: c.name }) : fill(t.guard.respUnnamed, { n: String(i + 1) }), r: respGuard(c.lifetimeIn, 0) })),
    ];
    const hit = checks.find((c) => c.r && c.r.monthlyTax > 0);
    return hit && hit.r ? { name: hit.name, over: hit.r.over, tax: hit.r.monthlyTax } : null;
  }, [profile, t]);
  const loan = useMemo(() => {
    const h = profile.household;
    return loanCheck({ province: profile.province, familyIncome: profile.income + h.partnerIncome, familySize: 1 + (h.partner ? 1 : 0) + h.childrenUnder6 + h.children6to17, payment: profile.studentLoanPayment });
  }, [profile]);
  // Cards: the card that earns the most on each kind of spending, biggest spending first (lib/cards/engine.ts).
  const perSpend = useMemo(() => bestByCategory(cards, profile.spend, { income: profile.income, travel: profile.travel }).slice(0, 3), [cards, profile.spend, profile.income, profile.travel]);
  const benefitCount = useMemo(() => {
    if (profile.income <= 0) return 0;
    return checkBenefits({ province: profile.province, income: profile.income, workIncome: profile.income, household: profile.household }).filter((b) => b.status === "likely" || b.status === "reduced").length;
  }, [profile.province, profile.income, profile.household]);
  const pensionBest = useMemo(() => timingTable(profile.pensions), [profile.pensions]);
  const creditEst = useMemo(() => estimateCredit(profile.credit, profile.debts, profile.studentLoanPayment), [profile.credit, profile.debts, profile.studentLoanPayment]);
  const rainy = useMemo(() => rainyFromProfile(profile, today), [profile, today]);
  const brokerage = useMemo(
    () => brokerageCost({ setup: profile.brokerage, fx: profile.fx, assets: profile.assets, savingsRate: profile.idleCash.savingsRate, province: profile.province, income: profile.income }),
    [profile.brokerage, profile.fx, profile.assets, profile.idleCash.savingsRate, profile.province, profile.income],
  );
  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const pct = (n: number) => new Intl.NumberFormat(fmt, { style: "percent", maximumFractionDigits: 2 }).format(n / 100);
  const money = useMasked((n: number) => formatMoney(n, locale));
  const money2 = useMasked((n: number) => formatMoneyCents(n, locale));
  const months1 = (n: number) => formatOneDecimal(n, locale);
  // Headline figures, each with where it came from (components/Figure.tsx). On the stack cards a changed amount
  // counts to its new value (design step 19, moment 3).
  const fig = { locale, labels: t.figure, count: true };
  // Human dates (design system check 16): "Dec 21" in a sentence, "Today" or "Tomorrow" at the start of a coming-up line.
  const dateName = (s: string) => humanDate(s, locale, { relative: false });

  if (!ready) return null;
  if (!hasDetails(profile)) {
    return (
      <div className="notice">
        <p><RichText text={d.empty} /></p>
        <Link className="btn" href="/check">{d.start}</Link>
      </div>
    );
  }

  const [cardsPart, rrspPart] = dash.check.parts;
  const thisMonth = dash.plan?.months[0];
  const agendaLabel = (a: AgendaItem) => {
    if (a.kind === "rrspDeadline") return fill(d.agendaRrsp, { year: String(dash.room.rrsp.taxYear ?? "") });
    if (a.kind === "fhsaDeadline") return d.agendaFhsa;
    if (a.kind === "tfsaIncrease") return d.agendaTfsa;
    if (a.kind === "statement") return fill(t.reminders.statement, { n: String(a.card ?? "") });
    if (a.kind === "slips") return fill(t.slips.agenda, { slips: (a.slips ?? []).map((id) => SLIP_SHORT[id]).join(", ") });
    return a.name;
  };
  const steps = [
    dash.missing.income && { href: "/check", label: d.stepIncome },
    dash.missing.spend && { href: "/check", label: d.stepSpend },
    dash.missing.budget && { href: "/budget", label: d.stepBudget },
    dash.missing.room && { href: "/tools/savings-room", label: d.stepRoom },
  ].filter(Boolean) as { href: string; label: string }[];

  const stack = (id: StackId) => {
    switch (id) {
      case "found":
        return (
          <>
          <h3><RichText text={d.foundTitle} /></h3>
          {dash.check.total > 0 && <p className="badge">{st.tags.analysis}</p>}
          {dash.check.total > 0 ? (
            <>
              <Figure {...fig} source={DERIVED} amount={dash.check.total} line={d.foundLine} />
              <p className="muted">{fill(d.foundParts, { cards: money(cardsPart.amount), rrsp: money(rrspPart.amount) })}</p>
            </>
          ) : (
            <p className="muted">{d.foundNone}</p>
          )}
          <Link href="/check">{d.foundOpen}</Link>
        </>
        );
      case "pay":
        return (
          <>
          <h3>{d.payTitle}</h3>
          {dash.plan?.nextPayday && <p className="badge">{st.tags.coming}</p>}
          {dash.plan ? (
            <Figure {...fig} source={DERIVED} amount={dash.plan.payPerPayday} line={d.payLine} />
          ) : profile.income > 0 || profile.budget.selfEmployedNet > 0 ? (
            <p className="muted"><RichText text={d.budgetNone} /></p>
          ) : (
            <p className="muted">{d.payNone}</p>
          )}
          <Link href="/tools/tax-calculator">{d.payOpen}</Link>
        </>
        );
      case "budget":
        return (
          <>
          <h3>{d.monthTitle}</h3>
          {thisMonth ? (
            <>
              <Figure {...fig} source={DERIVED} amount={Math.abs(thisMonth.leftOver)} line={thisMonth.leftOver < 0 ? d.shortLine : d.leftLine} owed={thisMonth.leftOver < 0} />
              {dash.plan && dash.plan.setAsidePerPayday > 0 && dash.plan.nextPayday && (
                <p>{fill(d.setAsideLine, { amount: money(dash.plan.setAsidePerPayday), date: dateName(dash.plan.nextPayday) })}</p>
              )}
            </>
          ) : (
            <p className="muted"><RichText text={d.budgetNone} /></p>
          )}
          <Link href="/budget">{d.budgetOpen}</Link>
        </>
        );
      case "profile":
        return (
          <>
          <h3>{d.profileTitle}</h3>
          <ul className="list">
            <li>{fill(d.profileProvince, { province: PROVINCES[profile.province].name })}</li>
            <li>{profile.income > 0 ? fill(d.profileIncome, { amount: money(profile.income) }) : d.profileNoIncome}</li>
            <li>{fill(d.profileGoals, { n: String(profile.goals.length) })}</li>
          </ul>
          <p className="figure-source">{t.figure.typed}</p>
          <Link href="/profile">{d.profileOpen}</Link>
        </>
        );
      case "goals": {
        const goalsTotal = goalsMonthly(profile.goals, today);
        return (
          <>
          <h3>{d.goalsTitle}</h3>
          {profile.goals.length > 0 ? (
            <>
              <Figure {...fig} source={DERIVED} amount={goalsTotal} line={d.goalsLine} vars={{ n: String(profile.goals.length) }} />
              <ul className="list">
                {profile.goals.slice(0, 3).map((g) => (
                  <li key={g.id}>{fill(d.goalsItem, { name: g.name, date: formatMonth(g.date, locale) })}</li>
                ))}
              </ul>
            </>
          ) : (
            <p className="muted">{d.goalsNone}</p>
          )}
          <Link href="/budget#goals">{d.goalsOpen}</Link>
        </>
        );
      }
      case "room":
        return (
          <>
          <h3>{d.roomTitle}</h3>
          {dash.room.rrsp.deadline && !dash.missing.room && <p className="badge">{st.tags.coming}</p>}
          {dash.missing.room ? (
            <p className="muted">{d.roomNone}</p>
          ) : (
            <ul className="list">
              {profile.rrspRoom > 0 && <li>{fill(d.roomRrsp, { room: money(profile.rrspRoom) })}</li>}
              {profile.tfsaRoom > 0 && <li>{fill(d.roomTfsa, { room: money(profile.tfsaRoom) })}</li>}
              {profile.fhsaRoom > 0 && <li>{fill(d.roomFhsa, { room: money(profile.fhsaRoom) })}</li>}
            </ul>
          )}
          {dash.room.rrsp.deadline && !dash.missing.room && <p className="muted">{fill(st.rrspBy, { date: dateName(dash.room.rrsp.deadline) })}</p>}
          <Link href="/tools/savings-room">{d.roomOpen}</Link>
        </>
        );
      case "worth":
        return (
          <>
          <h3>{t.worth.dashTitle}</h3>
          {worth.own + worth.owe > 0 && <p className="badge">{st.tags.analysis}</p>}
          {worth.own + worth.owe > 0 ? (
            <Figure {...fig} source={worthSource(profile.assets, profile.debts)} amount={worth.net} owed={worth.net < 0} />
          ) : (
            <p className="muted">{t.worth.dashNone}</p>
          )}
          <Link href="/net-worth">{t.worth.dashOpen}</Link>
        </>
        );
      case "next":
        return (
          <>
          <h3>{t.next.dashTitle}</h3>
          {next.top && <p className="badge">{st.tags.analysis}</p>}
          {next.top ? (
            <>
              <Figure {...fig} source={debtsSource(profile.debts)} amount={next.top.total} line={t.next.dashLine} vars={{ option: optionLabel(next.top, profile.debts, t.next, pct) }} />
              {next.top.withReturn + next.top.benefitsLater > 0 && (
                <p className="muted">{fill(t.next.dashBenefits, { amount: money(next.top.withReturn + next.top.benefitsLater) })}</p>
              )}
            </>
          ) : (
            <p className="muted">{t.next.dashNone}</p>
          )}
          <Link href="/tools/next-1000">{t.next.dashOpen}</Link>
        </>
        );
      case "rate":
        return profile.variableDebt > 0 ? (
          <>
            <h3>{t.rate.dashTitle}</h3>
            <p className="stat-value">
              {fill(RATE_CHANGE.change > 0 ? t.rate.costUp : t.rate.costDown, {
                yearly: money(Math.abs(rateChangeCost(profile.variableDebt).yearly)),
                monthly: money(Math.abs(rateChangeCost(profile.variableDebt).monthly)),
              })}
            </p>
            <Link href="/tools/rate-change">{t.rate.dashOpen}</Link>
          </>
        ) : (
          <>
            <h3>{t.rate.dashTitle}</h3>
            <p className="muted">{st.rateNone}</p>
            <Link href="/tools/rate-change">{t.rate.dashOpen}</Link>
          </>
        );
      case "guard": {
        const over = guardOver;
        return (
          <>
            <h3>{st.names.guard}</h3>
            {over ? (
              <>
                <p className="badge">{st.tags.todo}</p>
                <p className="stat-value error">{fill(st.guardOver, { account: over.name, over: money(over.over), tax: money(over.tax) })}</p>
              </>
            ) : (
              <p className="muted">{st.guardOk}</p>
            )}
            <Link href="/tools/savings-room#guard-heading">{st.guardOpen}</Link>
          </>
        );
      }
      case "loan":
        return (
          <>
            <h3>{st.names.loan}</h3>
            <p className="badge">{st.tags.analysis}</p>
            {loan.quebec && <p>{st.loanQuebec}</p>}
            {profile.income > 0 && <p className="stat-value">{loan.zeroPayment ? st.loanZero : fill(st.loanCap, { cap: money(loan.cap) })}</p>}
            <Link href="/tools/benefits#loan-heading">{st.loanOpen}</Link>
          </>
        );
      case "family": {
        const fam = familySummary(profile.guard.resp, shared, today);
        return (
          <>
            <h3>{st.names.family}</h3>
            {fam.kidsToFullGrant > 0 && (
              <>
                <p className="badge">{st.tags.todo}</p>
                <p className="stat-value">{fill(st.familyKids, { amount: money(fam.kidsToFullGrant) })}</p>
              </>
            )}
            {fam.sharedMonthly > 0 && <p>{fill(st.familyShared, { amount: money(fam.sharedMonthly) })}</p>}
            {!fam.any && <p className="muted">{st.familyNone}</p>}
            <Link href="/family">{st.familyOpen}</Link>
          </>
        );
      }
      case "cards":
        return (
          <>
            <h3>{st.names.cards}</h3>
            {perSpend.length > 0 ? (
              <>
                <p className="badge">{st.tags.analysis}</p>
                <ul className="list">
                  {perSpend.map((b) => (
                    <li key={b.category}>{fill(st.cardsBest, { category: t.cards.categories[b.category], card: `${b.card.issuer} ${b.card.name}`, amount: money(b.annualValue) })}</li>
                  ))}
                </ul>
                <p className="figure-source">{fill(st.cardsSource, { date: formatDay(perSpend.map((b) => b.card.checkedOn).sort()[0], locale) })}</p>
              </>
            ) : (
              <p className="muted">{st.cardsNone}</p>
            )}
            <Link href="/tools/credit-cards">{st.cardsOpen}</Link>
          </>
        );
      case "benefits": {
        const kidsMissing = (profile.setup.family === "kids" || profile.setup.family === "both") && profile.household.childrenUnder6 + profile.household.children6to17 === 0;
        // Who lives with you is asked here, where it matters, not in the first run (Dimitri, Dec 21, 2026).
        const householdMissing = !kidsMissing && profile.setup.family === "" && !profile.household.partner && profile.household.childrenUnder6 + profile.household.children6to17 === 0;
        return (
          <>
            <h3>{st.names.benefits}</h3>
            {profile.income > 0 ? (
              <>
                <p className="stat-value">{fill(st.benefitsLine, { n: String(benefitCount) })}</p>
                <p className="figure-source">{fill(st.benefitsSource, { date: formatDay(BENEFITS_CHECKED_ON, locale) })}</p>
              </>
            ) : (
              <p className="muted">{st.benefitsNone}</p>
            )}
            {kidsMissing && (
              <>
                <p className="badge">{st.tags.todo}</p>
                <p>{st.benefitsKids}</p>
              </>
            )}
            {householdMissing && <p className="muted">{st.benefitsHousehold}</p>}
            <Link href="/tools/benefits">{st.benefitsOpen}</Link>
          </>
        );
      }
      case "pension":
        return (
          <>
            <h3>{st.names.pension}</h3>
            {profile.province === "QC" ? (
              <p className="muted">{st.pensionQuebec}</p>
            ) : (
              <>
                <p className="badge">{st.tags.analysis}</p>
                <Figure {...fig} source={DERIVED} text={String(pensionBest.best)} line={st.pensionLine} vars={{ until: String(Math.min(105, Math.max(71, Math.floor(profile.pensions.untilAge) || 90))) }} size="tile" />
                {profile.pensions.cppAt65 === CPP.average65 && <p className="muted">{st.pensionAverage}</p>}
                <p className="figure-source">{fill(st.pensionSource, { date: formatDay(PENSIONS_CHECKED_ON, locale) })}</p>
              </>
            )}
            <Link href="/tools/pension-timing">{st.pensionOpen}</Link>
          </>
        );
      case "shared":
        return (
          <>
            <h3>{st.names.shared}</h3>
            {shared && shared.monthly > 0 ? (
              <Figure {...fig} source={DERIVED} amount={shared.monthly} line={st.sharedLine} size="tile" />
            ) : (
              <p className="muted">{st.sharedNone}</p>
            )}
            <Link href="/budget/shared">{st.sharedOpen}</Link>
          </>
        );
      case "gains":
        return (
          <>
            <h3>{st.names.gains}</h3>
            <p className="muted">{st.gainsLine}</p>
            <Link href="/tools/capital-gains">{st.gainsOpen}</Link>
          </>
        );
      case "credit":
        return (
          <>
            <h3>{st.names.credit}</h3>
            {profile.credit.score > 0 ? (
              <p className="stat-value">{fill(st.creditYours, { score: String(profile.credit.score) })}</p>
            ) : creditEst.known >= MIN_KNOWN ? (
              <>
                <p className="stat-value">{fill(st.creditLine, { low: String(creditEst.low), high: String(creditEst.high) })}</p>
                <p className="figure-source">{t.figure.derived}</p>
              </>
            ) : (
              <p className="muted">{st.creditNone}</p>
            )}
            <Link href="/tools/credit-score">{st.creditOpen}</Link>
          </>
        );
      case "brokerage":
        return (
          <>
            <h3>{st.names.brokerage}</h3>
            {brokerage.counted > 0 ? (
              <>
                <p className="stat-value">{fill(st.brokerageLine, { amount: money(brokerage.total) })}</p>
                <p className="figure-source">{t.figure.derived}</p>
              </>
            ) : (
              <p className="muted">{st.brokerageNone}</p>
            )}
            <Link href="/tools/brokerage-cost">{st.brokerageOpen}</Link>
          </>
        );
      case "rainy":
        return (
          <>
            <h3>{st.names.rainy}</h3>
            {rainy.saved > 0 || rainy.target > 0 ? (
              <>
                {/* Design step 13: the amount saved as the figure, how long it lasts, and a thin bar to the target with no warning tone. */}
                <p className="stat-value" data-testid="stack-rainy-saved">{money(rainy.saved)}</p>
                {rainy.coverMonths !== null && <p>{rainy.coverMonths === 1 ? st.rainyCoverOne : fill(st.rainyCover, { months: months1(rainy.coverMonths) })}</p>}
                {rainy.target > 0 && (
                  <>
                    <progress className="rainy-progress rainy-progress-thin" max={100} value={rainy.progress} aria-label={fill(st.rainySaved, { saved: money(rainy.saved), target: money(rainy.target) })} />
                    <p className="muted">{fill(st.rainySaved, { saved: money(rainy.saved), target: money(rainy.target) })}</p>
                  </>
                )}
                <p className="figure-source">{sourceText(t.figure, rainy.held ? rainy.held.source : TYPED, locale, today)}</p>
              </>
            ) : (
              <p className="muted">{rainy.coverMonths === null ? st.rainyNone : st.rainyStart}</p>
            )}
            {profile.rainyDay.weekly > 0 && <p className="muted">{fill(st.rainyWeekly, { weekly: money2(profile.rainyDay.weekly), year: money(rainy.weeklyYear) })}</p>}
            <Link href="/tools/rainy-day">{st.rainyOpen}</Link>
          </>
        );
      case "place": {
        // Try a new place (idea 50): what the place tried costs a month, what's left at it, and the move goal.
        const np = profile.newPlace;
        const look = rentFor(np, profile.province);
        const cost = newHousing(np, profile.province);
        const move = findMove(profile.goals);
        const cmp = compareBudget(profile, today);
        return (
          <>
            <h3>{st.names.place}</h3>
            <p className="stat-value" data-testid="stack-place-cost">{money(cost)}</p>
            <p>{np.mode === "buy" ? fill(st.placeBuy, { price: money(np.price), amount: money(cost) }) : fill(st.placeRent, { where: look.zone ? `${look.zone}, ${look.city.name}` : look.city.name, amount: money(cost) })}</p>
            {cmp.pay > 0 && <p className="muted">{fill(st.placeLeft, { amount: money(cmp.leftNew) })}</p>}
            {np.mode === "buy" &&
              (() => {
                const close = placeClosing(np, profile.province);
                return close.region ? <p className="muted" data-testid="stack-place-closing">{fill(st.placeClosing, { amount: money(close.cashAtClosing) })}</p> : null;
              })()}
            {move && <p className="muted">{fill(st.placeMove, { saved: money(move.saved), target: money(move.target) })}</p>}
            <Link href="/tools/new-place">{st.placeOpen}</Link>
          </>
        );
      }
    }
  };

  const openId = openStack && shown.includes(openStack) ? openStack : shown[0];
  return (
    <div>
      {/* Right after setup: the quick tour first, then the goal questions (setup part 2). With no Budget stack on
          Home, the tour leaves out its Budget tip and counts 1 of 3. */}
      <Tour t={t} budget={shown.includes("budget")} />
      <GoalsIntro t={t} locale={locale} place="home" />
      <section aria-labelledby="stacks-heading">
        <h2 id="stacks-heading" className="visually-hidden">{st.label}</h2>
        <p className="muted stacks-hint">{st.swipeHint}</p>
        {/* The quick tour's first two tips light up the first stack and the Budget stack in here (components/Tour.tsx). */}
        <div data-tour="stacks" className="stacks-area" data-syncing={pulling ? "true" : undefined}>
        {/* Shown only on an iPad held sideways (globals.css, the wide-touch media query): the list of stacks. */}
        <ul className="stacks-index" aria-label={st.pick}>
          {shown.map((id) => (
            <li key={id}>
              <button type="button" aria-pressed={id === openId} aria-controls={`stack-${id}`} onClick={() => setOpenStack(id)}>
                <RichText text={st.names[id]} />
              </button>
            </li>
          ))}
        </ul>
        <div className="stacks-nav">
          <span className="stacks-layers" aria-hidden="true">
            {shown.map((id, i) => (
              <span key={id} className={i === current ? "on" : undefined} />
            ))}
          </span>
          <span className="muted stacks-pos" aria-live="polite" aria-atomic="true">{st.position.replace("{n}", String(Math.min(current, shown.length - 1) + 1)).replace("{total}", String(shown.length))}</span>
          <button type="button" className="btn secondary btn-small" onClick={() => slide(-1)} aria-label={st.prev}><Icon name="arrow-left" /></button>
          <button type="button" className="btn secondary btn-small" onClick={() => slide(1)} aria-label={st.next}><Icon name="arrow-right" /></button>
        </div>
        <div className="stacks" ref={rowRef} onScroll={onRowScroll} onClickCapture={growIntoPage} role="region" aria-label={st.label} tabIndex={0}>
          {shown.map((id) => {
            const pinned = profile.stacks.pinned === id;
            const pop = pinned && justPinned === id;
            return (
              <Card key={id} id={`stack-${id}`} className="stack" data-stack={id} data-open={id === openId ? "true" : undefined}>
                {/* Pin a stack to the front (transitions doc, row 18): the pin fills in and settles once. */}
                <button
                  type="button"
                  className="pin-button"
                  aria-pressed={pinned}
                  aria-label={`${st.pin}: ${plain(st.names[id])}`}
                  title={st.pin}
                  data-pop={pop ? "true" : undefined}
                  onClick={(e) => {
                    if (!pinned) flyToHome(e.currentTarget);
                    setJustPinned(pinned ? null : id);
                    setStacks(pinStack({ ...profile.stacks, order: shown, custom: true }, shown, id));
                  }}
                >
                  <Icon name="pin" />
                </button>
                {stack(id)}
              </Card>
            );
          })}
        </div>
        </div>
        {suggestions.length > 0 && (
          <p className="muted">
            <RichText text={st.suggested} />{" "}
            {suggestions.map((id) => (
              <span key={id} className="suggest">
                <button
                  type="button"
                  className="btn secondary btn-small"
                  onClick={(e) => {
                    flyToHome(e.currentTarget);
                    setStacks(addStack(profile.stacks, shown, id));
                  }}
                >
                  <RichText text={fill(st.add, { name: st.names[id] })} />
                </button>{" "}
                <button type="button" className="btn secondary btn-small" aria-label={`${st.notNow}: ${plain(st.names[id])}`} onClick={() => setStacks(snoozeStack({ ...profile.stacks, order: shown, custom: true }, id, today))}>
                  {st.notNow}
                </button>
              </span>
            ))}
          </p>
        )}
        <details className="add-menu" ref={addMenu} onToggle={(e) => setAddOpen(e.currentTarget.open)}>
          {/* The add-a-stack button: its plus turns into a close mark and the menu grows from it (transitions doc, row 5, plain). */}
          <summary className="btn secondary btn-small btn-icon">
            <Icon name="plus" className="add-plus" />
            {st.arrange}
          </summary>
          <div className="add-menu-body">
          <p className="muted">{st.arrangeHint}</p>
          <p>
            {st.presets}:{" "}
            <button type="button" className="btn secondary btn-small" onClick={() => setStacks(applyPreset(profile.stacks, "budgeting"))}>{st.presetBudgeting}</button>{" "}
            <button type="button" className="btn secondary btn-small" onClick={() => setStacks(applyPreset(profile.stacks, "everything"))}>{st.presetEverything}</button>
          </p>
          <ul className="list">
            {[...shown, ...STACK_IDS.filter((id) => !shown.includes(id))].map((id) => {
              const on = shown.includes(id);
              const i = shown.indexOf(id);
              return (
                <li key={id} data-stack={id} className={dragging === id ? "dragging" : undefined}>
                  {on && (
                    <span
                      className="drag-handle"
                      aria-hidden="true"
                      title={st.drag}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setDragging(id);
                      }}
                      onPointerMove={(e) => {
                        if (dragging !== id) return;
                        const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-stack]")?.dataset.stack;
                        const to = shown.indexOf(over as StackId);
                        if (to >= 0 && over !== id) setStacks(moveStackTo(profile.stacks, shown, id, to));
                      }}
                      onPointerUp={() => setDragging(null)}
                      onPointerCancel={() => setDragging(null)}
                    >
                      <Icon name="grip" />
                    </span>
                  )}
                  <label className="inline">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={(e) => {
                        if (!on) flyToHome(e.currentTarget.closest("label"));
                        setStacks(on ? removeStack(profile.stacks, shown, id) : addStack(profile.stacks, shown, id));
                      }}
                    />
                    <RichText text={st.names[id]} />
                  </label>
                  {on && (
                    <span>
                      <button type="button" className="btn secondary" disabled={i === 0} aria-label={`${st.up}: ${plain(st.names[id])}`} onClick={() => setStacks(moveStack(profile.stacks, shown, id, -1))}><Icon name="arrow-up" /></button>{" "}
                      <button type="button" className="btn secondary" disabled={i === shown.length - 1} aria-label={`${st.down}: ${plain(st.names[id])}`} onClick={() => setStacks(moveStack(profile.stacks, shown, id, 1))}><Icon name="arrow-down" /></button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          {profile.stacks.custom && <button type="button" className="btn secondary" onClick={() => setStacks(resetStacks())}>{st.reset}</button>}
          </div>
        </details>
      </section>

      <section id="slips">
        <h2>{fill(t.slips.title, { year: String(CURRENT_TAX_YEAR) })}</h2>
        {dash.slips.length === 0 ? (
          <p className="muted">{t.slips.none}</p>
        ) : (
          <>
            <p className="muted">{fill(t.slips.intro, { year: String(CURRENT_TAX_YEAR) })}</p>
            <ul className="list">
              {dash.slips.map((s) => (
                <li key={s.id}>
                  <span>{t.slips.names[s.id]}</span>
                  <span>
                    {s.dueOn ? fill(t.slips.due, { date: dateName(s.dueOn) }) : t.slips.noDate}
                    {s.sourceUrl && <> <a href={s.sourceUrl} rel="noopener noreferrer" target="_blank">{t.check.source}</a></>}
                  </span>
                </li>
              ))}
            </ul>
            <p className="muted">{fill(t.slips.sources, { date: dateName(SLIPS_CHECKED_ON) })}</p>
          </>
        )}
      </section>

      <section>
        <h2>{d.agendaTitle}</h2>
        {dash.agenda.length === 0 ? (
          <p className="muted">{d.agendaNone}</p>
        ) : (
          <ul className="list">
            {dash.agenda.map((a) => (
              <li key={`${a.kind}-${a.name}-${a.card ?? ""}-${a.date}`}>
                <span>
                  {humanDate(a.date, locale)}: <Link href={a.href}>{agendaLabel(a)}</Link>
                </span>
                {a.amount > 0 && <strong>{money(a.amount)}</strong>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {steps.length > 0 && (
        <section>
          <h2>{d.nextSteps}</h2>
          <ul>
            {steps.map((s) => (
              <li key={s.label}><Link href={s.href}>{s.label}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
