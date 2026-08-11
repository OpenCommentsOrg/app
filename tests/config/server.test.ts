import { describe, expect, it, vi } from "vitest";
import { getSupabaseEnvironment, parseServerEnvironment } from "@/lib/config/server";

vi.mock("server-only", () => ({}));

describe("server Supabase configuration", () => {
  it("accepts current and previous abuse secrets for rotation", () => {
    const environment = parseServerEnvironment({
      APP_URL: "http://localhost:3000",
      PUBLIC_WRITES_ENABLED: "false",
      ABUSE_HMAC_SECRET_CURRENT: "a".repeat(32),
      ABUSE_HMAC_SECRET_PREVIOUS: "b".repeat(32),
      ACTIVATION_HMAC_SECRET: "c".repeat(32)
    });
    expect(environment.abuseHmacSecrets).toEqual(["a".repeat(32), "b".repeat(32)]);
  });

  it("accepts the legacy anonymous key name", () => {
    const environment = getSupabaseEnvironment({
      SUPABASE_URL: "https://project-ref.supabase.co",
      SUPABASE_KEY: "legacy-anon-key",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key"
    });
    expect(environment.anonKey).toBe("legacy-anon-key");
  });

  it("requires all three Supabase connection values", () => {
    expect(() => getSupabaseEnvironment({})).toThrow("SUPABASE_URL is missing");
    expect(() => getSupabaseEnvironment({
      SUPABASE_URL: "https://project-ref.supabase.co"
    })).toThrow("SUPABASE_ANON_KEY is missing");
    expect(() => getSupabaseEnvironment({
      SUPABASE_URL: "https://project-ref.supabase.co",
      SUPABASE_ANON_KEY: "anon-key"
    })).toThrow("SUPABASE_SERVICE_ROLE_KEY is missing");
  });
});
