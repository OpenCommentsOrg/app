import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import test from "node:test";

test("discussion API uses one name for each dynamic path segment", async () => {
  const entries = await readdir(new URL(".", import.meta.url), { withFileTypes: true });
  const dynamicSegments = entries
    .filter((entry) => entry.isDirectory() && /^\[.*\]$/.test(entry.name))
    .map((entry) => entry.name);

  assert.ok(
    dynamicSegments.length <= 1,
    `conflicting sibling dynamic segments: ${dynamicSegments.join(", ")}`
  );
});
