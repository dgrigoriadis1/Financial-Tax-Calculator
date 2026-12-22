"use client";

import { Card } from "@/components/Card";
import { useMemo } from "react";
import { useMasked } from "@/lib/ui/HideAmounts";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { useMyShared } from "@/lib/household/SharedProvider";
import { withShared } from "@/lib/household/schema";
import { HEADS_UP_DAYS, type HeadsUpDays } from "@/lib/profile/schema";
import { todayIso } from "@/lib/budget/engine";
import { buildDigest, digestLines } from "@/lib/reminders/digest";

const fill = (text: string, vars: Record<string, string>) =>
  Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

/** Reminder choices and a preview of the email. Sending is off (Dimitri, Dec 14: not yet). */
export function Reminders({ t, locale }: { t: Dictionary; locale: Locale }) {
  const r = t.reminders;
  const { profile, ready, update } = useProfile();
  const today = useMemo(() => todayIso(), []);
  const { mine: shared } = useMyShared();
  const digest = useMemo(() => buildDigest({ ...profile, budget: withShared(profile.budget, shared) }, today), [profile, shared, today]);
  if (!ready) return null;

  const fmt = locale === "fr" ? "fr-CA" : "en-CA";
  const money = useMasked((n: number) => new Intl.NumberFormat(fmt, { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(n));
  const dateName = (d: string) =>
    new Intl.DateTimeFormat(fmt, { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
  const labels = {
    subject: r.subject,
    intro: r.digestIntro,
    nothing: r.nothing,
    setAside: r.setAside,
    rrspDeadline: r.rrspDeadline,
    fhsaDeadline: r.fhsaDeadline,
    tfsaIncrease: r.tfsaIncrease,
    statement: r.statement,
    statementNote: r.statementNote,
    footer: r.footer,
  };
  const lines = digestLines(digest, labels, money, dateName);
  const { reminders } = profile;
  const dayLabel = (d: HeadsUpDays) => (d === 0 ? r.headsUpOff : d === 1 ? r.headsUpOneDay : fill(r.headsUpDays, { days: String(d) }));

  return (
    <section id="reminders">
      <h2>{r.heading}</h2>
      <p className="muted"><RichText text={r.intro} /></p>
      <div className="form-grid">
        <label className="checkbox">
          <input type="checkbox" checked={reminders.weekly} onChange={(e) => update({ reminders: { ...reminders, weekly: e.target.checked } })} />{" "}
          {r.weekly}
        </label>
        <label>
          {r.headsUp}
          <select
            value={reminders.headsUpDays}
            onChange={(e) => update({ reminders: { ...reminders, headsUpDays: Number(e.target.value) as HeadsUpDays } })}
          >
            {HEADS_UP_DAYS.map((d) => (
              <option key={d} value={d}>{dayLabel(d)}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted">{r.notSending}</p>
      {reminders.weekly && (
        <Card>
          <h3 className="flush-top">{r.previewHeading}: {r.subject}</h3>
          {lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </Card>
      )}
      {reminders.headsUpDays > 0 && digest.headsUps.length > 0 && (
        <Card>
          <h3 className="flush-top">{r.headsUpPreview}</h3>
          <ul className="list">
            {digest.headsUps.map((a, i) => (
              <li key={i}>
                <span>{a.name}, {dateName(a.date)}</span>
                <strong>{money(a.amount)}</strong>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  );
}
