"use client";

import { useState } from "react";
import type { DiscussionFeedItem, FeedPage, FeedSort } from "@/lib/feed/types";
import { FeedList } from "./feed-list";

export function FeedStream({ initialPage, sort }: { initialPage: FeedPage; sort: FeedSort }) {
  const [items, setItems] = useState<DiscussionFeedItem[]>(initialPage.items);
  const [cursor, setCursor] = useState(initialPage.nextCursor);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function loadMore() {
    if (!cursor || pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/feed?sort=${sort}&limit=20&cursor=${encodeURIComponent(cursor)}`);
      const page = await response.json() as FeedPage | { error?: { message?: string } };
      if (!response.ok || !("items" in page)) throw new Error("error" in page ? page.error?.message : undefined);
      setItems((current) => [...current, ...page.items.filter((item) => !current.some((existing) => existing.id === item.id))]);
      setCursor(page.nextCursor);
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : "Couldn’t load more discussions. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <FeedList items={items} />
      <div className="feed-more" aria-live="polite">
        {error ? <p className="feed-error" role="alert">{error}</p> : null}
        {cursor ? (
          <button type="button" onClick={loadMore} disabled={pending}>
            {pending ? "Loading conversations…" : "Load more conversations"}
          </button>
        ) : items.length ? <p>You’re caught up.</p> : null}
      </div>
    </>
  );
}
