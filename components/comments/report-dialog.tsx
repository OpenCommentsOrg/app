"use client";

import { FormEvent, useRef, useState } from "react";

type ApiError = { error?: { message?: string } };

export function ReportDialog({ commentId }: { commentId: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  function close() {
    dialogRef.current?.close();
    triggerRef.current?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/comments/${commentId}/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: data.get("reason"), detail: String(data.get("detail") ?? "") })
      });
      const result = await response.json() as { accepted?: boolean } | ApiError;
      if (!response.ok || !("accepted" in result)) throw new Error("error" in result ? result.error?.message : undefined);
      setMessage("Report received. Thank you for helping keep this useful.");
      event.currentTarget.reset();
    } catch (cause) {
      setMessage(cause instanceof Error && cause.message ? cause.message : "Couldn’t send the report. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button ref={triggerRef} className="report-trigger" type="button" onClick={() => { setMessage(""); dialogRef.current?.showModal(); }}>
        Report
      </button>
      <dialog ref={dialogRef} className="report-dialog" onClose={() => triggerRef.current?.focus()}>
        <div className="report-dialog-heading">
          <div>
            <p className="eyebrow">Community care</p>
            <h3>Report this comment</h3>
          </div>
          <button className="dialog-close" type="button" onClick={close} aria-label="Close report dialog">×</button>
        </div>
        {message.startsWith("Report received") ? (
          <div className="report-confirmation" role="status">
            <p>{message}</p>
            <button type="button" onClick={close}>Done</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <fieldset disabled={pending}>
              <legend>What’s wrong?</legend>
              {[
                ["spam", "Spam"], ["harassment", "Harassment"], ["hate", "Hate speech"],
                ["sexual", "Sexual content"], ["violence", "Violence"], ["other", "Something else"]
              ].map(([value, label]) => (
                <label key={value} className="report-reason">
                  <input type="radio" name="reason" value={value} required />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
            <label className="report-detail">
              Optional detail
              <textarea name="detail" maxLength={500} rows={3} />
            </label>
            <p className="report-privacy">No account is required. We retain a pseudonymous abuse-control fingerprint for up to 30 days.</p>
            {message ? <p className="form-error" role="alert">{message}</p> : null}
            <div className="dialog-actions">
              <button type="button" onClick={close} disabled={pending}>Cancel</button>
              <button className="primary-action" type="submit" disabled={pending}>{pending ? "Sending report…" : "Send report"}</button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
