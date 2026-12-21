"use client";

import { useActionState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { sendFeedback, type FeedbackState } from "./actions";

export function FeedbackForm({ t, page }: { t: Dictionary; page: string }) {
  const [state, action, pending] = useActionState<FeedbackState, FormData>(sendFeedback, { status: "idle" });
  if (state.status === "sent") return <p className="notice">{t.feedback.sent}</p>;
  if (state.status === "off") return <p className="notice">{t.feedback.off}</p>;
  return (
    <form action={action} style={{ maxWidth: 560, display: "grid", gap: 14 }}>
      <input type="hidden" name="page" value={page} />
      <label>
        {t.feedback.message}
        <textarea name="message" required maxLength={2000} rows={6} defaultValue={state.message ?? ""} />
      </label>
      <label className="visually-hidden" aria-hidden="true">
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <p className="muted">{t.feedback.privacy}</p>
      <button className="btn" type="submit" disabled={pending}>{t.feedback.send}</button>
      {state.status === "error" && <p className="error" role="alert">{t.feedback.error}</p>}
    </form>
  );
}
