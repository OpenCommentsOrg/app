import { DomainError } from "@/lib/domain/errors";

type CommentCursor = { v: 1; createdAt: string; id: string };

export function encodeCommentCursor(cursor: Omit<CommentCursor, "v">): string {
  return Buffer.from(JSON.stringify({ v: 1, ...cursor }), "utf8").toString("base64url");
}

export function decodeCommentCursor(value: string | null | undefined): CommentCursor | null {
  if (!value) return null;
  try {
    const cursor = JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as Partial<CommentCursor>;
    if (cursor.v !== 1 || typeof cursor.createdAt !== "string" || Number.isNaN(Date.parse(cursor.createdAt))) throw new Error();
    if (
      typeof cursor.id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(cursor.id)
    ) throw new Error();
    return cursor as CommentCursor;
  } catch {
    throw new DomainError("INVALID_CURSOR", 400, { param: "cursor" });
  }
}
