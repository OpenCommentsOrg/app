import { DomainError } from "@/lib/domain/errors";
import { parseSourceUrl } from "@/lib/sources/parse";

export function getSourceUrlValidationMessage(input: string): string | null {
  try {
    parseSourceUrl(input);
    return null;
  } catch (error) {
    if (error instanceof DomainError) return error.message;
    throw error;
  }
}
