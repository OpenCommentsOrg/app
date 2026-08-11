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

function jsonRequest(body: unknown): NextRequest {
  return new Request("http://localhost/api/discussions", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost" },
    body: JSON.stringify(body)
  }) as NextRequest;
}

describe("POST /api/discussions", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "log").mockImplementation(() => undefined);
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
