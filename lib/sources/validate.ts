import { DomainError } from "@/lib/domain/errors";
import { isTikTokShortUrl, parseSourceUrl } from "@/lib/sources/parse";

export function getSourceUrlValidationMessage(input: string): string | null {
  if (isTikTokShortUrl(input)) return null;

  try {
    parseSourceUrl(input);
    return null;
  } catch (error) {
    if (error instanceof DomainError) return error.message;
    throw error;
  }
}
