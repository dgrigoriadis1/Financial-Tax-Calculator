"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useMyShared } from "@/lib/household/SharedProvider";
import { settle } from "@/lib/ui/safe";
import { joinHousehold, type JoinResult } from "../actions";

export function JoinForm({ t, token }: { t: Dictionary; token: string }) {
  const s = t.shared;
  const router = useRouter();
  const { refresh } = useMyShared();
  const [nick, setNick] = useState("");
  const [result, setResult] = useState<JoinResult | null>(null);
  const [pending, start] = useTransition();
  const message: Record<Exclude<JoinResult, "joined">, string> = {
    invalid: s.joinInvalid,
    already: s.joinAlready,
    full: s.full,
    error: s.error,
  };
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
              const r = await settle<JoinResult>(() => joinHousehold(token, nick), "error");
              setResult(r);
              if (r === "joined") {
                refresh();
                router.push("/budget/shared");
              }
            })
          }
        >
          {s.join}
        </button>
      </div>
      {result && result !== "joined" && <p className="error" role="alert">{message[result]}</p>}
    </div>
  );
}
