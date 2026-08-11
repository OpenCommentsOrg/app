import { readdir } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("discussion API route tree", () => {
  it("uses one dynamic name for sibling segments", async () => {
    const entries = await readdir(new URL("../../app/api/discussions/", import.meta.url), { withFileTypes: true });
    const dynamicSegments = entries.filter((entry) => entry.isDirectory() && entry.name.startsWith("[")).map((entry) => entry.name);
    expect(dynamicSegments).toHaveLength(1);
  });
});
