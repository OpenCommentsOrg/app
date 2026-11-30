import "server-only";
import { z } from "zod";

const serverEnvironmentSchema = z.object({
  APP_URL: z.string().url().refine((value) => value.startsWith("http://") || value.startsWith("https://")),
  PRODUCT_NAME: z.string().trim().min(1).max(100).default("imustcomment"),
  PUBLIC_WRITES_ENABLED: z.enum(["true", "false"]).default("false"),
  SHORT_LINKS_ENABLED: z.enum(["true", "false"]).optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).optional(),
  ABUSE_HMAC_SECRET: z.string().min(32).optional(),
  ABUSE_HMAC_SECRET_CURRENT: z.string().min(32).optional(),
  ABUSE_HMAC_SECRET_PREVIOUS: z.string().min(32).optional(),
  ACTIVATION_HMAC_SECRET: z.string().min(32)
}).refine((value) => value.ABUSE_HMAC_SECRET_CURRENT || value.ABUSE_HMAC_SECRET, {
  path: ["ABUSE_HMAC_SECRET_CURRENT"],
  message: "A current abuse HMAC secret is required"
});

export type ServerEnvironment = z.infer<typeof serverEnvironmentSchema> & {
  publicWritesEnabled: boolean;
  shortLinksEnabled: boolean;
  abuseHmacSecrets: readonly [string, ...string[]];
};

let cachedEnvironment: ServerEnvironment | undefined;

export function parseServerEnvironment(
  environment: Record<string, string | undefined>
): ServerEnvironment {
  // Netlify supplies SITE_ID and URL at both build time and function runtime.
  // Its primary domain must also be the origin accepted by browser writes.
  const parsed = serverEnvironmentSchema.safeParse({
    ...environment,
    APP_URL: environment.SITE_ID && environment.URL ? environment.URL : environment.APP_URL
  });
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Invalid server configuration: ${fields}. Run npm run dev:doctor for help.`);
  }

  return {
    ...parsed.data,
    publicWritesEnabled: parsed.data.PUBLIC_WRITES_ENABLED === "true",
    shortLinksEnabled: parsed.data.SHORT_LINKS_ENABLED
      ? parsed.data.SHORT_LINKS_ENABLED === "true"
      : parsed.data.NODE_ENV !== "production",
    abuseHmacSecrets: [
      parsed.data.ABUSE_HMAC_SECRET_CURRENT ?? parsed.data.ABUSE_HMAC_SECRET!,
      ...(parsed.data.ABUSE_HMAC_SECRET_PREVIOUS ? [parsed.data.ABUSE_HMAC_SECRET_PREVIOUS] : [])
    ]
  };
}

export function getServerEnvironment(): ServerEnvironment {
  if (cachedEnvironment) return cachedEnvironment;
  cachedEnvironment = parseServerEnvironment(process.env);
  return cachedEnvironment;
}

export type SupabaseEnvironment = {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
};

export function getSupabaseEnvironment(
  environment: Record<string, string | undefined> = process.env
): SupabaseEnvironment {
  const url = environment.SUPABASE_URL;
  const anonKey = environment.SUPABASE_ANON_KEY ?? environment.SUPABASE_KEY;
  const serviceRoleKey = environment.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) throw new Error("SUPABASE_URL is missing");
  if (!anonKey) throw new Error("SUPABASE_ANON_KEY is missing");
  if (!serviceRoleKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY is missing");

  return { url, anonKey, serviceRoleKey };
}
