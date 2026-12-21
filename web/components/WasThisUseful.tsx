"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RichText } from "@/components/RichText";
import { addCount } from "@/app/usage/actions";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useProfile } from "@/lib/profile/ProfileProvider";
import { TOOL_PAGES, type CountedTool } from "@/lib/usage/schema";

const SESSION_KEY = "anna-counted";

/** Whether this tool's result was already counted in this browser tab session. */
function alreadyCounted(tool: CountedTool): boolean {
  try {
    const seen = (sessionStorage.getItem(SESSION_KEY) ?? "").split(",");
    if (seen.includes(tool)) return true;
    sessionStorage.setItem(SESSION_KEY, [...seen.filter(Boolean), tool].join(","));
    return false;
  } catch {
    return true; // No session storage: don't count rather than count twice.
  }
}

/**
 * "Was this useful?" under a result, plus the opt-in to count checks.
 * Nothing is sent unless the person taps an answer or has ticked the opt-in;
 * what is sent is only the tool, the answer and the language.
 */
export function WasThisUseful({ t, tool, shown }: { t: Dictionary; tool: CountedTool; shown: boolean }) {
  const { profile, update } = useProfile();
  const [answer, setAnswer] = useState<"useful" | "not_useful" | null>(null);

  // Count a result once per session, only with consent.
  useEffect(() => {
    if (shown && profile.countChecks && !alreadyCounted(tool)) addCount({ tool, event: "result" }).catch(() => {});
  }, [shown, profile.countChecks, tool]);

  if (!shown) return null;

  const reply = (value: "useful" | "not_useful") => {
    setAnswer(value);
    // Counting never gets in the way: a failed count is dropped.
    addCount({ tool, event: value }).catch(() => {});
  };

  return (
    <div className="useful" role="group" aria-label={t.usage.question}>
      {answer === null ? (
        <p>
          {t.usage.question}{" "}
          <button type="button" className="btn btn-small" onClick={() => reply("useful")}>{t.usage.yes}</button>{" "}
          <button type="button" className="btn btn-small" onClick={() => reply("not_useful")}>{t.usage.no}</button>
        </p>
      ) : (
        <p role="status">
          {t.usage.thanks}
          {answer === "not_useful" && (
            <>
              {" "}
              <Link href={`/feedback?from=${encodeURIComponent(TOOL_PAGES[tool])}`}>{t.usage.tellUs}</Link>
            </>
          )}
        </p>
      )}
      <p className="muted">{t.usage.answerNote}</p>
      <label className="checkbox">
        <input type="checkbox" checked={profile.countChecks} onChange={(e) => update({ countChecks: e.target.checked })} />{" "}
        <span><RichText text={t.usage.optIn} /></span>
      </label>
    </div>
  );
}
