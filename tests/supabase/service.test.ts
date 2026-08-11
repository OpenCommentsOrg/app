import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn((url: string, key: string) => ({ url, key })),
  getSupabaseEnvironment: vi.fn(() => ({
    url: "https://project-ref.supabase.co",
    anonKey: "anon-key",
    serviceRoleKey: "service-role-key"
  }))
}));

vi.mock("server-only", () => ({}));
vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.createClient }));
vi.mock("@/lib/config/server", () => ({ getSupabaseEnvironment: mocks.getSupabaseEnvironment }));

import { supabase } from "@/lib/supabase/service";

describe("Supabase service", () => {
  it("lazily reuses separate anonymous and admin clients", () => {
    const client = supabase.getClient();
    const adminClient = supabase.getAdminClient();

    expect(supabase.getClient()).toBe(client);
    expect(supabase.getAdminClient()).toBe(adminClient);
    expect(mocks.createClient).toHaveBeenNthCalledWith(
      1,
      "https://project-ref.supabase.co",
      "anon-key"
    );
    expect(mocks.createClient).toHaveBeenNthCalledWith(2, "https://project-ref.supabase.co", "service-role-key", {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
    expect(mocks.createClient).toHaveBeenCalledTimes(2);
  });
});
