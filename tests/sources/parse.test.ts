import { describe, expect, it } from "vitest";
import { DomainError } from "@/lib/domain/errors";
import { parseSourceUrl } from "@/lib/sources/parse";

describe("parseSourceUrl", () => {
  it("parses and normalizes direct TikTok videos", () => {
    expect(parseSourceUrl("https://www.tiktok.com/@creator/video/7481234567890?lang=en#x")).toEqual({
      platform: "tiktok",
      externalMediaId: "7481234567890",
      mediaKind: "video",
      normalizedSourceUrl: "https://www.tiktok.com/@creator/video/7481234567890"
    });
  });

  it.each([
    ["https://instagram.com/p/AbC_123/?igsh=abc", "post"],
    ["https://www.instagram.com/reel/XYZ-987/", "reel"]
  ])("parses Instagram source %s", (input, mediaKind) => {
    expect(parseSourceUrl(input)).toMatchObject({
      platform: "instagram",
      externalMediaId: input.includes("AbC") ? "AbC_123" : "XYZ-987",
      mediaKind
    });
  });

  it.each([
    "http://www.tiktok.com/@creator/video/123",
    "https://example.com/@creator/video/123",
    "https://www.instagram.com/stories/creator/123",
    "not a url"
  ])("rejects unsupported or unsafe input %s", (input) => {
    expect(() => parseSourceUrl(input)).toThrow(DomainError);
  });

  it("fails closed for short links", () => {
    expect(() => parseSourceUrl("https://vm.tiktok.com/ZM123/")).toThrowError(
      expect.objectContaining({ code: "SOURCE_UNRESOLVABLE" })
    );
  });
});
