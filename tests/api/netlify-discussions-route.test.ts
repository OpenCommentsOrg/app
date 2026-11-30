import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { createOrGetDiscussion, consumeDiscussionCreateLimit, readRedirect } = vi.hoisted(() => ({
  createOrGetDiscussion: vi.fn(),
  consumeDiscussionCreateLimit: vi.fn(),
  readRedirect: vi.fn()
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/discussions/repository", () => ({ createOrGetDiscussion }));
vi.mock("@/lib/abuse/repository", () => ({ consumeDiscussionCreateLimit }));
vi.mock("@/lib/sources/resolve", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/sources/resolve")>();
  return {
    ...actual,
    resolveSourceUrl: (input: string, options: { shortLinksEnabled: boolean }) =>
      actual.resolveSourceUrl(input, { ...options, readRedirect })
  };
});

const siteUrl = "https://imustcomment.space";
const shortUrl = "https://vt.tiktok.com/ZSsaFBYYu/";
const sourceUrl = "https://www.tiktok.com/@anaglo394/video/7713438250379087124";

function request(headers: Record<string, string> = {}, body = JSON.stringify({ url: shortUrl })) {
  return new NextRequest(`${siteUrl}/api/discussions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: siteUrl,
      "x-nf-client-connection-ip": "203.0.113.42",
      ...headers
    },
    body
  });
}

describe("discussion creation on Netlify", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_URL", "https://www.imustcomment.space");
    vi.stubEnv("SITE_ID", "test-netlify-site");
    vi.stubEnv("URL", siteUrl);
    vi.stubEnv("PUBLIC_WRITES_ENABLED", "true");
    vi.stubEnv("SHORT_LINKS_ENABLED", "true");
    vi.stubEnv("ABUSE_HMAC_SECRET_CURRENT", "a".repeat(32));
    vi.stubEnv("ABUSE_HMAC_SECRET_PREVIOUS", undefined);
    vi.stubEnv("ACTIVATION_HMAC_SECRET", "b".repeat(32));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    readRedirect.mockResolvedValue(`${sourceUrl}?_r=1`);
    consumeDiscussionCreateLimit.mockResolvedValue(undefined);
    createOrGetDiscussion.mockResolvedValue({
      created: true,
      discussion: {
        id: "10000000-0000-4000-8000-000000000001",
        sourcePlatform: "tiktok",
        externalMediaId: "7713438250379087124",
        mediaKind: "video",
        normalizedSourceUrl: sourceUrl,
        lifecycle: "active",
        createdAt: "2026-11-30T12:00:00.000Z"
      }
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("opens the reported short link from the primary domain and applies the IP limit", async () => {
    const { POST } = await import("@/app/api/discussions/route");
    const response = await POST(request());

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      discussionUrl: "/d/tiktok/7713438250379087124"
    });
    expect(consumeDiscussionCreateLimit).toHaveBeenCalledOnce();
    expect(consumeDiscussionCreateLimit.mock.calls[0][0].currentFingerprint).toEqual(
      createHmac("sha256", "a".repeat(32))
        .update(`${new Date().toISOString().slice(0, 10)}\0${"203.0.113.42"}`).digest()
    );
    expect(readRedirect.mock.calls[0][0].toString()).toBe(shortUrl);
    expect(createOrGetDiscussion).toHaveBeenCalledWith({
      platform: "tiktok",
      externalMediaId: "7713438250379087124",
      mediaKind: "video",
      normalizedSourceUrl: sourceUrl
    });
  });

  it("uses Netlify's primary URL for canonical metadata as well as origin checks", async () => {
    const { getServerEnvironment } = await import("@/lib/config/server");
    expect(getServerEnvironment().APP_URL).toBe(siteUrl);
  });

  it("keeps APP_URL outside Netlify even if a generic URL variable exists", async () => {
    vi.stubEnv("SITE_ID", undefined);
    const { getServerEnvironment } = await import("@/lib/config/server");
    expect(getServerEnvironment().APP_URL).toBe("https://www.imustcomment.space");
  });

  it("validates the platform URL before using it", async () => {
    vi.stubEnv("URL", "not-a-url");
    const { getServerEnvironment } = await import("@/lib/config/server");
    expect(() => getServerEnvironment()).toThrow("Invalid server configuration: APP_URL");
  });

  it.each(["https://foreign.example", "https://www.imustcomment.space", "null", ""])(
    "rejects the nonmatching origin %s before consuming an IP allowance",
    async (origin) => {
      const { POST } = await import("@/app/api/discussions/route");
      const response = await POST(request({ origin, host: "foreign.example", "x-forwarded-host": "foreign.example" }));
      expect(response.status).toBe(400);
      expect(consumeDiscussionCreateLimit).not.toHaveBeenCalled();
      expect(createOrGetDiscussion).not.toHaveBeenCalled();
    }
  );

  it("still rejects malformed JSON on the correct origin", async () => {
    const { POST } = await import("@/app/api/discussions/route");
    const response = await POST(request({}, "{"));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: { code: "INVALID_JSON" } });
    expect(createOrGetDiscussion).not.toHaveBeenCalled();
  });

  it.each(["", "not-an-ip", "203.0.113.42, 198.51.100.1"])(
    "fails closed for an absent or invalid Netlify client IP (%s)",
    async (ip) => {
      const { POST } = await import("@/app/api/discussions/route");
      const response = await POST(request({
        "x-nf-client-connection-ip": ip,
        "x-real-ip": "198.51.100.1",
        "x-forwarded-for": "198.51.100.1"
      }));
      expect(response.status).toBe(503);
      await expect(response.json()).resolves.toMatchObject({ error: { code: "CLIENT_IP_UNAVAILABLE" } });
      expect(consumeDiscussionCreateLimit).not.toHaveBeenCalled();
    }
  );

  it("ignores spoofed generic IP headers on Netlify", async () => {
    const { getAbuseIdentity } = await import("@/lib/abuse/identity");
    const original = getAbuseIdentity(request());
    const spoofed = getAbuseIdentity(request({ "x-real-ip": "198.51.100.1", "x-forwarded-for": "198.51.100.1" }));
    expect(spoofed.currentFingerprint).toEqual(original.currentFingerprint);
  });

  it("preserves the Vercel client IP path outside Netlify", async () => {
    vi.stubEnv("SITE_ID", undefined);
    const { getAbuseIdentity } = await import("@/lib/abuse/identity");
    expect(() => getAbuseIdentity(request({ "x-real-ip": "198.51.100.1" }))).not.toThrow();
    expect(() => getAbuseIdentity(request())).toThrow("Posting is temporarily unavailable.");
  });
});
