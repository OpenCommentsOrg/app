import { createClient } from "@supabase/supabase-js";

export function flag(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

export function requiredFlag(name) {
  const value = flag(name);
  if (!value) throw new Error(`Missing --${name}`);
  return value;
}

export function operatorIdentity() {
  const value = process.env.OPERATOR_IDENTITY?.trim();
  if (!value) throw new Error("OPERATOR_IDENTITY is required");
  return value;
}

let client;

export function supabaseClient() {
  if (client) return client;
  if (!process.env.SUPABASE_URL) throw new Error("SUPABASE_URL is required");
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required");
  client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  return client;
}

export function assertSupabaseResult(error) {
  if (error) throw new Error(error.message);
}

export function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function run(operation) {
  try {
    await operation();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Moderation command failed");
    process.exitCode = 1;
  }
}
