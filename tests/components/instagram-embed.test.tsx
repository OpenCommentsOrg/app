import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InstagramEmbed, InstagramPlayer } from "@/components/instagram-embed";

describe("InstagramEmbed", () => {
  it("loads a Reel immediately in the official responsive player", () => {
    const html = renderToStaticMarkup(
      <InstagramEmbed mediaId="AbC_123" mediaKind="reel" title="Instagram reel" />
    );

    expect(html).toContain("instagram-player-reel");
    expect(html).toContain("https://www.instagram.com/reel/AbC_123/embed/captioned/");
    expect(html).not.toContain("Load Instagram");
  });

  it("uses the post embed path for regular posts", () => {
    const html = renderToStaticMarkup(
      <InstagramPlayer mediaId="Post_456" mediaKind="post" title="Instagram post" />
    );

    expect(html).toContain("instagram-player-post");
    expect(html).toContain("https://www.instagram.com/p/Post_456/embed/captioned/");
    expect(html).toContain("autoplay; clipboard-write; encrypted-media");
  });
});
