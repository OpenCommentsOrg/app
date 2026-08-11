import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const migrationPath = fileURLToPath(
  new URL("../../supabase/migrations/202608110001_comment_feed_foundation.sql", import.meta.url)
);
const migration = readFileSync(migrationPath, "utf8");

describe("comment feed migration", () => {
  it("adds a partial visible-comment index without replacing source tables", () => {
    expect(migration).toMatch(/create index if not exists comments_visible_feed_idx/i);
    expect(migration).toMatch(/where moderation_status = 'visible'/i);
    expect(migration).not.toMatch(/drop table|truncate table/i);
  });

  it("keeps moderation procedures unavailable to public web roles", () => {
    expect(migration).toMatch(/revoke all on function public\.moderate_comment[\s\S]+from public, anon, authenticated/i);
    expect(migration).toMatch(/revoke all on function public\.moderate_discussion[\s\S]+from public, anon, authenticated/i);
    expect(migration).toMatch(/revoke all on function public\.moderate_report[\s\S]+from public, anon, authenticated/i);
  });
});
