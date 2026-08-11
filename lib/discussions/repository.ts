import "server-only";
import { DomainError } from "@/lib/domain/errors";
import type { SourceReference, SourcePlatform } from "@/lib/sources/types";
import { supabase } from "@/lib/supabase/service";
import type { Discussion } from "./types";

type DiscussionRow = {
  id: string;
  source_platform: SourcePlatform;
  external_media_id: string;
  media_kind: Discussion["mediaKind"];
  normalized_source_url: string;
  lifecycle: Discussion["lifecycle"];
  created_at: string;
};

function mapDiscussion(row: DiscussionRow): Discussion {
  return {
    id: row.id,
    sourcePlatform: row.source_platform,
    externalMediaId: row.external_media_id,
    mediaKind: row.media_kind,
    normalizedSourceUrl: row.normalized_source_url,
    lifecycle: row.lifecycle,
    createdAt: new Date(row.created_at).toISOString()
  };
}

export async function createOrGetDiscussion(
  source: SourceReference
): Promise<{ discussion: Discussion; created: boolean }> {
  const client = supabase.getAdminClient();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { data: inserted, error: insertError } = await client
      .from("discussions")
      .upsert({
        source_platform: source.platform,
        external_media_id: source.externalMediaId,
        media_kind: source.mediaKind,
        normalized_source_url: source.normalizedSourceUrl
      }, {
        onConflict: "source_platform,external_media_id",
        ignoreDuplicates: true
      })
      .select();

    if (insertError) throw new DomainError("INTERNAL_ERROR", 503, { cause: insertError });
    if (inserted?.[0]) return { discussion: mapDiscussion(inserted[0] as DiscussionRow), created: true };

    const { data: existing, error: findError } = await client
      .from("discussions")
      .select("*")
      .eq("source_platform", source.platform)
      .eq("external_media_id", source.externalMediaId)
      .maybeSingle();

    if (findError) throw new DomainError("INTERNAL_ERROR", 503, { cause: findError });
    if (existing) return { discussion: mapDiscussion(existing as DiscussionRow), created: false };
    await new Promise((resolve) => setTimeout(resolve, 20 + attempt * 30));
  }

  throw new DomainError("INTERNAL_ERROR", 503);
}

export async function findDiscussion(
  platform: SourcePlatform,
  externalMediaId: string
): Promise<Discussion | null> {
  const { data, error } = await supabase.getAdminClient()
    .from("discussions")
    .select("*")
    .eq("source_platform", platform)
    .eq("external_media_id", externalMediaId)
    .maybeSingle();
  if (error) throw new DomainError("INTERNAL_ERROR", 503, { cause: error });
  return data ? mapDiscussion(data as DiscussionRow) : null;
}

export async function listActiveDiscussions(): Promise<Discussion[]> {
  const { data, error } = await supabase.getAdminClient()
    .from("discussions")
    .select("*")
    .eq("lifecycle", "active")
    .order("created_at", { ascending: false })
    .limit(50000);
  if (error) throw new DomainError("INTERNAL_ERROR", 503, { cause: error });
  return (data as DiscussionRow[]).map(mapDiscussion);
}
