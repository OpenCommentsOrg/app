"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DiscussionFeedItem, FeedPage, FeedSort } from "@/lib/feed/types";
import { FeedCard } from "./feed-card";

const WHEEL_THRESHOLD = 120;
const GESTURE_COOLDOWN_MS = 900;
const SWIPE_THRESHOLD = 54;
const MEDIA_LOAD_TIMEOUT_MS = 8000;

function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest("iframe, a, button, input, textarea, select, [role='dialog']"));
}

export function FeedStream({
  initialPage,
  sort,
  preview = false
}: {
  initialPage: FeedPage;
  sort: FeedSort;
  preview?: boolean;
}) {
  const [items, setItems] = useState<DiscussionFeedItem[]>(initialPage.items);
  const [cursor, setCursor] = useState(initialPage.nextCursor);
  const [activeIndex, setActiveIndex] = useState(0);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const viewerRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);
  const itemsRef = useRef(items);
  const cursorRef = useRef(cursor);
  const canPreviousRef = useRef(false);
  const canNextRef = useRef(false);
  const previousRef = useRef<() => void>(() => undefined);
  const nextRef = useRef<() => void>(() => undefined);

  const loadMore = useCallback(async (): Promise<number> => {
    if (!cursorRef.current || loadingRef.current || preview) return 0;
    const requestedCursor = cursorRef.current;
    loadingRef.current = true;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/feed?sort=${sort}&limit=20&cursor=${encodeURIComponent(requestedCursor)}`);
      const page = await response.json() as FeedPage | { error?: { message?: string } };
      if (!response.ok || !("items" in page)) throw new Error("error" in page ? page.error?.message : undefined);
      const existingIds = new Set(itemsRef.current.map((item) => item.id));
      const additions = page.items.filter((item) => !existingIds.has(item.id));
      setItems((current) => [...current, ...additions]);
      setCursor(page.nextCursor);
      cursorRef.current = page.nextCursor;
      return additions.length;
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : "Couldn’t load more discussions. Try again.");
      return 0;
    } finally {
      loadingRef.current = false;
      setPending(false);
    }
  }, [preview, sort]);

  const movePrevious = useCallback(() => {
    if (mediaLoading) return;
    setMediaLoading(true);
    setActiveIndex((current) => Math.max(0, current - 1));
  }, [mediaLoading]);

  const moveNext = useCallback(async () => {
    if (mediaLoading) return;
    const nextIndex = activeIndex + 1;
    if (nextIndex < itemsRef.current.length) {
      setMediaLoading(true);
      setActiveIndex(nextIndex);
      return;
    }
    if (!cursorRef.current || preview) return;
    const additions = await loadMore();
    if (additions > 0) {
      setMediaLoading(true);
      setActiveIndex(nextIndex);
    }
  }, [activeIndex, loadMore, mediaLoading, preview]);

  const canPrevious = activeIndex > 0 && !mediaLoading;
  const canNext = !mediaLoading && (activeIndex < items.length - 1 || (!preview && Boolean(cursor)));

  useEffect(() => {
    itemsRef.current = items;
    cursorRef.current = cursor;
    canPreviousRef.current = canPrevious;
    canNextRef.current = canNext;
    previousRef.current = movePrevious;
    nextRef.current = () => { void moveNext(); };
  }, [canNext, canPrevious, cursor, items, moveNext, movePrevious]);

  useEffect(() => {
    if (preview || !cursor || items.length - activeIndex > 2) return;
    void loadMore();
  }, [activeIndex, cursor, items.length, loadMore, preview]);

  useEffect(() => {
    if (!mediaLoading) return;
    const timeout = window.setTimeout(() => setMediaLoading(false), MEDIA_LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timeout);
  }, [activeIndex, mediaLoading]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    let wheelDistance = 0;
    let wheelReset: ReturnType<typeof setTimeout> | undefined;
    let lastGestureAt = 0;
    let touchStart: { x: number; y: number } | null = null;

    function navigate(direction: "previous" | "next") {
      const now = Date.now();
      if (now - lastGestureAt < GESTURE_COOLDOWN_MS) return;
      lastGestureAt = now;
      if (direction === "previous") previousRef.current();
      else nextRef.current();
    }

    function onWheel(event: WheelEvent) {
      if (isInteractiveTarget(event.target) || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      const direction = event.deltaY > 0 ? "next" : "previous";
      const canNavigate = direction === "next" ? canNextRef.current : canPreviousRef.current;
      if (!canNavigate) return;
      event.preventDefault();
      wheelDistance += event.deltaY;
      clearTimeout(wheelReset);
      wheelReset = setTimeout(() => { wheelDistance = 0; }, 180);
      if (Math.abs(wheelDistance) < WHEEL_THRESHOLD) return;
      wheelDistance = 0;
      navigate(direction);
    }

    function onTouchStart(event: TouchEvent) {
      if (event.touches.length !== 1 || isInteractiveTarget(event.target)) {
        touchStart = null;
        return;
      }
      touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    }

    function onTouchMove(event: TouchEvent) {
      if (!touchStart || event.touches.length !== 1) return;
      const distanceY = touchStart.y - event.touches[0].clientY;
      const distanceX = touchStart.x - event.touches[0].clientX;
      if (Math.abs(distanceY) <= Math.abs(distanceX)) return;
      if ((distanceY > 0 && canNextRef.current) || (distanceY < 0 && canPreviousRef.current)) {
        event.preventDefault();
      }
    }

    function onTouchEnd(event: TouchEvent) {
      if (!touchStart || event.changedTouches.length !== 1) return;
      const distanceY = touchStart.y - event.changedTouches[0].clientY;
      const distanceX = touchStart.x - event.changedTouches[0].clientX;
      touchStart = null;
      if (Math.abs(distanceY) < SWIPE_THRESHOLD || Math.abs(distanceY) <= Math.abs(distanceX) * 1.2) return;
      if (distanceY > 0 && canNextRef.current) navigate("next");
      if (distanceY < 0 && canPreviousRef.current) navigate("previous");
    }

    viewer.addEventListener("wheel", onWheel, { passive: false });
    viewer.addEventListener("touchstart", onTouchStart, { passive: true });
    viewer.addEventListener("touchmove", onTouchMove, { passive: false });
    viewer.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      clearTimeout(wheelReset);
      viewer.removeEventListener("wheel", onWheel);
      viewer.removeEventListener("touchstart", onTouchStart);
      viewer.removeEventListener("touchmove", onTouchMove);
      viewer.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (isInteractiveTarget(event.target)) return;
    if ((event.key === "ArrowUp" || event.key === "PageUp") && canPrevious) {
      event.preventDefault();
      movePrevious();
    }
    if ((event.key === "ArrowDown" || event.key === "PageDown") && canNext) {
      event.preventDefault();
      void moveNext();
    }
  }

  if (!items.length) {
    return (
      <div className="feed-empty">
        <p className="eyebrow">Quiet for now</p>
        <h3>No conversations to rank yet.</h3>
        <p>Paste a public post on the homepage and write the first comment.</p>
      </div>
    );
  }

  const activeItem = items[activeIndex];
  const displayTotal = preview ? initialPage.items.length : initialPage.total;

  return (
    <div
      ref={viewerRef}
      className="feed-viewer"
      data-preview={preview ? "true" : "false"}
      tabIndex={0}
      role="region"
      aria-roledescription="video carousel"
      aria-label="Public conversation videos"
      onKeyDown={onKeyDown}
    >
      <div className="feed-stage" key={activeItem.id}>
        <FeedCard
          item={activeItem}
          index={activeIndex}
          total={displayTotal}
          onPrevious={movePrevious}
          onNext={() => { void moveNext(); }}
          canPrevious={canPrevious}
          canNext={canNext}
          loadingNext={pending && activeIndex === items.length - 1}
          mediaLoading={mediaLoading}
          onMediaReady={() => setMediaLoading(false)}
        />
      </div>
      <div className="feed-viewer-status" aria-live="polite">
        {error ? (
          <>
            <p className="feed-error" role="alert">{error}</p>
            <button type="button" onClick={() => { void loadMore(); }} disabled={pending}>Try loading again</button>
          </>
        ) : pending ? <p>Preparing the next conversation…</p> : null}
      </div>
    </div>
  );
}
