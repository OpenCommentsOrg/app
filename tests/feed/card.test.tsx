import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FeedCard } from "@/components/feed/feed-card";
import { FeedStream } from "@/components/feed/feed-stream";
import type { DiscussionFeedItem } from "@/lib/feed/types";

const item: DiscussionFeedItem = {
  id: "10000000-0000-4000-8000-000000000001",
  sourcePlatform: "instagram",
  externalMediaId: "AbC_123",
  mediaKind: "reel",
  sourceTitle: "The actual source title that continues for far too long in the feed",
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
  it("renders the source media as the feed item instead of the latest comment", () => {
    const html = renderToStaticMarkup(<FeedCard item={item} index={0} total={3} />);

    expect(html).toContain("instagram.com/reel/AbC_123/embed/captioned/?autoplay=1");
    expect(html).toContain("instagram-player instagram-player-reel");
    expect(html).toContain('loading="eager"');
    expect(html).toContain('href="/d/instagram/AbC_123"');
    expect(html).toContain('<h3 title="The actual source title that continues for far too long in the feed"><a class="feed-card-title-link" href="/d/instagram/AbC_123">');
    expect(html).toContain('href="/d/instagram/AbC_123#comment-composer"');
    expect(html).toContain("Join the conversation");
    expect(html).toContain("12 comments");
    expect(html).toContain("The actual source title that...");
    expect(html).not.toContain(">Instagram Reel</h3>");
    expect(html).toContain("Latest comment");
    expect(html).toContain("Look &lt;script&gt;");
    expect(html).toContain("A &amp; B");
    expect(html.indexOf("instagram-player")).toBeLessThan(html.indexOf("Latest comment"));
    expect(html).toContain('aria-label="Previous video" disabled=""');
    expect(html).toContain('aria-label="Next video"');
    expect(html.indexOf("feed-card-pagination")).toBeLessThan(html.indexOf("feed-card-media"));
  });

  it("mounts the current video regardless of its position in the result set", () => {
    const html = renderToStaticMarkup(<FeedCard item={{ ...item, sourcePlatform: "tiktok", mediaKind: "video" }} index={1} total={3} />);

    expect(html).toContain("www.tiktok.com/player/v1/AbC_123");
    expect(html).toContain("tiktok-player");
    expect(html).toContain('data-autoplay-on-scroll="true"');
    expect(html).toContain("02 / 03");
  });

  it("shows a short TikTok caption heading with the full caption in its tooltip", () => {
    const sourceTitle = "My dates ❤️🤭🎉@BeautybySarah 🇺🇸 @Temitope";
    const html = renderToStaticMarkup(
      <FeedCard item={{ ...item, sourcePlatform: "tiktok", mediaKind: "video", sourceTitle }} index={0} total={1} />
    );

    expect(html).toContain(`<h3 title="${sourceTitle}"><a class="feed-card-title-link" href="/d/tiktok/AbC_123">My dates ❤️🤭🎉@BeautybySarah...</a></h3>`);
  });

  it("keeps the generic TikTok heading when a caption is unavailable", () => {
    const html = renderToStaticMarkup(
      <FeedCard item={{ ...item, sourcePlatform: "tiktok", mediaKind: "video", sourceTitle: null }} index={0} total={1} />
    );

    expect(html).toContain('>TikTok Video</a></h3>');
  });

  it("renders only one card and one media iframe in the feed viewer", () => {
    const html = renderToStaticMarkup(
      <FeedStream
        sort="latest"
        initialPage={{ items: [item, { ...item, id: "10000000-0000-4000-8000-000000000002", externalMediaId: "Second_456" }], nextCursor: null, total: 2 }}
      />
    );

    expect(html.match(/class="feed-card"/g)).toHaveLength(1);
    expect(html.match(/<iframe/g)).toHaveLength(1);
    expect(html).toContain("01 / 02");
    expect(html).not.toContain("Second_456");
  });

  it("renders a saved video before it has any comments", () => {
    const html = renderToStaticMarkup(
      <FeedCard item={{ ...item, visibleCommentCount: 0, latestComment: null }} index={0} total={1} />
    );

    expect(html).toContain("Discussion saved");
    expect(html).toContain("No comments yet. Start the conversation.");
    expect(html).toContain("0 comments");
    expect(html).toContain("Be the first to comment");
    expect(html).not.toContain("Latest comment");
  });

  it("locks navigation and shows a loading state while the next embed starts", () => {
    const html = renderToStaticMarkup(
      <FeedCard item={item} index={1} total={3} canPrevious={false} canNext={false} mediaLoading />
    );

    expect(html).toContain("Loading next video…");
    expect(html).toContain('data-loading="true"');
    expect(html).toContain('aria-label="Previous video" disabled=""');
    expect(html).toContain('aria-label="Next video" disabled=""');
    expect(html.match(/<iframe/g)).toHaveLength(1);
  });
});
