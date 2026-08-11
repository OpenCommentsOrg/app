import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnvironment } from "@/lib/config/server";

export type SupabaseServiceConfig = {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
};

function getDefaultConfig(): SupabaseServiceConfig {
  return getSupabaseEnvironment();
}

export class SupabaseService {
  private client?: SupabaseClient;
  private adminClient?: SupabaseClient;

  constructor(private readonly config: SupabaseServiceConfig = getDefaultConfig()) {}

  getClient(): SupabaseClient {
    if (!this.client) {
      this.client = createClient(this.config.url, this.config.anonKey);
    }

    return this.client;
  }

  getAdminClient(): SupabaseClient {
    if (!this.adminClient) {
      this.adminClient = createClient(this.config.url, this.config.serviceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      });
    }

    return this.adminClient;
  }
}

/**
 * The single server-side entry point to Supabase.
 *
 * Use getClient() for requests governed by the anonymous role and
 * getAdminClient() for trusted server-only operations. No application module
 * should construct a Supabase client directly.
 */
const globalSupabase = globalThis as typeof globalThis & {
  openCommentsSupabaseService?: SupabaseService;
};

export const supabase =
  globalSupabase.openCommentsSupabaseService ??= new SupabaseService();
