import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { arePublicIpAddresses, isPublicIpAddress, resolveSourceUrl } from "@/lib/sources/resolve";

describe("resolveSourceUrl", () => {
  it("resolves a TikTok mobile share link to its canonical video", async () => {
    const readRedirect = vi.fn().mockResolvedValue(
      "https://www.tiktok.com/@bigabe0/video/7672137032667270431?_r=1"
    );

    await expect(resolveSourceUrl("https://vt.tiktok.com/ZS43h3CWj/", {
      shortLinksEnabled: true,
      readRedirect
    })).resolves.toEqual({
      platform: "tiktok",
      externalMediaId: "7672137032667270431",
      mediaKind: "video",
      normalizedSourceUrl: "https://www.tiktok.com/@bigabe0/video/7672137032667270431"
    });
    expect(readRedirect).toHaveBeenCalledOnce();
  });

  it("fails closed when short links are disabled", async () => {
    await expect(resolveSourceUrl("https://vt.tiktok.com/ZS43h3CWj/", {
      shortLinksEnabled: false
    })).rejects.toMatchObject({ code: "SOURCE_UNRESOLVABLE" });
  });

  it("rejects redirects outside the TikTok allowlist", async () => {
    await expect(resolveSourceUrl("https://vt.tiktok.com/ZS43h3CWj/", {
      shortLinksEnabled: true,
      readRedirect: vi.fn().mockResolvedValue("https://example.com/video/123")
    })).rejects.toMatchObject({ code: "SOURCE_UNRESOLVABLE" });
  });

  it("supports a short-host redirect chain before the canonical video", async () => {
    const readRedirect = vi.fn()
      .mockResolvedValueOnce("https://vm.tiktok.com/AnotherCode/")
      .mockResolvedValueOnce("https://www.tiktok.com/@creator/video/7481234567890");

    await expect(resolveSourceUrl("https://vt.tiktok.com/ZS43h3CWj/", {
      shortLinksEnabled: true,
      readRedirect
    })).resolves.toMatchObject({ externalMediaId: "7481234567890" });
    expect(readRedirect).toHaveBeenCalledTimes(2);
  });

  it("maps network failures to the stable short-link error", async () => {
    await expect(resolveSourceUrl("https://vt.tiktok.com/ZS43h3CWj/", {
      shortLinksEnabled: true,
      readRedirect: vi.fn().mockRejectedValue(new Error("socket failed"))
    })).rejects.toMatchObject({ code: "SOURCE_UNRESOLVABLE" });
  });

  it("stops redirect loops after three hops", async () => {
    const readRedirect = vi.fn().mockResolvedValue("https://vm.tiktok.com/AnotherCode/");
    await expect(resolveSourceUrl("https://vt.tiktok.com/ZS43h3CWj/", {
      shortLinksEnabled: true,
      readRedirect
    })).rejects.toMatchObject({ code: "SOURCE_UNRESOLVABLE" });
    expect(readRedirect).toHaveBeenCalledTimes(3);
  });
});

describe("isPublicIpAddress", () => {
  it.each([
    "0.0.0.0", "10.0.0.1", "100.64.0.1", "127.0.0.1", "169.254.1.1",
    "172.16.0.1", "192.168.1.1", "198.51.100.1", "224.0.0.1", "::1",
    "::ffff:127.0.0.1", "2001:db8::1", "fc00::1", "fe80::1"
  ])("rejects non-public address %s", (address) => {
    expect(isPublicIpAddress(address)).toBe(false);
  });

  it.each(["1.1.1.1", "8.8.8.8", "2606:4700:4700::1111"])(
    "accepts public address %s",
    (address) => expect(isPublicIpAddress(address)).toBe(true)
  );

  it("rejects an empty or mixed public/private DNS answer", () => {
    expect(arePublicIpAddresses([])).toBe(false);
    expect(arePublicIpAddresses(["1.1.1.1", "127.0.0.1"])).toBe(false);
    expect(arePublicIpAddresses(["1.1.1.1", "2606:4700:4700::1111"])).toBe(true);
  });
});
