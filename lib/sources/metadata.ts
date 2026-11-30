import "server-only";
import { cache } from "react";
import type { Discussion } from "@/lib/discussions/types";
import { parseSourceUrl } from "@/lib/sources/parse";

export type SourceMetadata = {
  title: string | null;
  authorName: string | null;
  authorUrl: string | null;
  thumbnailUrl: string | null;
};

const emptyMetadata: SourceMetadata = { title: null, authorName: null, authorUrl: null, thumbnailUrl: null };

async function getOEmbedMetadata(discussion: Discussion): Promise<SourceMetadata> {
  try {
    const endpoint = new URL("https://www.tiktok.com/oembed");
    endpoint.searchParams.set("url", discussion.normalizedSourceUrl);
    const response = await fetch(endpoint, { next: { revalidate: 60 * 60 * 6 }, signal: AbortSignal.timeout(2500) });
    if (!response.ok) return emptyMetadata;
    const value = await response.json() as Record<string, unknown>;
    return {
      title: typeof value.title === "string" ? value.title.trim() || null : null,
      authorName: typeof value.author_name === "string" ? value.author_name : null,
      authorUrl: typeof value.author_url === "string" ? value.author_url : null,
      thumbnailUrl: typeof value.thumbnail_url === "string" ? value.thumbnail_url : null
    };
  } catch {
    return emptyMetadata;
  }
}

async function getTikTokCaption(discussion: Discussion): Promise<string | null> {
  try {
    const source = parseSourceUrl(discussion.normalizedSourceUrl);
    if (source.platform !== "tiktok" || source.externalMediaId !== discussion.externalMediaId) return null;

    const response = await fetch(source.normalizedSourceUrl, {
      next: { revalidate: 60 * 60 * 6 },
      signal: AbortSignal.timeout(2500),
      redirect: "error"
    });
    if (!response.ok) return null;

    const html = await response.text();
    const script = html.match(/<script\b[^>]*\bid=(["'])__UNIVERSAL_DATA_FOR_REHYDRATION__\1[^>]*>([\s\S]*?)<\/script\s*>/i);
    if (!script) return null;

    const data = JSON.parse(script[2]) as {
      __DEFAULT_SCOPE__?: {
        "webapp.video-detail"?: {
          itemInfo?: { itemStruct?: { id?: unknown; desc?: unknown } };
        };
      };
    } | null;
    const video = data?.__DEFAULT_SCOPE__?.["webapp.video-detail"]?.itemInfo?.itemStruct;
    if (video?.id !== discussion.externalMediaId || typeof video.desc !== "string") return null;
    return video.desc.trim() || null;
  } catch {
    return null;
  }
}

export const getSourceMetadata = cache(async (discussion: Discussion): Promise<SourceMetadata> => {
  if (discussion.sourcePlatform !== "tiktok") return emptyMetadata;

  const metadata = await getOEmbedMetadata(discussion);
  if (metadata.title) return metadata;

  return { ...metadata, title: await getTikTokCaption(discussion) };
});
