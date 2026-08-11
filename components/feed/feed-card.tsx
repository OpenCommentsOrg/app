"use client";

import type { Route } from "next";
import Link from "next/link";
import type { DiscussionFeedItem } from "@/lib/feed/types";
import { usePretextHeight } from "@/components/use-pretext-height";

function relativeTime(value: string): string {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export function FeedCard({ item, index }: { item: DiscussionFeedItem; index: number }) {
  const excerptRef = usePretextHeight(item.latestComment.body, 3);
  const platform = item.sourcePlatform === "tiktok" ? "TikTok" : "Instagram";
  const media = item.mediaKind === "reel" ? "Reel" : item.mediaKind;
  const href = `/d/${item.sourcePlatform}/${item.externalMediaId}` as Route;

  return (
    <article className="feed-card">
      <div className="feed-card-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</div>
      <div className="feed-card-body">
        <div className="feed-card-kicker">
          <span>{platform} · {media}</span>
          <span>Active {relativeTime(item.lastActivityAt)}</span>
        </div>
        <p ref={excerptRef as React.RefObject<HTMLParagraphElement>} className="feed-excerpt">
          “{item.latestComment.body}”
        </p>
        <div className="feed-card-meta">
          <span><strong>{item.latestComment.name ?? "Anonymous"}</strong> · {relativeTime(item.latestComment.createdAt)}</span>
          <span>{item.visibleCommentCount} {item.visibleCommentCount === 1 ? "comment" : "comments"}</span>
        </div>
        <Link className="feed-card-link" href={href}>
          Join the discussion <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
