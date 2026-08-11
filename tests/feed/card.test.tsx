import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FeedCard } from "@/components/feed/feed-card";
import type { DiscussionFeedItem } from "@/lib/feed/types";

const item: DiscussionFeedItem = {
  id: "10000000-0000-4000-8000-000000000001",
  sourcePlatform: "instagram",
  externalMediaId: "AbC_123",
  mediaKind: "reel",
  visibleCommentCount: 12,
  lastActivityAt: "2026-08-11T12:00:00.000Z",
  trendingScore: 31,
  latestComment: {
    id: "20000000-0000-4000-8000-000000000001",
    name: "A & B",
    body: "Look <script>alert('no')</script> — this stays text.",
    createdAt: "2026-08-11T12:00:00.000Z"
  }
};

describe("FeedCard", () => {
  it("renders escaped conversation data and only a canonical discussion link", () => {
    const html = renderToStaticMarkup(<FeedCard item={item} index={0} />);
    expect(html).toContain("Look &lt;script&gt;alert(&#x27;no&#x27;)&lt;/script&gt;");
    expect(html).toContain('href="/d/instagram/AbC_123"');
    expect(html).toContain("12 comments");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("instagram.com");
  });
});
