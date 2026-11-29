import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CommentsSection } from "@/components/comments/comments-section";

describe("CommentsSection reactions", () => {
  it("accepts reactions through the textarea and renders supported GIF comments", () => {
    const html = renderToStaticMarkup(
      <CommentsSection
        discussionId="10000000-0000-4000-8000-000000000001"
        platform="tiktok"
        mediaId="123"
        canonicalUrl="https://www.imustcomment.space/d/tiktok/123"
        initialPage={{
          total: 1,
          nextCursor: null,
          items: [{
            id: "20000000-0000-4000-8000-000000000001",
            discussionId: "10000000-0000-4000-8000-000000000001",
            name: null,
            body: "Perfect 😂\nhttps://media.giphy.com/media/abc/giphy.gif",
            createdAt: "2026-08-11T12:00:00.000Z",
            parentCommentId: null,
            parentComment: null
          }]
        }}
      />
    );

    expect(html).toContain("Type or paste text, emoji, stickers, or a direct GIPHY/Tenor GIF link…");
    expect(html).not.toContain('aria-label="Emoji"');
    expect(html).not.toContain('aria-label="Stickers"');
    expect(html).not.toContain('class="comment-gif-toggle"');
    expect(html).toContain('src="https://media.giphy.com/media/abc/giphy.gif"');
    expect(html).toContain("Perfect 😂");
  });
});
