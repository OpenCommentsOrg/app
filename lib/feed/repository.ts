import "server-only";
import { DomainError } from "@/lib/domain/errors";
import type { MediaKind, SourcePlatform } from "@/lib/sources/types";
import { supabase } from "@/lib/supabase/service";
import { decodeFeedCursor, encodeFeedCursor } from "./cursor";
import type { DiscussionFeedItem, FeedPage, FeedSort } from "./types";

type FeedRow = {
  id: string;
  source_platform: SourcePlatform;
  external_media_id: string;
  media_kind: MediaKind;
  visible_comment_count: number;
  last_activity_at: string;
  trending_score: number;
  latest_comment_id: string;
  latest_comment_name: string | null;
  latest_comment_body: string;
  latest_comment_created_at: string;
};

function mapFeedItem(row: FeedRow): DiscussionFeedItem {
  return {
    id: row.id,
    sourcePlatform: row.source_platform,
    externalMediaId: row.external_media_id,
    mediaKind: row.media_kind,
    visibleCommentCount: row.visible_comment_count,
    lastActivityAt: new Date(row.last_activity_at).toISOString(),
    trendingScore: row.trending_score,
    latestComment: {
      id: row.latest_comment_id,
      name: row.latest_comment_name,
      body: row.latest_comment_body,
      createdAt: new Date(row.latest_comment_created_at).toISOString()
    }
  };
}

export async function listFeed(input: {
  sort: FeedSort;
  cursor?: string | null;
  limit?: number;
  snapshotAt?: Date;
}): Promise<FeedPage> {
  const limit = Math.min(Math.max(input.limit ?? 20, 1), 50);
  const cursor = decodeFeedCursor(input.cursor, input.sort);
  const snapshotAt = cursor ? new Date(cursor.snapshotAt) : input.snapshotAt ?? new Date();
  const { data, error } = await supabase.getAdminClient().rpc("list_discussion_feed", {
    p_sort: input.sort,
    p_snapshot_at: snapshotAt.toISOString(),
    p_cursor_score: cursor?.score ?? null,
    p_cursor_count: cursor?.count ?? null,
    p_cursor_activity_at: cursor?.lastActivityAt ?? null,
    p_cursor_id: cursor?.id ?? null,
    p_limit: limit + 1
  });
  if (error) throw new DomainError("INTERNAL_ERROR", 503, { cause: error });
  const rows = (data ?? []) as FeedRow[];

  const hasMore = rows.length > limit;
  const pageRows = rows.slice(0, limit);
  const last = pageRows.at(-1);
  return {
    items: pageRows.map(mapFeedItem),
    nextCursor: hasMore && last
      ? encodeFeedCursor({
          sort: input.sort,
          snapshotAt: snapshotAt.toISOString(),
          score: last.trending_score,
          count: last.visible_comment_count,
          lastActivityAt: new Date(last.last_activity_at).toISOString(),
          id: last.id
        })
      : null
  };
}
