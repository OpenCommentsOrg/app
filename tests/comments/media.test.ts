import { describe, expect, it } from "vitest";
import { isStickerOnly, normalizeGifUrl, parseCommentContent } from "@/lib/comments/media";

describe("comment media", () => {
  it("accepts direct HTTPS GIFs from GIPHY and Tenor", () => {
    expect(normalizeGifUrl("https://media.giphy.com/media/abc/giphy.gif")).toBe("https://media.giphy.com/media/abc/giphy.gif");
    expect(normalizeGifUrl("https://media.tenor.com/abc/tenor.gif")).toBe("https://media.tenor.com/abc/tenor.gif");
  });

  it("rejects arbitrary, insecure, and non-GIF media", () => {
    expect(normalizeGifUrl("https://example.com/reaction.gif")).toBeNull();
    expect(normalizeGifUrl("http://media.giphy.com/media/abc/giphy.gif")).toBeNull();
    expect(normalizeGifUrl("https://media.giphy.com/media/abc/image.png")).toBeNull();
  });

  it("separates a supported GIF from comment text", () => {
    expect(parseCommentContent("Love this 😂\nhttps://media.tenor.com/abc/tenor.gif")).toEqual({
      text: "Love this 😂",
      gifUrl: "https://media.tenor.com/abc/tenor.gif",
      stickerOnly: false
    });
  });

  it("recognizes short emoji-only comments as stickers", () => {
    expect(isStickerOnly("🔥🔥")).toBe(true);
    expect(isStickerOnly("That was fire 🔥")).toBe(false);
  });
});
