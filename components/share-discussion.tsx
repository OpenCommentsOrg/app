"use client";

import { useId, useRef, useState } from "react";
import { shareDiscussion } from "@/lib/share";

export function ShareDiscussion({ url, label = "Share discussion" }: { url: string; label?: string }) {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");
  const [manual, setManual] = useState(false);
  const fallbackId = useId();
  const inFlight = useRef(false);

  async function share() {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setStatus("");
    setManual(false);
    try {
      const result = await shareDiscussion(url);
      setManual(result === "manual");
      setStatus(result === "copied" ? "Link copied." : result === "manual" ? "Copy this link to invite someone." : "");
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return (
    <div className="share-discussion">
      <button className="text-action" type="button" disabled={pending} onClick={() => { void share(); }}>
        {pending ? "Sharing…" : label} <span aria-hidden="true">↗</span>
      </button>
      <span className="share-status" role="status">{status}</span>
      {manual ? (
        <div className="share-fallback">
          <label htmlFor={fallbackId}>Discussion link</label>
          <input id={fallbackId} value={url} readOnly onFocus={(event) => event.currentTarget.select()} />
        </div>
      ) : null}
    </div>
  );
}
