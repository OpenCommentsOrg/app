import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const migrationPath = fileURLToPath(
  new URL("../../supabase/migrations/202608110003_include_saved_discussions_in_feed.sql", import.meta.url)
);
const migration = readFileSync(migrationPath, "utf8");

describe("saved discussions feed migration", () => {
  it("includes active discussions without visible comments", () => {
    expect(migration).toMatch(/from discussions as d\s+left join comments as c/i);
    expect(migration).toMatch(/count\(c\.id\)::int as visible_comment_count/i);
    expect(migration).toMatch(/left join lateral/i);
    expect(migration).toMatch(/d\.created_at <= p_snapshot_at/i);
  });

  it("keeps the feed function restricted to the service role", () => {
    expect(migration).toMatch(/revoke all on function public\.list_discussion_feed[\s\S]+from public, anon, authenticated/i);
    expect(migration).toMatch(/grant execute on function public\.list_discussion_feed[\s\S]+to service_role/i);
  });
});
