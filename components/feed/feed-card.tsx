"use client";

import type { Route } from "next";
import Link from "next/link";
import type { DiscussionFeedItem } from "@/lib/feed/types";
import { truncateSourceTitle } from "@/lib/sources/title";
import { FeedMedia } from "./feed-media";
import { commentExcerpt } from "@/lib/comments/excerpt";

function relativeTime(value: string): string {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export function FeedCard({
  item,
  index,
  total,
  onPrevious,
  onNext,
  canPrevious = index > 0,
  canNext = index < total - 1,
  loadingNext = false,
  mediaLoading = false,
  onMediaReady
}: {
  item: DiscussionFeedItem;
  index: number;
  total: number;
  onPrevious?: () => void;
  onNext?: () => void;
  canPrevious?: boolean;
  canNext?: boolean;
  loadingNext?: boolean;
  mediaLoading?: boolean;
  onMediaReady?: () => void;
}) {
  const platform = item.sourcePlatform === "tiktok" ? "TikTok" : "Instagram";
  const media = item.mediaKind === "reel" ? "Reel" : item.mediaKind === "post" ? "Post" : "Video";
  const sourceTitle = item.sourceTitle?.trim() || `${platform} ${media}`;
  const displayTitle = truncateSourceTitle(sourceTitle, 34);
  const href = `/d/${item.sourcePlatform}/${item.externalMediaId}` as Route;

  return (
    <article className="feed-card" id={`feed-item-${index + 1}`} aria-label={`Video ${index + 1} of ${total}`}>
      <div className="feed-card-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</div>
      <div className="feed-card-body">
        <div className="feed-card-kicker">
          <span>{platform} · {media}</span>
          <span>Active {relativeTime(item.lastActivityAt)}</span>
        </div>
        <div className="feed-card-content">
          <nav className="feed-card-pagination" aria-label={`Video ${index + 1} of ${total}`}>
            <button
              type="button"
              aria-label="Previous video"
              disabled={!canPrevious}
              onClick={onPrevious}
            >
              <span aria-hidden="true">↑</span>
            </button>
            <span>{String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</span>
            <button
              type="button"
              aria-label="Next video"
              disabled={!canNext || loadingNext}
              onClick={onNext}
            >
              <span aria-hidden="true">{loadingNext ? "…" : "↓"}</span>
            </button>
          </nav>
          <div className="feed-card-media" data-loading={mediaLoading ? "true" : "false"}>
            <FeedMedia
              platform={item.sourcePlatform}
              mediaId={item.externalMediaId}
              mediaKind={item.mediaKind}
              title={sourceTitle}
              priority
              onReady={onMediaReady}
            />
            {mediaLoading ? <div className="feed-media-loading" role="status">Loading next video…</div> : null}
          </div>
          <div className="feed-card-details">
            <p className="feed-card-type">Now playing</p>
            <h3 title={sourceTitle}>
              <Link className="feed-card-title-link" href={href}>{displayTitle}</Link>
            </h3>
            <p className="feed-card-summary">
              {item.visibleCommentCount} {item.visibleCommentCount === 1 ? "comment" : "comments"} in the independent discussion.
            </p>
            {item.latestComment ? (
              <div className="feed-latest-comment">
                <p>Latest comment</p>
                <blockquote>“{commentExcerpt(item.latestComment.body)}”</blockquote>
                <small>{item.latestComment.name ?? "Anonymous"} · {relativeTime(item.latestComment.createdAt)}</small>
              </div>
            ) : (
              <div className="feed-latest-comment feed-first-comment">
                <p>Discussion saved</p>
                <blockquote>No comments yet. Start the conversation.</blockquote>
              </div>
            )}
            <Link className="feed-card-link" href={`${href}#comment-composer`}>
              {item.visibleCommentCount ? "Join the conversation" : "Be the first to comment"} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
