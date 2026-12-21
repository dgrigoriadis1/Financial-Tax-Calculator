"use client";

import { useActionState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { requestMagicLink, type SignInState } from "./actions";

export function SignInForm({ t }: { t: Dictionary }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(requestMagicLink, { status: "idle" });
  if (state.status === "sent") return <p className="notice">{t.auth.sent}</p>;
  if (state.status === "off") return <p className="notice">{t.auth.notConfigured}</p>;
  return (
    <form action={action} style={{ maxWidth: 420, display: "grid", gap: 14 }}>
      <label>
        {t.auth.email}
        <input type="email" name="email" required autoComplete="email" maxLength={254} defaultValue={state.email ?? ""} />
      </label>
      <label className="visually-hidden" aria-hidden="true">
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <button className="btn" type="submit" disabled={pending}>{t.auth.send}</button>
      {state.status === "error" && <p className="error" role="alert">{t.auth.error}</p>}
    </form>
  );
}
