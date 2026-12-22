"use client";

import { Card } from "@/components/Card";
import { humanDate } from "@/lib/ui/dates";
import { useCallback, useMemo, useRef, useState } from "react";
import { useMasked } from "@/lib/ui/HideAmounts";
import { CopyButton } from "@/components/CopyButton";
import { TableScroll } from "@/components/TableScroll";
import { UndoToast } from "@/components/UndoToast";
import Link from "next/link";
import { RichText } from "@/components/RichText";
import { Figure } from "@/components/Figure";
import { DERIVED } from "@/lib/profile/source";
import { formatMoney, typedAmount } from "@/lib/ui/money";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { SPEND_CATEGORIES } from "@/lib/cards/engine";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { useMyShared } from "@/lib/household/SharedProvider";
import { withShared } from "@/lib/household/schema";
import { PROVINCES, PROVINCE_CODES, isProvinceCode } from "@/lib/tax/provinces";
import { addMonths, buildPlan, checkInQuestions, dayOf, hasPay, isoOf, PAYDAYS_PER_YEAR, todayIso } from "@/lib/budget/engine";
import { statementDates, UTILIZATION_SOURCE } from "@/lib/credit/engine";
import { INSTALMENT_SOURCE, unevenIncome } from "@/lib/budget/uneven";
import { CheckIns } from "./CheckIns";
import { Goals } from "./Goals";
import { takeHome } from "@/lib/budget/takehome";
import { splitPaycheque } from "@/lib/budget/split";
import { PAYCHEQUE_PERKS, paychequePerks, type PerkId } from "@/lib/cash/engine";

