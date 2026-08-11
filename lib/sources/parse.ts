import { DomainError } from "@/lib/domain/errors";
import type { SourceReference } from "./types";

const TIKTOK_HOSTS = new Set(["tiktok.com", "www.tiktok.com", "m.tiktok.com"]);
const TIKTOK_SHORT_HOSTS = new Set(["vm.tiktok.com", "vt.tiktok.com"]);
const INSTAGRAM_HOSTS = new Set(["instagram.com", "www.instagram.com"]);

function readSafeUrl(input: string): URL | null {
  try {
    const url = new URL(input.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    return url;
  } catch {
    return null;
  }
}

export function isTikTokShortUrl(input: string): boolean {
  const url = readSafeUrl(input);
  return Boolean(
    url
    && TIKTOK_SHORT_HOSTS.has(url.hostname.toLowerCase())
    && /^\/[A-Za-z0-9_-]{2,128}\/?$/.test(url.pathname)
  );
}

export function parseSourceUrl(input: string): SourceReference {
  const url = readSafeUrl(input);
  if (!url) throw new DomainError("INVALID_URL", 400);

  const hostname = url.hostname.toLowerCase();
  if (TIKTOK_SHORT_HOSTS.has(hostname)) {
    if (!isTikTokShortUrl(input)) throw new DomainError("UNSUPPORTED_URL", 400);
    throw new DomainError("SOURCE_UNRESOLVABLE", 422);
  }

  if (TIKTOK_HOSTS.has(hostname)) {
    const match = url.pathname.match(/^\/@[^/]+\/video\/(\d+)\/?$/);
    if (!match) throw new DomainError("UNSUPPORTED_URL", 400);

    return {
      platform: "tiktok",
      externalMediaId: match[1],
      mediaKind: "video",
      normalizedSourceUrl: `https://www.tiktok.com${url.pathname.replace(/\/$/, "")}`
    };
  }

  if (INSTAGRAM_HOSTS.has(hostname)) {
    const match = url.pathname.match(/^\/(p|reel)\/([A-Za-z0-9_-]{1,128})\/?$/);
    if (!match) throw new DomainError("UNSUPPORTED_URL", 400);

    return {
      platform: "instagram",
      externalMediaId: match[2],
      mediaKind: match[1] === "reel" ? "reel" : "post",
      normalizedSourceUrl: `https://www.instagram.com/${match[1]}/${match[2]}/`
    };
  }

  throw new DomainError("UNSUPPORTED_URL", 400);
}
