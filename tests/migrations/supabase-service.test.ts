import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const migrationPath = fileURLToPath(
  new URL("../../supabase/migrations/202608110002_supabase_service_rpcs.sql", import.meta.url)
);
const migration = readFileSync(migrationPath, "utf8");

describe("Supabase service RPC migration", () => {
  it("keeps transactional write and feed functions private to the service role", () => {
    for (const functionName of [
      "consume_discussion_create_limit",
      "create_public_comment",
      "create_public_report",
      "list_discussion_feed"
    ]) {
      expect(migration).toMatch(new RegExp(`revoke all on function public\\.${functionName}`, "i"));
      expect(migration).toMatch(new RegExp(`grant execute on function public\\.${functionName}[\\s\\S]+to service_role`, "i"));
    }
  });

  it("retains transaction-scoped locks for anonymous abuse controls", () => {
    expect(migration).toMatch(/pg_advisory_xact_lock/i);
    expect(migration).toMatch(/security definer/i);
  });

});
