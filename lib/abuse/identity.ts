import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { ipAddress } from "@vercel/functions";
import { DomainError } from "@/lib/domain/errors";
import { getServerEnvironment } from "@/lib/config/server";

export type AbuseIdentity = {
  currentFingerprint: Buffer;
  fingerprintAliases: Buffer[];
  participantDigest: Buffer;
};

function normalizeIp(value: string): string | null {
  const unwrapped = value.trim().replace(/^\[|\]$/g, "").split("%")[0];
  const version = isIP(unwrapped);
  if (version === 4) return unwrapped.split(".").map((part) => String(Number(part))).join(".");
  if (version === 6) return unwrapped.toLowerCase();
  return null;
}

function utcDateOffset(now: Date, days: number): string {
  const value = new Date(now);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function getAbuseIdentity(request: Request, discussionId = "global", now = new Date()): AbuseIdentity {
  const environment = getServerEnvironment();
  // Trust only the hosting provider's connection header, never a forwarded list.
  // SITE_ID is supplied by Netlify, not by the incoming request.
  const providerIp = process.env.SITE_ID
    ? request.headers.get("x-nf-client-connection-ip")
    : ipAddress(request);
  const rawIp = providerIp ?? (process.env.NODE_ENV === "development" ? "127.0.0.1" : undefined);
  const normalizedIp = rawIp ? normalizeIp(rawIp) : null;
  if (!normalizedIp) throw new DomainError("CLIENT_IP_UNAVAILABLE", 503);

  const aliases: Buffer[] = [];
  for (const secret of environment.abuseHmacSecrets) {
    for (const date of [utcDateOffset(now, 0), utcDateOffset(now, -1)]) {
      aliases.push(createHmac("sha256", secret).update(`${date}\0${normalizedIp}`).digest());
    }
  }

  return {
    currentFingerprint: aliases[0],
    fingerprintAliases: aliases,
    participantDigest: createHmac("sha256", environment.ACTIVATION_HMAC_SECRET)
      .update(`${discussionId}\0${normalizedIp}`)
      .digest()
  };
}

export function advisoryKey(value: Buffer): bigint {
  return value.readBigInt64BE(0);
}
