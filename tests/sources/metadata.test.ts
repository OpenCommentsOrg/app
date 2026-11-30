import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Discussion } from "@/lib/discussions/types";

vi.mock("server-only", () => ({}));

import { getSourceMetadata } from "@/lib/sources/metadata";

const discussion: Discussion = {
  id: "10000000-0000-4000-8000-000000000001",
  sourcePlatform: "tiktok",
  externalMediaId: "7713438250379087124",
  mediaKind: "video",
  normalizedSourceUrl: "https://www.tiktok.com/@anaglo394/video/7713438250379087124",
  lifecycle: "active",
  createdAt: "2026-08-11T12:00:00.000Z"
};

const emptyMetadata = { title: null, authorName: null, authorUrl: null, thumbnailUrl: null };

function videoPage(desc: unknown, id = discussion.externalMediaId): Response {
  const data = { __DEFAULT_SCOPE__: { "webapp.video-detail": { itemInfo: { itemStruct: { id, desc } } } } };
  return new Response(`<html><script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">${JSON.stringify(data)}</script></html>`);
}

describe("getSourceMetadata", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it("uses the oEmbed title without fetching the video page", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ title: "  Original caption ❤️  ", author_name: "Creator" }));

    await expect(getSourceMetadata(discussion)).resolves.toMatchObject({ title: "Original caption ❤️", authorName: "Creator" });
    expect(fetchMock).toHaveBeenCalledOnce();
    const endpoint = new URL(String(fetchMock.mock.calls[0][0]));
    expect(endpoint.origin + endpoint.pathname).toBe("https://www.tiktok.com/oembed");
    expect(endpoint.searchParams.get("url")).toBe(discussion.normalizedSourceUrl);
  });

  it.each([undefined, "", " \n "])("reads the matching video's caption when oEmbed title is %j", async (title) => {
    fetchMock.mockResolvedValueOnce(Response.json({ title, author_name: "Creator", thumbnail_url: "https://example.com/cover.jpg" }));
    fetchMock.mockResolvedValueOnce(videoPage("My dates ❤️🤭🎉@BeautybySarah 🇺🇸 @Temitope \n"));

    await expect(getSourceMetadata(discussion)).resolves.toEqual({
      title: "My dates ❤️🤭🎉@BeautybySarah 🇺🇸 @Temitope",
      authorName: "Creator",
      authorUrl: null,
      thumbnailUrl: "https://example.com/cover.jpg"
    });
    expect(fetchMock).toHaveBeenLastCalledWith(discussion.normalizedSourceUrl, {
      next: { revalidate: 21600 },
      signal: expect.any(AbortSignal),
      redirect: "error"
    });
  });

  it.each(["http error", "invalid json", "timeout"])("still reads the caption after an oEmbed %s", async (failure) => {
    if (failure === "timeout") fetchMock.mockRejectedValueOnce(new DOMException("Timed out", "TimeoutError"));
    else fetchMock.mockResolvedValueOnce(new Response(failure === "invalid json" ? "invalid" : "", { status: failure === "http error" ? 503 : 200 }));
    fetchMock.mockResolvedValueOnce(videoPage("The video caption"));

    await expect(getSourceMetadata(discussion)).resolves.toEqual({ ...emptyMetadata, title: "The video caption" });
  });

  it.each(["", " \n ", null, 123])("ignores an unavailable or invalid page caption %j", async (caption) => {
    fetchMock.mockResolvedValueOnce(Response.json({}));
    fetchMock.mockResolvedValueOnce(videoPage(caption));

    await expect(getSourceMetadata(discussion)).resolves.toEqual(emptyMetadata);
  });

  it("ignores captions belonging to another video", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({}));
    fetchMock.mockResolvedValueOnce(videoPage("Unrelated caption", "123456789"));

    await expect(getSourceMetadata(discussion)).resolves.toEqual(emptyMetadata);
  });

  it.each([
    "<html>No structured data</html>",
    '<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__">invalid json</script>',
    '<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__">null</script>',
    '<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__">{}</script>'
  ])("handles missing or malformed page data", async (html) => {
    fetchMock.mockResolvedValueOnce(Response.json({}));
    fetchMock.mockResolvedValueOnce(new Response(html));

    await expect(getSourceMetadata(discussion)).resolves.toEqual(emptyMetadata);
  });

  it.each(["http error", "network error", "timeout"])("preserves oEmbed metadata after a page %s", async (failure) => {
    fetchMock.mockResolvedValueOnce(Response.json({ author_name: "Creator" }));
    if (failure === "http error") fetchMock.mockResolvedValueOnce(new Response("", { status: 503 }));
    else fetchMock.mockRejectedValueOnce(new DOMException(failure, failure === "timeout" ? "TimeoutError" : "NetworkError"));

    await expect(getSourceMetadata(discussion)).resolves.toEqual({ ...emptyMetadata, authorName: "Creator" });
  });

  it("does not fetch an unrelated source URL as the page fallback", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({}));

    await expect(getSourceMetadata({ ...discussion, normalizedSourceUrl: "https://example.com/video/123" })).resolves.toEqual(emptyMetadata);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("does not fetch a page whose URL refers to another video", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({}));

    await expect(getSourceMetadata({ ...discussion, externalMediaId: "123456789" })).resolves.toEqual(emptyMetadata);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("leaves Instagram metadata unchanged", async () => {
    await expect(getSourceMetadata({ ...discussion, sourcePlatform: "instagram" })).resolves.toEqual(emptyMetadata);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
