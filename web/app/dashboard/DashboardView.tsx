"use client";

import { RATE_CHANGE, rateChangeCost } from "@/lib/rates/prime";
import { useMasked } from "@/lib/ui/HideAmounts";
import { useMemo } from "react";
import Link from "next/link";
import { RichText } from "@/components/RichText";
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
import { withShared } from "@/lib/household/schema";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

export function DashboardView({ t, locale, cards }: { t: Dictionary; locale: Locale; cards: LoadedCard[] }) {
  const d = t.dash;
  const { profile, ready } = useProfile();
  const today = useMemo(() => todayIso(), []);
  const { mine: shared } = useMyShared();
  const dash = useMemo(() => buildDashboard({ ...profile, budget: withShared(profile.budget, shared) }, cards, today), [profile, shared, cards, today]);

  const next = useMemo(() => compareForProfile(profile), [profile]);
  const worth = useMemo(() => netWorth(profile.assets, profile.debts), [profile.assets, profile.debts]);
  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const pct = (n: number) => new Intl.NumberFormat(fmt, { style: "percent", maximumFractionDigits: 2 }).format(n / 100);
  const money = useMasked((n: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const dateName = (s: string) => new Intl.DateTimeFormat(fmt, { month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${s}T00:00:00Z`));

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
    if (a.kind === "slips") return fill(t.slips.agenda, { slips: (a.slips ?? []).map((id) => SLIP_SHORT[id]).join(", ") });
    return a.name;
  };
  const steps = [
    dash.missing.income && { href: "/check", label: d.stepIncome },
    dash.missing.spend && { href: "/check", label: d.stepSpend },
    dash.missing.budget && { href: "/budget", label: d.stepBudget },
    dash.missing.room && { href: "/tools/savings-room", label: d.stepRoom },
  ].filter(Boolean) as { href: string; label: string }[];

  return (
    <div>
      <section className="cards" aria-live="polite">
        <div className="card">
          <h3><RichText text={d.foundTitle} /></h3>
          {dash.check.total > 0 ? (
            <>
              <p className="stat-value">{fill(d.foundLine, { amount: money(dash.check.total) })}</p>
              <p className="muted">{fill(d.foundParts, { cards: money(cardsPart.amount), rrsp: money(rrspPart.amount) })}</p>
            </>
          ) : (
            <p className="muted">{d.foundNone}</p>
          )}
          <Link href="/check">{d.foundOpen}</Link>
        </div>

        <div className="card">
          <h3>{d.payTitle}</h3>
          {dash.plan ? (
            <p className="stat-value">{fill(d.payLine, { amount: money(dash.plan.payPerPayday) })}</p>
          ) : profile.income > 0 || profile.budget.selfEmployedNet > 0 ? (
            <p className="muted"><RichText text={d.budgetNone} /></p>
          ) : (
            <p className="muted">{d.payNone}</p>
          )}
          {thisMonth && (
            <>
              <h3>{d.monthTitle}</h3>
              <p className={thisMonth.leftOver < 0 ? "error" : undefined}>
                {thisMonth.leftOver < 0 ? fill(d.shortLine, { amount: money(-thisMonth.leftOver) }) : fill(d.leftLine, { amount: money(thisMonth.leftOver) })}
              </p>
              {dash.plan && dash.plan.setAsidePerPayday > 0 && dash.plan.nextPayday && (
                <p>{fill(d.setAsideLine, { amount: money(dash.plan.setAsidePerPayday), date: dateName(dash.plan.nextPayday) })}</p>
              )}
            </>
          )}
          <Link href="/budget">{d.budgetOpen}</Link>
        </div>

        <div className="card">
          <h3>{d.roomTitle}</h3>
          {dash.missing.room ? (
            <p className="muted">{d.roomNone}</p>
          ) : (
            <ul className="list">
              {profile.rrspRoom > 0 && <li>{fill(d.roomRrsp, { room: money(profile.rrspRoom) })}</li>}
              {profile.tfsaRoom > 0 && <li>{fill(d.roomTfsa, { room: money(profile.tfsaRoom) })}</li>}
              {profile.fhsaRoom > 0 && <li>{fill(d.roomFhsa, { room: money(profile.fhsaRoom) })}</li>}
            </ul>
          )}
          <Link href="/tools/savings-room">{d.roomOpen}</Link>
        </div>
        <div className="card">
          <h3>{t.worth.dashTitle}</h3>
          {worth.own + worth.owe > 0 ? (
            <p className="stat-value">{money(worth.net)}</p>
          ) : (
            <p className="muted">{t.worth.dashNone}</p>
          )}
          <Link href="/net-worth">{t.worth.dashOpen}</Link>
        </div>
        <div className="card">
          <h3>{t.next.dashTitle}</h3>
          {next.top ? (
            <>
              <p className="stat-value">{fill(t.next.dashLine, { option: optionLabel(next.top, profile.debts, t.next, pct), amount: money(next.top.total) })}</p>
              {next.top.withReturn + next.top.benefitsLater > 0 && (
                <p className="muted">{fill(t.next.dashBenefits, { amount: money(next.top.withReturn + next.top.benefitsLater) })}</p>
              )}
            </>
          ) : (
            <p className="muted">{t.next.dashNone}</p>
          )}
          <Link href="/tools/next-1000">{t.next.dashOpen}</Link>
        </div>
        {profile.variableDebt > 0 && (
          <div className="card">
            <h3>{t.rate.dashTitle}</h3>
            <p className="stat-value">
              {fill(RATE_CHANGE.change > 0 ? t.rate.costUp : t.rate.costDown, {
                yearly: money(Math.abs(rateChangeCost(profile.variableDebt).yearly)),
                monthly: money(Math.abs(rateChangeCost(profile.variableDebt).monthly)),
              })}
            </p>
            <Link href="/tools/rate-change">{t.rate.dashOpen}</Link>
          </div>
        )}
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
              <li key={`${a.kind}-${a.name}-${a.date}`}>
                <span>
                  {dateName(a.date)}: <Link href={a.href}>{agendaLabel(a)}</Link>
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
