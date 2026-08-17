import "server-only";
import { DomainError } from "@/lib/domain/errors";
import type { MediaKind, SourcePlatform } from "@/lib/sources/types";
import { getSourceMetadata } from "@/lib/sources/metadata";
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
  latest_comment_id: string | null;
  latest_comment_name: string | null;
  latest_comment_body: string | null;
  latest_comment_created_at: string | null;
};

type FeedSourceRow = {
  id: string;
  normalized_source_url: string;
  created_at: string;
};

function mapFeedItem(row: FeedRow): DiscussionFeedItem {
  return {
    id: row.id,
    sourcePlatform: row.source_platform,
    externalMediaId: row.external_media_id,
    mediaKind: row.media_kind,
    sourceTitle: null,
    visibleCommentCount: row.visible_comment_count,
    lastActivityAt: new Date(row.last_activity_at).toISOString(),
    trendingScore: row.trending_score,
    latestComment: row.latest_comment_id && row.latest_comment_body && row.latest_comment_created_at
      ? {
          id: row.latest_comment_id,
          name: row.latest_comment_name,
          body: row.latest_comment_body,
          createdAt: new Date(row.latest_comment_created_at).toISOString()
        }
      : null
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
  const client = supabase.getAdminClient();
  const snapshotIso = snapshotAt.toISOString();
  const [{ data, error }, { count, error: countError }] = await Promise.all([
    client.rpc("list_discussion_feed", {
      p_sort: input.sort,
      p_snapshot_at: snapshotIso,
      p_cursor_score: cursor?.score ?? null,
      p_cursor_count: cursor?.count ?? null,
      p_cursor_activity_at: cursor?.lastActivityAt ?? null,
      p_cursor_id: cursor?.id ?? null,
      p_limit: limit + 1
    }),
    client
      .from("discussions")
      .select("id", { count: "exact", head: true })
      .eq("lifecycle", "active")
      .lte("created_at", snapshotIso)
  ]);
  if (error || countError) throw new DomainError("INTERNAL_ERROR", 503, { cause: error ?? countError });
  const rows = (data ?? []) as FeedRow[];

  const hasMore = rows.length > limit;
  const pageRows = rows.slice(0, limit);
  const last = pageRows.at(-1);
  const ids = pageRows.map((row) => row.id);
  const { data: sourceData } = ids.length
    ? await client.from("discussions").select("id, normalized_source_url, created_at").in("id", ids)
    : { data: [] };
  const sourceById = new Map(
    ((sourceData ?? []) as FeedSourceRow[]).map((source) => [source.id, source])
  );
  const items = await Promise.all(pageRows.map(async (row) => {
    const item = mapFeedItem(row);
    const source = sourceById.get(row.id);
    if (!source || item.sourcePlatform !== "tiktok") return item;

    const metadata = await getSourceMetadata({
      id: item.id,
      sourcePlatform: item.sourcePlatform,
      externalMediaId: item.externalMediaId,
      mediaKind: item.mediaKind,
      normalizedSourceUrl: source.normalized_source_url,
      lifecycle: "active",
      createdAt: new Date(source.created_at).toISOString()
    });
    return { ...item, sourceTitle: metadata.title };
  }));

  return {
    items,
    total: count ?? items.length,
    nextCursor: hasMore && last
      ? encodeFeedCursor({
          sort: input.sort,
          snapshotAt: snapshotIso,
          score: last.trending_score,
          count: last.visible_comment_count,
          lastActivityAt: new Date(last.last_activity_at).toISOString(),
          id: last.id
        })
      : null
  };
}
