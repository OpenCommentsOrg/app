import { describe, expect, it } from "vitest";
import { decodeCommentCursor, encodeCommentCursor } from "@/lib/comments/cursor";

describe("comment cursors", () => {
  it("round-trips newest-first keyset values", () => {
    const encoded = encodeCommentCursor({
      createdAt: "2026-08-11T12:00:00.000Z",
      id: "10000000-0000-4000-8000-000000000001"
    });
    expect(decodeCommentCursor(encoded)).toMatchObject({ createdAt: "2026-08-11T12:00:00.000Z" });
  });

  it("rejects invalid cursors", () => {
    expect(() => decodeCommentCursor("e30")).toThrow("That page link is not valid.");
  });
});
