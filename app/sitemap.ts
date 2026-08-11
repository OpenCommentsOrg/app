import type { MetadataRoute } from "next";
import { listActiveDiscussions } from "@/lib/discussions/repository";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const discussions = await listActiveDiscussions();
  return [
    { url: new URL("/", appUrl).toString(), changeFrequency: "weekly", priority: 1 },
    { url: new URL("/feed", appUrl).toString(), changeFrequency: "hourly", priority: 0.9 },
    ...discussions.map((discussion) => ({
      url: new URL(`/d/${discussion.sourcePlatform}/${discussion.externalMediaId}`, appUrl).toString(),
      lastModified: discussion.createdAt,
      changeFrequency: "daily" as const,
      priority: 0.8
    }))
  ];
}
