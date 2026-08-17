import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/feed/repository", () => ({ listFeed: vi.fn() }));

import { GET } from "@/app/api/feed/route";
import { listFeed } from "@/lib/feed/repository";

describe("GET /api/feed", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listFeed).mockResolvedValue({ items: [], nextCursor: null, total: 0 });
  });

  it("uses latest when the sort parameter is omitted", async () => {
    const response = await GET(new NextRequest("http://localhost/api/feed"));

    expect(response.status).toBe(200);
    expect(listFeed).toHaveBeenCalledWith({ sort: "latest", cursor: null, limit: 20 });
  });

  it("preserves an explicit supported sort", async () => {
    await GET(new NextRequest("http://localhost/api/feed?sort=trending&limit=6"));

    expect(listFeed).toHaveBeenCalledWith({ sort: "trending", cursor: null, limit: 6 });
  });
});
