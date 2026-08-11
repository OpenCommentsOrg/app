import { describe, expect, it } from "vitest";
import { getSourceUrlValidationMessage } from "@/lib/sources/validate";

describe("getSourceUrlValidationMessage", () => {
  it.each(["", "not a url", "http://www.tiktok.com/@creator/video/123"])(
    "asks for a complete HTTPS URL for %j",
    (input) => {
      expect(getSourceUrlValidationMessage(input)).toBe("Enter a complete HTTPS URL.");
    }
  );

  it("explains when a URL is not a supported post", () => {
    expect(getSourceUrlValidationMessage("https://example.com/video/123")).toBe(
      "That link is not a supported TikTok video or Instagram post."
    );
  });

  it.each([
    "https://www.tiktok.com/@creator/video/7481234567890",
    "https://vt.tiktok.com/ZS43h3CWj/",
    "https://vm.tiktok.com/ZM123/",
    "https://www.instagram.com/reel/XYZ-987/"
  ])("accepts a supported source URL %s", (input) => {
    expect(getSourceUrlValidationMessage(input)).toBeNull();
  });
});
