"use client";

import { useActionState, useEffect, useState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { FEEDBACK_MAX, dropFeedbackDraft, keepFeedbackDraft, readFeedbackDraft } from "@/lib/feedback/draft";
import { sendFeedback, type FeedbackState } from "./actions";

/** `shown` is when the server rendered the form, so a post that comes too soon is caught (bot check). */
export function FeedbackForm({ t, page, shown }: { t: Dictionary; page: string; shown: string }) {
  const [state, action, pending] = useActionState<FeedbackState, FormData>(sendFeedback, { status: "idle" });
  // What's typed stays on this device until it's sent, so a reload or a failed send loses nothing.
  const [text, setText] = useState(() => state.message ?? "");
  useEffect(() => {
    const kept = readFeedbackDraft();
    if (kept) setText((now) => now || kept);
  }, []);
  useEffect(() => {
    if (state.status === "sent") dropFeedbackDraft();
  }, [state.status]);

  if (state.status === "sent") return <p className="notice">{t.feedback.sent}</p>;
  if (state.status === "off") return <p className="notice">{t.feedback.off}</p>;
  return (
    <form action={action} className="form-mid">
      <input type="hidden" name="page" value={page} />
      <input type="hidden" name="shown" value={shown} />
      <label>
        {t.feedback.message}
        <textarea
          id="feedback-message"
          name="message"
          required
          maxLength={FEEDBACK_MAX}
          rows={6}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            keepFeedbackDraft(e.target.value);
          }}
        />
      </label>
      <label className="visually-hidden" aria-hidden="true">
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <p className="muted">{t.feedback.privacy}</p>
      <button className="btn" type="submit" disabled={pending}>{t.feedback.send}</button>
      {state.status === "error" && <p className="error" role="alert">{t.feedback.error}</p>}
      {state.status === "wait" && <p className="error" role="alert">{t.feedback.wait}</p>}
    </form>
  );
}
