"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useMyShared } from "@/lib/household/SharedProvider";
import { settle } from "@/lib/ui/safe";
import { NETWORK, refusalMessage, type ActionResult } from "@/lib/household/refusals";
import { joinHousehold } from "../actions";

export function JoinForm({ t, token }: { t: Dictionary; token: string }) {
  const s = t.shared;
  const router = useRouter();
  const { refresh } = useMyShared();
  const [nick, setNick] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  return (
    <div>
      <div className="form-grid">
        <label>
          {s.nickname}
          <input type="text" maxLength={40} value={nick} onChange={(e) => setNick(e.target.value)} />
          <span className="muted">{s.nicknameHint}</span>
        </label>
      </div>
      <div className="btn-row">
        <button
          className="btn"
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await settle<ActionResult>(() => joinHousehold(token, nick), NETWORK);
              setResult(r);
              if (r.ok) {
                refresh();
                router.push("/budget/shared");
              }
            })
          }
        >
          {s.join}
        </button>
      </div>
      {result && !result.ok && (
        <div className="notice" role="alert">
          <p>{refusalMessage(result.reason, s)}</p>
          {result.reason === "signedOut" && <Link className="btn btn-small" href="/sign-in">{s.signInAgain}</Link>}
        </div>
      )}
    </div>
  );
}
