"use client";

import { useActionState, useState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { requestMagicLink, type SignInState } from "./actions";

/**
 * Email sign-in link form. Once a link is sent, "Use a different email" brings the form back
 * empty, for a typo or another address (tester pass leftover from PR 156).
 */
export function SignInForm({ t }: { t: Dictionary }) {
  const [round, setRound] = useState(0);
  // A new key starts the form over with its own fresh state.
  return <LinkForm key={round} t={t} onDifferent={() => setRound((r) => r + 1)} />;
}

function LinkForm({ t, onDifferent }: { t: Dictionary; onDifferent: () => void }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(requestMagicLink, { status: "idle" });
  if (state.status === "sent") {
    return (
      <div className="form-narrow">
        <p className="notice" role="status">{state.email ? t.auth.sentTo.split("{email}").join(state.email) : t.auth.sent}</p>
        <p>
          <button type="button" className="btn secondary" onClick={onDifferent}>{t.auth.different}</button>
        </p>
      </div>
    );
  }
  if (state.status === "off") return <p className="notice">{t.auth.notConfigured}</p>;
  return (
    <form action={action} className="form-narrow">
      {/* Label moves up (design step 16): the label sits in the empty field and rises above the address. */}
      <div className="field-float">
        <input id="sign-in-email" type="email" name="email" required autoComplete="email" maxLength={254} placeholder=" " defaultValue={state.email ?? ""} />
        <label htmlFor="sign-in-email">{t.auth.email}</label>
      </div>
      <label className="visually-hidden" aria-hidden="true">
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <button className="btn" type="submit" disabled={pending}>{t.auth.send}</button>
      {state.status === "error" && <p className="error" role="alert">{t.auth.error}</p>}
      {state.status === "wait" && <p className="error" role="alert">{t.auth.wait}</p>}
    </form>
  );
}
