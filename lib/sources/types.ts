export type SourcePlatform = "tiktok" | "instagram";
export type MediaKind = "video" | "post" | "reel";

export type SourceReference = {
  platform: SourcePlatform;
  externalMediaId: string;
  mediaKind: MediaKind;
  normalizedSourceUrl: string;
};