const PAYCHEQUE_BANK = Object.fromEntries(PAYCHEQUE_PERKS.map((p) => [p.id, p.bank])) as Record<PerkId, string>;
import {
  BILL_EVERY,
  MAX_ITEMS,
  PAY_FREQUENCIES,
  PLANNED_KINDS,
  SPLIT_TARGETS,
  type SplitTarget,
  newId,
  type Bill,
  type BillEvery,
  type Budget,
  type PayFrequency,
  type Planned,
  type PlannedKind,
} from "@/lib/budget/schema";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function LivingBudget({ t, locale }: { t: Dictionary; locale: Locale }) {
  const b = t.budget;
  const { profile, ready, update } = useProfile();
  const { province, income, spend, budget, tfsaRoom, rrspRoom, fhsaRoom, debts, goals } = profile;
  const debtTotal = useMemo(() => debts.reduce((s, d) => s + d.balance, 0), [debts]);
  const { mine: shared } = useMyShared();
  // Plans include the person's share of a shared budget; the lists below edit only their own items.
  const planBudget = useMemo(() => withShared(budget, shared), [budget, shared]);
  const today = useMemo(() => todayIso(), []);
  const plan = useMemo(() => buildPlan({ province, income, spend, budget: planBudget, goals }, today), [province, income, spend, planBudget, goals, today]);
  // Card statement dates in the same 60 days as the list of what's due (idea 20).
  const statements = useMemo(() => statementDates(debts, today, isoOf(dayOf(today) + 60)), [debts, today]);
  const soon = useMemo(
    () =>
      [...plan.comingUp.map((o) => ({ date: o.date, o, card: 0 })), ...statements.map((st) => ({ date: st.date, o: null, card: st.card }))].sort((x, y) =>
        x.date < y.date ? -1 : x.date > y.date ? 1 : 0,
      ),
    [plan.comingUp, statements],
  );
  const pay = useMemo(() => takeHome(province, income), [province, income]);
  const questions = useMemo(() => checkInQuestions(budget, today), [budget, today]);
  const paid = hasPay(income, budget);
  const uneven = useMemo(() => unevenIncome(province, income, budget.selfEmployedNet), [province, income, budget.selfEmployedNet]);
  const [selfEmployed, setSelfEmployed] = useState(budget.selfEmployedNet > 0);
  const perks = useMemo(() => paychequePerks(plan.payPerPayday * PAYDAYS_PER_YEAR[budget.payFrequency] / 12), [plan.payPerPayday, budget.payFrequency]);
  const split = useMemo(() => splitPaycheque(plan, planBudget, spend, { tfsa: tfsaRoom, rrsp: rrspRoom, fhsa: fhsaRoom, debt: debtTotal }), [plan, planBudget, spend, tfsaRoom, rrspRoom, fhsaRoom, debtTotal]);

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((n: number) => formatMoney(n, locale));
  // The summary tiles' figures, each with where it came from (components/Figure.tsx).
  const fig = { locale, labels: t.figure, source: DERIVED, size: "tile" as const };
  const signed = useMasked((n: number) => formatMoney(n, locale, { signed: true }));
  const monthName = (m: string) =>
    new Intl.DateTimeFormat(fmt, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`));
  // Human dates (design system check 16): "Dec 21" in a sentence, "Today" or "Tomorrow" at the start of a coming-up line.
  const dateName = (d: string) => humanDate(d, locale, { relative: false });
  const dateLong = (d: string) => humanDate(d, locale, { relative: false, withYear: true });
  const pct = (n: number) => new Intl.NumberFormat(fmt, { style: "percent", maximumFractionDigits: 0 }).format(n);
  // Typed numbers are capped, so 50 pasted digits never reach a figure (docs/RESILIENCE.md case 13).
  const num = typedAmount;

  const setBudget = (change: Partial<Budget>) => update({ budget: { ...budget, ...change } });
  const setBill = (id: string, change: Partial<Bill>) => setBudget({ bills: budget.bills.map((x) => (x.id === id ? { ...x, ...change } : x)) });
  const setPlanned = (id: string, change: Partial<Planned>) => setBudget({ planned: budget.planned.map((x) => (x.id === id ? { ...x, ...change } : x)) });
  // Undo after a removal: put the item back where it was in the list as it is now.
  const budgetRef = useRef(budget);
  budgetRef.current = budget;
  const goalsRef = useRef(goals);
  goalsRef.current = goals;
  const [removed, setRemoved] = useState<{ name: string; undo: () => void } | null>(null);
  const clearRemoved = useCallback(() => setRemoved(null), []);
  const removeFrom = <K extends "bills" | "planned" | "changes">(key: K, id: string, name: string) => {
    const list = budget[key] as Array<{ id: string }>;
    const index = list.findIndex((x) => x.id === id);
    if (index < 0) return;
    const item = list[index];
    setBudget({ [key]: list.filter((x) => x.id !== id) } as Partial<typeof budget>);
    setRemoved({
      name,
      undo: () => {
        const now = budgetRef.current[key] as Array<{ id: string }>;
        if (now.some((x) => x.id === id)) return;
        setBudget({ [key]: [...now.slice(0, index), item, ...now.slice(index)] } as Partial<typeof budget>);
      },
    });
  };

  const freqLabel: Record<PayFrequency, string> = { weekly: b.freqWeekly, biweekly: b.freqBiweekly, semimonthly: b.freqSemimonthly, monthly: b.freqMonthly };
  const everyLabel: Record<BillEvery, string> = { week: b.everyWeek, "2weeks": b.every2weeks, month: b.everyMonth, quarter: b.everyQuarter, year: b.everyYear };
  const lineLabel: Record<string, string> = { bills: b.splitBills, comingUp: b.splitComingUp, goals: b.splitGoals, everyday: b.splitEveryday };
  const restLabel: Record<SplitTarget, string> = { chequing: b.splitRestChequing, tfsa: b.splitRestTfsa, rrsp: b.splitRestRrsp, fhsa: b.splitRestFhsa, debt: b.splitRestDebt };
  const splitTargetLabel: Record<SplitTarget, string> = { chequing: b.splitToChequing, tfsa: t.room.tfsaTitle, rrsp: t.room.rrspTitle, fhsa: t.room.fhsaTitle, debt: b.splitToDebt };
  const kindLabel: Record<PlannedKind, string> = { gift: b.kindGift, birthday: b.kindBirthday, trip: b.kindTrip, outing: b.kindOuting, other: b.kindOther };
  const monthOptions = Array.from({ length: 24 }, (_, i) => addMonths(today.slice(0, 7), i));
  const monthNames = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(fmt, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2027, i, 1))));

  const [changeTarget, setChangeTarget] = useState("salary");
  const [changeAmount, setChangeAmount] = useState("");
  const [changeFrom, setChangeFrom] = useState(addMonths(today.slice(0, 7), 1));

  const addChange = () => {
    const amount = num(changeAmount);
    if (!amount || budget.changes.length >= MAX_ITEMS) return;
    const others = budget.changes.filter((c) => !(c.target === changeTarget && c.from === changeFrom));
    setBudget({ changes: [...others, { id: newId(), target: changeTarget, from: changeFrom, amount }] });
    setChangeAmount("");
  };

  const thisMonth = plan.months[0];
  const everydayTotal = thisMonth?.everyday ?? 0;
  const pensionPlan = PROVINCES[province].pensionPlan === "QPP" ? "QPP" : "CPP";

  return (
    <div>
      <p className="muted"><RichText text={t.profile.sharedNote} /> <Link href="/profile">{t.profile.linkShort}</Link></p>

      <section className="results space-below">
        {!ready ? null : !paid ? (
          <p className="notice"><RichText text={b.needSalary} /></p>
        ) : (
          <>
            <Card size="sm">
              <div className="label">{fill(b.summaryPayMonth, { amount: money(thisMonth.pay) })}</div>
              <Figure {...fig} amount={plan.payPerPayday} line={b.summaryPay} />
            </Card>
            <Card size="sm">
              <div className="label">{b.plannedHeading}</div>
              {plan.setAsidePerPayday > 0 && plan.nextPayday ? (
                <Figure {...fig} amount={plan.setAsidePerPayday} line={b.summarySetAside} vars={{ date: dateName(plan.nextPayday) }} />
              ) : (
                <div className="value small">{b.summarySetAsideNone}</div>
              )}
            </Card>
            <Card size="sm">
              <div className="label">{monthName(thisMonth.month)}</div>
              <Figure {...fig} amount={Math.abs(thisMonth.leftOver)} line={thisMonth.leftOver < 0 ? b.summaryShort : b.summaryLeft} owed={thisMonth.leftOver < 0} live />
            </Card>
          </>
        )}
      </section>

      {ready && (
        <CheckIns
          t={t}
          questions={questions}
          budget={budget}
          today={today}
          setBudget={(next) => update({ budget: next })}
          money={money}
          dateName={dateName}
        />
      )}

      {ready && (
        <Goals
          t={t}
          locale={locale}
          today={today}
          plan={plan}
          paid={paid}
          goals={goals}
          setGoals={(next) => update({ goals: next })}
          onRemove={(goal) => {
            const index = goals.findIndex((x) => x.id === goal.id);
            setRemoved({
              name: goal.name,
              undo: () => {
                const now = goalsRef.current;
                if (now.some((x) => x.id === goal.id)) return;
                update({ goals: [...now.slice(0, index), goal, ...now.slice(index)] });
              },
            });
          }}
        />
      )}

      {ready && paid && (
        <Card as="section" className="space-below">
          <h2 className="flush-top">{b.splitHeading}</h2>
          <p className="muted"><RichText text={fill(b.splitIntro, { pay: money(split.pay) })} /></p>
          <ul className="list">
            {split.lines.map((l) => (
              <li key={l.id}>
                <span>{l.id === "rest" ? restLabel[split.restTo] : lineLabel[l.id]}</span>
                <strong className={l.amount < 0 ? "error" : undefined}>{money(Math.max(0, l.amount))}</strong>
              </li>
            ))}
          </ul>
          {split.short && <p className="error">{fill(b.splitShort, { amount: money(-(split.lines.find((l) => l.id === "rest")?.amount ?? 0)) })}</p>}
          {split.paydaysOfRoom != null && <p className="muted">{fill(split.restTo === "debt" ? b.splitDebtPaid : b.splitRoom, { count: String(split.paydaysOfRoom) })}</p>}
          <p>
            <CopyButton
              label={b.splitCopy}
              doneLabel={b.splitCopied}
              text={split.lines
                .map((l) => `${l.id === "rest" ? restLabel[split.restTo] : lineLabel[l.id]}: ${formatMoney(Math.max(0, l.amount), locale)}`)
                .join("\n")}
            />
          </p>
          <label className="field-short">
            {b.splitTo}
            <select value={budget.splitTo} onChange={(e) => setBudget({ splitTo: e.target.value as SplitTarget })}>
              {SPLIT_TARGETS.map((x) => (
                <option key={x} value={x}>{splitTargetLabel[x]}</option>
              ))}
            </select>
          </label>
          {split.nextPayday && <p className="muted">{fill(b.splitNote, { date: dateName(split.nextPayday) })}</p>}
          {perks.monthlyPay > 0 && (
            <>
              <h3>{t.cash.perksHeading}</h3>
              <p className="muted">{fill(t.cash.perksIntro, { pay: money(perks.monthlyPay) })}</p>
              <ul>
                {perks.perks.map((p) => (
                  <li key={p.perk.id}>
                    {fill(t.cash.perkNames[p.perk.id], { deposit: money(p.perk.monthlyDeposit) })}.{" "}
                    {p.reaches ? t.cash.perkReaches : fill(t.cash.perkShort, { amount: money(p.short) })}{" "}
                    <a href={p.perk.sourceUrl} rel="noopener noreferrer" target="_blank">{t.cash.source}</a>
                  </li>
                ))}
              </ul>
              {perks.together.length > 1 && (
                <p>{fill(t.cash.perkTogether, { perks: perks.together.map((id) => PAYCHEQUE_BANK[id]).join(locale === "fr" ? " et " : " and ") })}</p>
              )}
              <p className="muted"><RichText text={fill(t.cash.perksNote, { date: dateLong(PAYCHEQUE_PERKS[0].checkedOn) })} /></p>
            </>
          )}
        </Card>
      )}

      <fieldset>
        <legend>{b.payHeading}</legend>
        <div className="form-grid">
          <label>
            {b.province}
            <select value={province} onChange={(e) => isProvinceCode(e.target.value) && update({ province: e.target.value })}>
              {PROVINCE_CODES.map((code) => (
                <option key={code} value={code}>{PROVINCES[code].name}</option>
              ))}
            </select>
          </label>
          <label>
            {b.salary}
            <input type="number" inputMode="decimal" min={0} step={1000} value={income || ""} onChange={(e) => update({ income: num(e.target.value) })} />
          </label>
          <label>
            {b.frequency}
            <select value={budget.payFrequency} onChange={(e) => setBudget({ payFrequency: e.target.value as PayFrequency })}>
              {PAY_FREQUENCIES.map((f) => (
                <option key={f} value={f}>{freqLabel[f]}</option>
              ))}
            </select>
          </label>
          <label>
            {b.nextPayday}
            <input type="date" value={budget.nextPayday} aria-describedby="payday-hint" onChange={(e) => (e.target.value === "" || ISO_DATE.test(e.target.value)) && setBudget({ nextPayday: e.target.value })} />
            <span id="payday-hint" className="muted">{b.nextPaydayHint}</span>
          </label>
          <label>
            {b.otherDeductions}
            <input type="number" inputMode="decimal" min={0} step={10} aria-describedby="other-hint" value={budget.otherDeductions || ""} onChange={(e) => setBudget({ otherDeductions: num(e.target.value) })} />
            <span id="other-hint" className="muted">{b.otherDeductionsHint}</span>
          </label>
        </div>
        {income > 0 && (
          <details>
            <summary><RichText text={b.payMath} /></summary>
            <ul>
              <li>{fill(b.mathSalary, { amount: money(pay.salary) })}</li>
              <li>{fill(b.mathTax, { amount: money(pay.incomeTax) })}</li>
              <li>{fill(b.mathPension, { plan: pensionPlan, amount: money(pay.pension) })}</li>
              {pay.pension2 > 0 && <li>{fill(b.mathPension2, { plan: pensionPlan, amount: money(pay.pension2) })}</li>}
              <li>{fill(b.mathEi, { amount: money(pay.ei) })}</li>
              {pay.qpip > 0 && <li>{fill(b.mathQpip, { amount: money(pay.qpip) })}</li>}
              {budget.otherDeductions > 0 && <li>{fill(b.mathOther, { amount: money(budget.otherDeductions * 12) })}</li>}
              <li><strong>{fill(b.mathNet, { amount: money(Math.max(0, pay.net - budget.otherDeductions * 12)) })}</strong></li>
            </ul>
            <p className="muted">{b.mathSource}</p>
          </details>
        )}
        <label className="checkbox">
          <input
            type="checkbox"
            checked={selfEmployed}
            onChange={(e) => {
              setSelfEmployed(e.target.checked);
              if (!e.target.checked) setBudget({ selfEmployedNet: 0 });
            }}
          />{" "}
          {b.selfEmployed}
        </label>
        {selfEmployed && (
          <div>
            <label>
              {b.selfEmployedNet}
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step={1000}
                aria-describedby="se-hint"
                value={budget.selfEmployedNet || ""}
                onChange={(e) => setBudget({ selfEmployedNet: num(e.target.value) })}
              />
              <span id="se-hint" className="muted"><RichText text={b.selfEmployedHint} /></span>
            </label>
            {uneven.yearlyNet > 0 && (
              <ul>
                <li><strong>{fill(b.seSetAside, { share: pct(uneven.setAsideShare), amount: money(uneven.owing) })}</strong></li>
                <li>{fill(b.seSteady, { amount: money(uneven.steadyMonthly) })}</li>
                <li>{b.seUneven}</li>
                {uneven.instalmentsLikely && (
                  <li>
                    {b.seInstalments}{" "}
                    <a href={INSTALMENT_SOURCE} rel="noopener noreferrer" target="_blank">{b.seInstalmentsLink}</a>
                  </li>
                )}
              </ul>
            )}
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend>{b.regularHeading}</legend>
        <p className="muted">{b.regularHint}</p>
        {budget.bills.length === 0 && <p className="empty-state">{b.billsEmpty}</p>}
        {budget.bills.map((bill) => (
          <div key={bill.id} className="form-grid row-divider">
            <label>
              {b.name}
              <input type="text" maxLength={60} value={bill.name} onChange={(e) => setBill(bill.id, { name: e.target.value })} />
            </label>
            <label>
              {b.amount}
              <input type="number" inputMode="decimal" min={0} step={1} value={bill.amount || ""} onChange={(e) => setBill(bill.id, { amount: num(e.target.value) })} />
            </label>
            <label>
              {b.every}
              <select value={bill.every} onChange={(e) => setBill(bill.id, { every: e.target.value as BillEvery })}>
                {BILL_EVERY.map((x) => (
                  <option key={x} value={x}>{everyLabel[x]}</option>
                ))}
              </select>
            </label>
            {(bill.every === "quarter" || bill.every === "year") && (
              <label>
                {b.month}
                <select value={bill.month} onChange={(e) => setBill(bill.id, { month: Number(e.target.value) })}>
                  {monthNames.map((m, i) => (
                    <option key={m} value={i + 1}>{m}</option>
                  ))}
                </select>
              </label>
            )}
            {bill.every !== "week" && bill.every !== "2weeks" && (
              <label>
                {b.day}
                <input type="number" min={1} max={31} step={1} value={bill.day} onChange={(e) => setBill(bill.id, { day: num(e.target.value) || 1 })} />
              </label>
            )}
            <div className="self-end">
              <button type="button" className="btn secondary" onClick={() => removeFrom("bills", bill.id, bill.name)} aria-label={`${b.remove}: ${bill.name}`}>
                {b.remove}
              </button>
            </div>
          </div>
        ))}
        {budget.bills.length < MAX_ITEMS && (
          <button
            type="button"
            className="btn secondary"
            onClick={() => setBudget({ bills: [...budget.bills, { id: newId(), name: b.newCostName, amount: 0, every: "month", day: 1, month: Number(today.slice(5, 7)) }] })}
          >
            {b.addCost}
          </button>
        )}
      </fieldset>

      <p className="muted">
        {shared ? (
          <>
            {fill(t.shared.yourShareLine, { amount: money(shared.monthly), share: pct(shared.fraction), count: String(shared.bills.length + shared.planned.length) })}{" "}
            <Link href="/budget/shared">{t.shared.open}</Link>
          </>
        ) : (
          <Link href="/budget/shared">{t.shared.invitePrompt}</Link>
        )}
      </p>

      <fieldset>
        <legend>{b.everydayHeading}</legend>
        <p>
          {everydayTotal > 0 ? <RichText text={fill(b.everydayLine, { amount: money(everydayTotal) })} /> : b.everydayNone}{" "}
          <Link href="/budget/statement">{b.everydayFromStatement}</Link>
        </p>
        <details>
          <summary>{b.everydayEdit}</summary>
          <div className="form-grid">
            {SPEND_CATEGORIES.map((c) => (
              <label key={c}>
                {t.cards.categories[c]}
                <input type="number" inputMode="decimal" min={0} step={10} value={spend[c] || ""} onChange={(e) => update({ spend: { ...spend, [c]: num(e.target.value) } })} />
              </label>
            ))}
          </div>
        </details>
      </fieldset>

      <fieldset>
        <legend>{b.plannedHeading}</legend>
        <p className="muted"><RichText text={b.plannedHint} /></p>
        {budget.planned.length === 0 && <p className="empty-state"><RichText text={b.plannedEmpty} /></p>}
        {budget.planned.map((p) => (
          <div key={p.id} className="form-grid row-divider">
            <label>
              {b.name}
              <input type="text" maxLength={60} value={p.name} onChange={(e) => setPlanned(p.id, { name: e.target.value })} />
            </label>
            <label>
              {b.amount}
              <input type="number" inputMode="decimal" min={0} step={10} value={p.amount || ""} onChange={(e) => setPlanned(p.id, { amount: num(e.target.value) })} />
            </label>
            <label>
              {b.date}
              <input type="date" value={p.date} onChange={(e) => ISO_DATE.test(e.target.value) && setPlanned(p.id, { date: e.target.value })} />
            </label>
            <label>
              {b.kind}
              <select value={p.kind} onChange={(e) => setPlanned(p.id, { kind: e.target.value as PlannedKind })}>
                {PLANNED_KINDS.map((k) => (
                  <option key={k} value={k}>{kindLabel[k]}</option>
                ))}
              </select>
            </label>
            <label className="checkbox">
              <input type="checkbox" checked={p.yearly} onChange={(e) => setPlanned(p.id, { yearly: e.target.checked })} />
              {b.yearly}
            </label>
            <div className="self-end">
              <button type="button" className="btn secondary" onClick={() => removeFrom("planned", p.id, p.name)} aria-label={`${b.remove}: ${p.name}`}>
                {b.remove}
              </button>
            </div>
          </div>
        ))}
        {budget.planned.length < MAX_ITEMS && (
          <button
            type="button"
            className="btn secondary"
            onClick={() => setBudget({ planned: [...budget.planned, { id: newId(), name: b.newPlannedName, amount: 0, date: addMonths(today.slice(0, 7), 2) + "-01", yearly: false, kind: "gift" }] })}
          >
            {b.addPlanned}
          </button>
        )}

        <h2 className="minor" id="coming-up">{b.soonHeading}</h2>
        {soon.length === 0 ? (
          <p className="muted">{b.soonNone}</p>
        ) : (
          <ul className="list">
            {soon.map(({ o, card, date }) =>
              o ? (
                <li key={`${o.source}-${o.id}-${o.date}`}>
                  <span>
                    {humanDate(o.date, locale)}: {o.name}
                    {o.short && <span className="muted"> ({b.soonShort})</span>}
                  </span>
                  <strong>{money(o.amount)}</strong>
                </li>
              ) : (
                <li key={`statement-${card}-${date}`}>
                  <span>{humanDate(date, locale)}: {fill(b.soonStatement, { n: String(card) })}</span>
                </li>
              ),
            )}
          </ul>
        )}
        {statements.length > 0 && (
          <p className="muted">
            {b.soonStatementNote}{" "}
            <a href={UTILIZATION_SOURCE} target="_blank" rel="noopener noreferrer">{t.credit.source}</a>{" "}
            <Link href="/tools/credit-score">{t.stacks.creditOpen}</Link>
          </p>
        )}
      </fieldset>

      <fieldset>
        <legend>{b.changeHeading}</legend>
        <p className="muted">{b.changeHint}</p>
        <div className="form-grid">
          <label>
            {b.changeWhat}
            <select value={changeTarget} onChange={(e) => setChangeTarget(e.target.value)}>
              <option value="salary">{b.changeSalary}</option>
              {budget.bills.map((bill) => (
                <option key={bill.id} value={bill.id}>{bill.name}</option>
              ))}
            </select>
          </label>
          <label>
            {b.changeAmount}
            <input type="number" inputMode="decimal" min={0} step={1} value={changeAmount} onChange={(e) => setChangeAmount(e.target.value)} />
          </label>
          <label>
            {b.changeFrom}
            <select value={changeFrom} onChange={(e) => setChangeFrom(e.target.value)}>
              {monthOptions.map((m) => (
                <option key={m} value={m}>{monthName(m)}</option>
              ))}
            </select>
          </label>
          <div className="self-end">
            <button type="button" className="btn" onClick={addChange} disabled={!num(changeAmount)}>{b.addChange}</button>
          </div>
        </div>

        {plan.changes.length > 0 && (
          <>
            <h2 className="minor">{b.changesHeading}</h2>
            <ul className="list">
              {plan.changes.map((c) => (
                <li key={c.id}>
                  <span>
                    {c.target === "salary"
                      ? fill(b.changeLineSalary, { month: monthName(c.from), before: money(c.before), after: money(c.after), effect: signed(c.monthlyEffect) })
                      : fill(b.changeLineCost, { month: monthName(c.from), name: c.name, before: money(c.before), after: money(c.after), effect: signed(c.monthlyEffect) })}
                  </span>
                  <button type="button" className="link-button in-page" onClick={() => removeFrom("changes", c.id, c.target === "salary" ? b.changeSalary : c.name)} aria-label={`${b.remove}: ${c.target === "salary" ? b.changeSalary : c.name}, ${monthName(c.from)}`}>
                    {b.remove}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </fieldset>

      {paid && (
        <section>
          <h2>{b.monthsHeading}</h2>
          <TableScroll label={b.monthsHeading}>
            <table className="months">
              <thead>
                <tr>
                  <th scope="col">{b.colMonth}</th>
                  <th scope="col">{b.colPay}</th>
                  <th scope="col">{b.colRegular}</th>
                  <th scope="col">{b.colEveryday}</th>
                  <th scope="col">{b.colSetAside}</th>
                  {goals.length > 0 && <th scope="col">{b.colGoals}</th>}
                  <th scope="col">{b.colLeft}</th>
                </tr>
              </thead>
              <tbody>
                {plan.months.map((m) => (
                  <tr key={m.month}>
                    <th scope="row">
                      {monthName(m.month)}
                      {m.due.length > 0 && (
                        <div className="muted footnote">
                          {fill(b.dueThisMonth, { items: m.due.map((o) => `${o.name} ${money(o.amount)}`).join(", ") })}
                        </div>
                      )}
                    </th>
                    <td className="num">{money(m.pay)}</td>
                    <td className="num">{money(m.regular)}</td>
                    <td className="num">{money(m.everyday)}</td>
                    <td className="num">{money(m.setAside)}</td>
                    {goals.length > 0 && <td className="num">{money(m.goals)}</td>}
                    <td className={m.leftOver < 0 ? "num error" : "num"}>{signed(m.leftOver)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
          <p className="muted">{b.monthsNote}</p>
        </section>
      )}
      {removed && <UndoToast message={fill(b.removedLine, { name: removed.name })} undoLabel={b.undo} onUndo={removed.undo} onDone={clearRemoved} />}
    </div>
  );
}
