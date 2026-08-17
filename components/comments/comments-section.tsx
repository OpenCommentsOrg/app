"use client";

import { ClipboardEvent, FormEvent, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { normalizeGifUrl, parseCommentContent } from "@/lib/comments/media";
import type { Comment, CommentPage } from "@/lib/comments/types";
import { unicodeLength } from "@/lib/comments/validation";
import type { SourcePlatform } from "@/lib/sources/types";
import { ReportDialog } from "./report-dialog";

type ApiError = { error?: { message?: string } };

const DISPLAY_NAME_STORAGE_KEY = "independent-comments:display-name";
const DISPLAY_NAME_EVENT = "independent-comments:display-name-change";
let displayNameFallback = "";

function readDisplayName(): string {
  try {
    return window.localStorage.getItem(DISPLAY_NAME_STORAGE_KEY) ?? displayNameFallback;
  } catch {
    return displayNameFallback;
  }
}

function subscribeToDisplayName(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(DISPLAY_NAME_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(DISPLAY_NAME_EVENT, onStoreChange);
  };
}

function subscribeToStaticCapability(): () => void {
  return () => undefined;
}

function relativeTime(value: string): string {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  return `${Math.floor(seconds / 86400)} days ago`;
}

function CommentRow({ comment }: { comment: Comment }) {
  const content = parseCommentContent(comment.body);

  return (
    <article className="comment-row">
      <header>
        <strong>{comment.name ?? "Anonymous"}</strong>
        <time dateTime={comment.createdAt}>{relativeTime(comment.createdAt)}</time>
      </header>
      {content.text ? <p className={content.stickerOnly ? "comment-sticker" : undefined}>{content.text}</p> : null}
      {content.gifUrl ? (
        // GIF URLs are restricted to direct GIPHY and Tenor HTTPS media URLs.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="comment-gif" src={content.gifUrl} alt="GIF reaction" loading="lazy" referrerPolicy="no-referrer" />
      ) : null}
      <ReportDialog commentId={comment.id} />
    </article>
  );
}

export function CommentsSection({
  discussionId,
  platform,
  mediaId,
  initialPage
}: {
  discussionId: string;
  platform: SourcePlatform;
  mediaId: string;
  initialPage: CommentPage;
}) {
  const [comments, setComments] = useState(initialPage.items);
  const [total, setTotal] = useState(initialPage.total);
  const [cursor, setCursor] = useState(initialPage.nextCursor);
  const [pending, setPending] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [paginationError, setPaginationError] = useState("");
  const [message, setMessage] = useState("");
  const [body, setBody] = useState("");
  const name = useSyncExternalStore(subscribeToDisplayName, readDisplayName, () => "");
  const submissionKey = useRef<string | null>(null);
  const paginationSentinel = useRef<HTMLDivElement>(null);
  const loadingMoreRef = useRef(false);
  const submissionBody = body.trim();
  const submissionLength = unicodeLength(submissionBody);
  const canSubmit = Boolean(submissionBody) && submissionLength <= 500;
  const automaticPagination = useSyncExternalStore(
    subscribeToStaticCapability,
    () => typeof IntersectionObserver !== "undefined",
    () => true
  );

  function pasteIntoComment(event: ClipboardEvent<HTMLTextAreaElement>) {
    const clipboardHtml = event.clipboardData.getData("text/html");
    if (!clipboardHtml) return;

    const clipboardDocument = new DOMParser().parseFromString(clipboardHtml, "text/html");
    const pastedGifUrl = Array.from(clipboardDocument.images)
      .map((image) => normalizeGifUrl(image.src))
      .find((url): url is string => Boolean(url));
    if (!pastedGifUrl) return;

    event.preventDefault();
    const start = event.currentTarget.selectionStart;
    const end = event.currentTarget.selectionEnd;
    const before = body.slice(0, start);
    const after = body.slice(end);
    const prefix = before && !before.endsWith("\n") ? `${before}\n` : before;
    const suffix = after && !after.startsWith("\n") ? `\n${after}` : after;
    setBody(`${prefix}${pastedGifUrl}${suffix}`);
    submissionKey.current = null;
  }

  function updateName(value: string) {
    displayNameFallback = value;
    submissionKey.current = null;

    try {
      if (value) window.localStorage.setItem(DISPLAY_NAME_STORAGE_KEY, value);
      else window.localStorage.removeItem(DISPLAY_NAME_STORAGE_KEY);
    } catch {
      // Keep the in-memory value when storage is unavailable or blocked.
    }

    window.dispatchEvent(new Event(DISPLAY_NAME_EVENT));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!submissionBody || submissionLength > 500) {
      setMessage("Keep the comment within 500 characters.");
      return;
    }
    setPending(true);
    setMessage("");
    const form = event.currentTarget;
    const data = new FormData(form);
    submissionKey.current ??= crypto.randomUUID();
    try {
      const response = await fetch(`/api/discussions/${discussionId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": submissionKey.current },
        body: JSON.stringify({ name, body: submissionBody, website: String(data.get("website") ?? "") })
      });
      const result = await response.json() as { comment?: Comment; created?: boolean } | ApiError;
      if (!response.ok || !("comment" in result) || !result.comment) throw new Error("error" in result ? result.error?.message : undefined);
      setComments((current) => current.some((comment) => comment.id === result.comment!.id) ? current : [result.comment!, ...current]);
      if (result.created) setTotal((current) => current + 1);
      setBody("");
      submissionKey.current = null;
      setMessage("Comment posted.");
    } catch (cause) {
      setMessage(cause instanceof Error && cause.message ? cause.message : "Something went wrong. Your text is still here. Try again.");
    } finally {
      setPending(false);
    }
  }

  const loadMore = useCallback(async () => {
    if (!cursor || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setPaginationError("");
    try {
      const response = await fetch(`/api/discussions/${platform}/${mediaId}?limit=20&cursor=${encodeURIComponent(cursor)}`);
      const result = await response.json() as { comments?: CommentPage } | ApiError;
      if (!response.ok || !("comments" in result) || !result.comments) throw new Error("error" in result ? result.error?.message : undefined);
      setComments((current) => [...current, ...result.comments!.items.filter((item) => !current.some((existing) => existing.id === item.id))]);
      setCursor(result.comments.nextCursor);
      setTotal(result.comments.total);
    } catch (cause) {
      setPaginationError(cause instanceof Error && cause.message ? cause.message : "Couldn’t load older comments. Try again.");
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [cursor, mediaId, platform]);

  useEffect(() => {
    const sentinel = paginationSentinel.current;
    if (!cursor || !sentinel) return;
    if (!automaticPagination) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void loadMore();
    }, { rootMargin: "320px 0px" });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [automaticPagination, cursor, loadMore]);

  return (
    <section className="comments-section" aria-labelledby="conversation-title">
      <p className="eyebrow">The conversation</p>
      <div className="conversation-heading">
        <h1 className="conversation-title" id="conversation-title">Say what’s missing.</h1>
        <p>{total} {total === 1 ? "comment" : "comments"} · newest first</p>
      </div>

      <div className="comments-stream">
        <div className="comment-list" aria-label="Comments">
          {comments.length ? comments.map((comment) => <CommentRow key={comment.id} comment={comment} />) : (
            <div className="comments-empty">
              <h2>Be the first to respond.</h2>
              <p>This public conversation starts with one honest thought.</p>
            </div>
          )}
        </div>
        <div ref={paginationSentinel} className="comments-pagination" aria-live="polite">
          {loadingMore ? <p>Loading older comments…</p> : null}
          {paginationError ? (
            <>
              <p className="feed-error" role="alert">{paginationError}</p>
              <button className="load-older" type="button" onClick={() => { void loadMore(); }}>Try again</button>
            </>
          ) : null}
          {cursor && !automaticPagination && !paginationError ? (
            <button className="load-older" type="button" onClick={() => { void loadMore(); }} disabled={loadingMore}>Load older comments</button>
          ) : null}
          {!cursor && comments.length ? <p className="comments-end">You’ve reached the beginning of the conversation.</p> : null}
        </div>
      </div>

      <form className="comment-form" onSubmit={submit} noValidate>
        <label className="comment-body">
          <span className="comment-field-label">Add your thought</span>
          <textarea
            name="body"
            value={body}
            onChange={(event) => { setBody(event.target.value); submissionKey.current = null; }}
            onPaste={pasteIntoComment}
            rows={4}
            placeholder="Type or paste text, emoji, stickers, or a direct GIPHY/Tenor GIF link…"
            required
            disabled={pending}
          />
        </label>
        <label className="comment-name">
          <span className="comment-field-label">Display name <small>Optional · saved on this device</small></span>
          <input
            name="name"
            value={name}
            onChange={(event) => updateName(event.target.value)}
            maxLength={50}
            autoComplete="nickname"
            placeholder="Anonymous"
            disabled={pending}
          />
        </label>
        <label className="honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
        <div className="comment-form-footer">
          <span className="comment-count" data-over-limit={submissionLength > 500}>{submissionLength}/500</span>
          <button className="primary-action" type="submit" disabled={pending || !canSubmit}>{pending ? "Posting…" : "Post comment"}</button>
        </div>
        <p className={message === "Comment posted." ? "form-success" : "form-error"} aria-live="polite">{message}</p>
      </form>
    </section>
  );
}
