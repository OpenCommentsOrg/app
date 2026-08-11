import type { MediaKind, SourcePlatform } from "@/lib/sources/types";

export type Discussion = {
  id: string;
  sourcePlatform: SourcePlatform;
  externalMediaId: string;
  mediaKind: MediaKind;
  normalizedSourceUrl: string;
  lifecycle: "active" | "hidden" | "removed";
  createdAt: string;
};
