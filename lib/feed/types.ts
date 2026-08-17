import type { MediaKind, SourcePlatform } from "@/lib/sources/types";

export type FeedSort = "trending" | "latest" | "most-commented";

export type DiscussionFeedItem = {
  id: string;
  sourcePlatform: SourcePlatform;
  externalMediaId: string;
  mediaKind: MediaKind;
  sourceTitle: string | null;
  visibleCommentCount: number;
  lastActivityAt: string;
  trendingScore: number;
  latestComment: {
    id: string;
    name: string | null;
    body: string;
    createdAt: string;
  } | null;
};

export type FeedPage = {
  items: DiscussionFeedItem[];
  nextCursor: string | null;
  total: number;
};

export const feedSorts: readonly FeedSort[] = ["trending", "latest", "most-commented"];

export function parseFeedSort(value: string | string[] | null | undefined): FeedSort {
  const candidate = Array.isArray(value) ? value[0] : value;
  return feedSorts.includes(candidate as FeedSort) ? candidate as FeedSort : "latest";
}
