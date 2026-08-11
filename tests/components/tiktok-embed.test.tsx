import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TikTokEmbed, TikTokPlayer } from "@/components/tiktok-embed";

const props = {
  videoId: "7661391085008211221",
  title: "A funny TikTok"
};

describe("TikTokEmbed", () => {
  it("loads the TikTok player immediately", () => {
    const html = renderToStaticMarkup(<TikTokEmbed {...props} />);

    expect(html).not.toContain("Load TikTok video");
    expect(html).toContain("tiktok-player");
    expect(html).toContain("www.tiktok.com/player");
    expect(html).toContain("Loading video…");
  });

  it("renders the responsive player with muted autoplay enabled", () => {
    const html = renderToStaticMarkup(<TikTokPlayer {...props} />);

    expect(html).toContain('class="tiktok-player"');
    expect(html).toContain("/player/v1/7661391085008211221?autoplay=1&amp;muted=1&amp;controls=1&amp;description=1");
    expect(html).toContain('allow="autoplay; encrypted-media; fullscreen; picture-in-picture"');
  });
});
