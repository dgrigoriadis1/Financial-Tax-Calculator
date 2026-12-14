"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { RichText } from "@/components/RichText";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { getFeedToken, makeFeedToken, turnOffFeed } from "./calendarActions";

/** "Add Coming up to your calendar": one private, revocable subscribe link. Signed-in only, since the feed reads the saved profile. */
export function CalendarFeed({ t, locale, signedIn }: { t: Dictionary; locale: Locale; signedIn: boolean }) {
  const c = t.calendar;
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "error" | "copied">("idle");
  const [pending, start] = useTransition();

  useEffect(() => {
    if (signedIn) getFeedToken().then(setToken).catch(() => setToken(null));
  }, [signedIn]);

  if (!signedIn) {
    return (
      <section>
        <h2>{c.heading}</h2>
        <p className="muted"><RichText text={c.signInFirst} /> <Link href="/sign-in">{t.nav.signIn}</Link></p>
      </section>
    );
  }

  const https = token ? `${window.location.origin}/api/calendar/${token}.ics${locale === "fr" ? "?lang=fr" : ""}` : "";
  const webcal = https.replace(/^https?:/, "webcal:");
  const run = (fn: () => Promise<void>) => start(() => fn().catch(() => setStatus("error")));

  return (
    <section>
      <h2>{c.heading}</h2>
      <p className="muted"><RichText text={c.intro} /></p>
      {token ? (
        <>
          <p><a href={webcal}>{c.subscribe}</a></p>
          <label>
            {c.linkLabel}
            <input type="text" readOnly value={https} onFocus={(e) => e.currentTarget.select()} />
          </label>
          <div className="btn-row">
            <button className="btn" type="button" disabled={pending} onClick={() => run(async () => { await navigator.clipboard.writeText(https); setStatus("copied"); })}>{c.copy}</button>
            <button className="btn" type="button" disabled={pending} onClick={() => run(async () => { const tok = await makeFeedToken(); if (!tok) throw new Error(); setToken(tok); setStatus("idle"); })}>{c.newLink}</button>
            <button className="btn" type="button" disabled={pending} onClick={() => run(async () => { if (!(await turnOffFeed())) throw new Error(); setToken(null); setStatus("idle"); })}>{c.turnOff}</button>
          </div>
          {status === "copied" && <p>{c.copied}</p>}
          <p className="muted">{c.privacy}</p>
        </>
      ) : (
        <button className="btn" type="button" disabled={pending} onClick={() => run(async () => { const tok = await makeFeedToken(); if (!tok) throw new Error(); setToken(tok); })}>{c.create}</button>
      )}
      {status === "error" && <p className="error">{t.auth.error}</p>}
    </section>
  );
}
