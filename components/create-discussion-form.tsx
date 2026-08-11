"use client";

import { useRouter } from "next/navigation";
import type { Route } from "next";
import { layout, prepare, type PreparedText } from "@chenglou/pretext";
import { FormEvent, useEffect, useRef, useState } from "react";
import { getSourceUrlValidationMessage } from "@/lib/sources/validate";

type ApiError = { error?: { message?: string } };

export function CreateDiscussionForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [inputInvalid, setInputInvalid] = useState(false);
  const messageRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const element = messageRef.current;
    if (!element) return;

    let preparedText: PreparedText | null = null;
    let cancelled = false;

    function prepareMessage() {
      if (!element) return;
      const styles = getComputedStyle(element);
      preparedText = prepare(element.textContent ?? "", styles.font);
    }

    function relayout() {
      if (!element || !preparedText) return;
      const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight);
      const { height } = layout(preparedText, element.clientWidth, lineHeight);
      element.style.height = `${Math.max(lineHeight, height)}px`;
    }

    let resizeObserver: ResizeObserver | undefined;
    let mutationObserver: MutationObserver | undefined;

    void document.fonts.ready.then(() => {
      if (cancelled) return;
      prepareMessage();
      relayout();
      resizeObserver = new ResizeObserver(relayout);
      resizeObserver.observe(element);
      mutationObserver = new MutationObserver(() => {
        prepareMessage();
        relayout();
      });
      mutationObserver.observe(element, { characterData: true, childList: true, subtree: true });
    });

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const url = String(data.get("url") ?? "").trim();
    const validationMessage = getSourceUrlValidationMessage(url);

    if (validationMessage) {
      setInputInvalid(true);
      setMessage(validationMessage);
      const input = event.currentTarget.elements.namedItem("url");
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }

    setInputInvalid(false);
    setPending(true);
    setMessage("");

    try {
      const response = await fetch("/api/discussions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url })
      });
      const result = (await response.json()) as { discussionUrl: string } | ApiError;

      if (!response.ok || !("discussionUrl" in result)) {
        throw new Error(
          "error" in result
            ? result.error?.message ?? "We couldn’t open that discussion."
            : "We couldn’t open that discussion."
        );
      }

      router.push(result.discussionUrl as Route);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong. Try again.");
      setPending(false);
    }
  }

  return (
    <form className="create-form" onSubmit={submit} noValidate>
      <label className="sr-only" htmlFor="source-url">TikTok or Instagram URL</label>
      <div className="form-row">
        <svg className="search-icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4 4" />
        </svg>
        <input
          className="url-input"
          id="source-url"
          name="url"
          type="url"
          inputMode="url"
          autoComplete="url"
          placeholder="Paste a TikTok or Instagram link"
          required
          disabled={pending}
          aria-describedby="form-message"
          aria-invalid={inputInvalid}
          onChange={() => {
            if (!inputInvalid) return;
            setInputInvalid(false);
            setMessage("");
          }}
        />
        <button className="continue-button" type="submit" disabled={pending}>
          {pending ? "Opening…" : "Open discussion"}
        </button>
      </div>
      <p
        ref={messageRef}
        className="form-message"
        id="form-message"
        role={message ? "alert" : "status"}
        data-error={message ? "true" : "false"}
      >
        {message || "Public posts and reels only. We never download the media."}
      </p>
    </form>
  );
}
