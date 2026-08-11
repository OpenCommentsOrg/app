import { DomainError } from "@/lib/domain/errors";
import type { FeedSort } from "./types";

export type FeedCursor = {
  v: 1;
  sort: FeedSort;
  snapshotAt: string;
  score: number;
  count: number;
  lastActivityAt: string;
  id: string;
};

export function encodeFeedCursor(cursor: Omit<FeedCursor, "v">): string {
  return Buffer.from(JSON.stringify({ v: 1, ...cursor }), "utf8").toString("base64url");
}

export function decodeFeedCursor(value: string | null | undefined, sort: FeedSort): FeedCursor | null {
  if (!value) return null;
  try {
    const cursor = JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as Partial<FeedCursor>;
    if (cursor.v !== 1 || cursor.sort !== sort) throw new Error();
    if (typeof cursor.snapshotAt !== "string" || Number.isNaN(Date.parse(cursor.snapshotAt))) throw new Error();
    if (typeof cursor.lastActivityAt !== "string" || Number.isNaN(Date.parse(cursor.lastActivityAt))) throw new Error();
    if (!Number.isSafeInteger(cursor.score) || cursor.score! < 0) throw new Error();
    if (!Number.isSafeInteger(cursor.count) || cursor.count! < 1) throw new Error();
    if (
      typeof cursor.id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(cursor.id)
    ) throw new Error();
    return cursor as FeedCursor;
  } catch {
    throw new DomainError("INVALID_CURSOR", 400, { param: "cursor" });
  }
}
