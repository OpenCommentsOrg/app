import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/config/server", () => ({
  getServerEnvironment: () => ({ APP_URL: "http://localhost", publicWritesEnabled: true })
}));

vi.mock("@/lib/abuse/identity", () => ({
  getAbuseIdentity: () => "test-identity"
}));

vi.mock("@/lib/abuse/repository", () => ({
  consumeDiscussionCreateLimit: vi.fn()
}));

vi.mock("@/lib/discussions/repository", () => ({
  createOrGetDiscussion: vi.fn()
}));

import { POST } from "@/app/api/discussions/route";
import { createOrGetDiscussion } from "@/lib/discussions/repository";

function jsonRequest(body: unknown): NextRequest {
  return new Request("http://localhost/api/discussions", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost" },
    body: JSON.stringify(body)
  }) as NextRequest;
}

describe("POST /api/discussions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "log").mockImplementation(() => undefined);
  });

  it("saves a pasted video before returning its discussion URL", async () => {
    vi.mocked(createOrGetDiscussion).mockResolvedValue({
      created: true,
      discussion: {
        id: "10000000-0000-4000-8000-000000000001",
        sourcePlatform: "tiktok",
        externalMediaId: "7481234567890",
        mediaKind: "video",
        normalizedSourceUrl: "https://www.tiktok.com/@creator/video/7481234567890",
        lifecycle: "active",
        createdAt: "2026-08-11T12:00:00.000Z"
      }
    });

    const response = await POST(jsonRequest({
      url: "https://www.tiktok.com/@creator/video/7481234567890?lang=en"
    }));

    expect(response.status).toBe(201);
    expect(createOrGetDiscussion).toHaveBeenCalledWith({
      platform: "tiktok",
      externalMediaId: "7481234567890",
      mediaKind: "video",
      normalizedSourceUrl: "https://www.tiktok.com/@creator/video/7481234567890"
    });
    await expect(response.json()).resolves.toMatchObject({
      discussionUrl: "/d/tiktok/7481234567890"
    });
  });

  it("classifies an empty URL as invalid input, not malformed JSON", async () => {
    const response = await POST(jsonRequest({ url: "" }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: "INVALID_URL",
        message: "Enter a complete HTTPS URL."
      }
    });
  });

  it("still rejects a structurally invalid JSON payload", async () => {
    const response = await POST(jsonRequest({}));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: { code: "INVALID_JSON" } });
  });
});
