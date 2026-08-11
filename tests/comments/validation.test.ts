import { describe, expect, it } from "vitest";
import { normalizeCommentInput, normalizeReportDetail, unicodeLength } from "@/lib/comments/validation";

describe("comment validation", () => {
  it("normalizes NFC, trims values, and turns a blank name into anonymous", () => {
    expect(normalizeCommentInput({ name: "  ", body: "  cafe\u0301  " })).toEqual({ name: null, body: "café" });
  });

  it("counts Unicode code points rather than UTF-16 units", () => {
    expect(unicodeLength("👩🏽‍💻")).toBe(4);
  });

  it("rejects control characters, honeypots, overlong bodies, and link spam", () => {
    expect(normalizeCommentInput({ body: "hello\u0000" })).toBeNull();
    expect(normalizeCommentInput({ body: "hello", website: "bot.example" })).toBeNull();
    expect(normalizeCommentInput({ body: "a".repeat(501) })).toBeNull();
    expect(normalizeCommentInput({ body: "https://a.test https://b.test https://c.test https://d.test" })).toBeNull();
  });

  it("accepts plain-text HTML-looking content without interpreting it", () => {
    expect(normalizeCommentInput({ body: "<img src=x onerror=alert(1)>" })?.body).toBe("<img src=x onerror=alert(1)>");
  });

  it("normalizes optional report detail", () => {
    expect(normalizeReportDetail("  context  ")).toBe("context");
    expect(normalizeReportDetail(" ")).toBeNull();
    expect(normalizeReportDetail("x".repeat(501))).toBeUndefined();
  });
});
