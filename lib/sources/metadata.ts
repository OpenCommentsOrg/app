import "server-only";
import { cache } from "react";
import type { Discussion } from "@/lib/discussions/types";

export type SourceMetadata = {
  title: string | null;
  authorName: string | null;
  authorUrl: string | null;
  thumbnailUrl: string | null;
};

const emptyMetadata: SourceMetadata = { title: null, authorName: null, authorUrl: null, thumbnailUrl: null };

export const getSourceMetadata = cache(async (discussion: Discussion): Promise<SourceMetadata> => {
  if (discussion.sourcePlatform !== "tiktok") return emptyMetadata;

  try {
    const endpoint = new URL("https://www.tiktok.com/oembed");
    endpoint.searchParams.set("url", discussion.normalizedSourceUrl);
    const response = await fetch(endpoint, { next: { revalidate: 60 * 60 * 6 }, signal: AbortSignal.timeout(2500) });
    if (!response.ok) return emptyMetadata;
    const value = await response.json() as Record<string, unknown>;
    return {
      title: typeof value.title === "string" ? value.title : null,
      authorName: typeof value.author_name === "string" ? value.author_name : null,
      authorUrl: typeof value.author_url === "string" ? value.author_url : null,
      thumbnailUrl: typeof value.thumbnail_url === "string" ? value.thumbnail_url : null
    };
  } catch {
    return emptyMetadata;
  }
});
