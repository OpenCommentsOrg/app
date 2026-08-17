import { describe, expect, it } from "vitest";
import { decodeFeedCursor, encodeFeedCursor } from "@/lib/feed/cursor";
import { calculateTrendingScore } from "@/lib/feed/ranking";
import { parseFeedSort } from "@/lib/feed/types";

const id = "10000000-0000-4000-8000-000000000001";

describe("feed contracts", () => {
  it("defaults unknown sort values to latest", () => {
    expect(parseFeedSort(undefined)).toBe("latest");
    expect(parseFeedSort("latest")).toBe("latest");
    expect(parseFeedSort("popular")).toBe("latest");
  });

  it("weights the last 24 hours five times more than older weekly activity", () => {
    expect(calculateTrendingScore(3, 4)).toBe(19);
  });

  it("round-trips a versioned snapshot cursor", () => {
    const encoded = encodeFeedCursor({
      sort: "trending",
      snapshotAt: "2026-08-11T12:00:00.000Z",
      score: 11,
      count: 5,
      lastActivityAt: "2026-08-11T11:00:00.000Z",
      id
    });
    expect(decodeFeedCursor(encoded, "trending")).toMatchObject({ score: 11, count: 5, id });
  });

  it("rejects malformed and cross-sort cursors", () => {
    expect(() => decodeFeedCursor("not-a-cursor", "trending")).toThrow("That page link is not valid.");
    const encoded = encodeFeedCursor({
      sort: "latest",
      snapshotAt: "2026-08-11T12:00:00.000Z",
      score: 0,
      count: 1,
      lastActivityAt: "2026-08-11T11:00:00.000Z",
      id
    });
    expect(() => decodeFeedCursor(encoded, "trending")).toThrow("That page link is not valid.");
  });

  it("accepts cursors for discussions without comments", () => {
    const encoded = encodeFeedCursor({
      sort: "latest",
      snapshotAt: "2026-08-11T12:00:00.000Z",
      score: 0,
      count: 0,
      lastActivityAt: "2026-08-11T11:00:00.000Z",
      id
    });
    expect(decodeFeedCursor(encoded, "latest")).toMatchObject({ count: 0, id });
  });
});
