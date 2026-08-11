import "server-only";
import { DomainError } from "@/lib/domain/errors";
import { supabase } from "@/lib/supabase/service";
import type { AbuseIdentity } from "./identity";

export async function consumeDiscussionCreateLimit(identity: AbuseIdentity): Promise<void> {
  const { data, error } = await supabase.getAdminClient().rpc("consume_discussion_create_limit", {
    p_current_fingerprint_hex: identity.currentFingerprint.toString("hex"),
    p_fingerprint_aliases_hex: identity.fingerprintAliases.map((value) => value.toString("hex"))
  });
  if (error) throw new DomainError("INTERNAL_ERROR", 503, { cause: error });
  if (data === "rate_limited") {
    throw new DomainError("RATE_LIMITED", 429, { retryAfterSeconds: 3600 });
  }
}
