import "server-only";

import { promises as dns } from "node:dns";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { request } from "node:https";
import { DomainError } from "@/lib/domain/errors";
import { isTikTokShortUrl, parseSourceUrl } from "@/lib/sources/parse";
import type { SourceReference } from "@/lib/sources/types";

const MAX_REDIRECTS = 3;
const TOTAL_TIMEOUT_MS = 3_000;
const MAX_HEADER_BYTES = 64 * 1024;
const ALLOWED_REDIRECT_HOSTS = new Set([
  "tiktok.com",
  "www.tiktok.com",
  "m.tiktok.com",
  "vm.tiktok.com",
  "vt.tiktok.com"
]);

const blockedAddresses = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
  ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4]
] as const) {
  blockedAddresses.addSubnet(network, prefix, "ipv4");
}
for (const [network, prefix] of [
  ["::", 128], ["::1", 128], ["100::", 64], ["2001::", 32],
  ["2001:2::", 48], ["2001:10::", 28], ["2001:20::", 28], ["2001:db8::", 32],
  ["2002::", 16], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8]
] as const) {
  blockedAddresses.addSubnet(network, prefix, "ipv6");
}
const globalIpv6Addresses = new BlockList();
globalIpv6Addresses.addSubnet("2000::", 3, "ipv6");

export function isPublicIpAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return !blockedAddresses.check(address);
  if (family === 6) {
    if (address.toLowerCase().startsWith("::ffff:")) return false;
    return globalIpv6Addresses.check(address, "ipv6") && !blockedAddresses.check(address, "ipv6");
  }
  return false;
}

export function arePublicIpAddresses(addresses: readonly string[]): boolean {
  return addresses.length > 0 && addresses.every(isPublicIpAddress);
}

type LookupAddress = { address: string; family: 4 | 6 };
type RedirectReader = (url: URL, deadline: number) => Promise<string>;

function fail(): never {
  throw new DomainError("SOURCE_UNRESOLVABLE", 422);
}

function validateRedirectUrl(url: URL): void {
  if (
    url.protocol !== "https:"
    || url.username
    || url.password
    || url.port
    || !ALLOWED_REDIRECT_HOSTS.has(url.hostname.toLowerCase())
  ) fail();
}

async function withDeadline<T>(operation: Promise<T>, deadline: number): Promise<T> {
  const remaining = deadline - Date.now();
  if (remaining <= 0) fail();

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new DomainError("SOURCE_UNRESOLVABLE", 422)), remaining);
      })
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function resolvePublicAddresses(hostname: string, deadline: number): Promise<LookupAddress[]> {
  const addresses = await withDeadline(
    dns.lookup(hostname, { all: true, verbatim: true }),
    deadline
  ) as LookupAddress[];

  if (!arePublicIpAddresses(addresses.map(({ address }) => address))) fail();
  return addresses;
}

function pinnedLookup(addresses: LookupAddress[]): LookupFunction {
  return (_hostname, options, callback) => {
    const requestedFamily = options.family === 4 || options.family === 6 ? options.family : 0;
    const candidates = requestedFamily
      ? addresses.filter(({ family }) => family === requestedFamily)
      : addresses;

    if (!candidates.length) {
      const error = new Error("No validated address for the requested family") as NodeJS.ErrnoException;
      error.code = "ENOTFOUND";
      callback(error, "", requestedFamily || undefined);
      return;
    }

    if (options.all) {
      callback(null, candidates);
      return;
    }
    callback(null, candidates[0].address, candidates[0].family);
  };
}

async function readRedirect(url: URL, deadline: number): Promise<string> {
  const addresses = await resolvePublicAddresses(url.hostname, deadline);
  const remaining = deadline - Date.now();
  if (remaining <= 0) fail();

  return await withDeadline(new Promise<string>((resolve, reject) => {
    let settled = false;
    const finish = (result: () => void) => {
      if (settled) return;
      settled = true;
      result();
    };
    const outgoing = request(url, {
      method: "GET",
      agent: false,
      lookup: pinnedLookup(addresses),
      maxHeaderSize: MAX_HEADER_BYTES,
      headers: {
        accept: "text/html,application/xhtml+xml",
        "user-agent": "IndependentComments/0.1 short-link resolver"
      }
    }, (response) => {
      const location = response.headers.location;
      response.destroy();
      if (!response.statusCode || response.statusCode < 300 || response.statusCode >= 400 || !location) {
        finish(() => reject(new DomainError("SOURCE_UNRESOLVABLE", 422)));
        return;
      }
      finish(() => resolve(location));
    });

    outgoing.setTimeout(remaining, () => outgoing.destroy(new Error("Short-link timeout")));
    outgoing.once("error", () => finish(() => reject(new DomainError("SOURCE_UNRESOLVABLE", 422))));
    outgoing.end();
  }), deadline);
}

export async function resolveSourceUrl(
  input: string,
  options: { shortLinksEnabled: boolean; readRedirect?: RedirectReader }
): Promise<SourceReference> {
  try {
    return parseSourceUrl(input);
  } catch (error) {
    if (!(error instanceof DomainError) || error.code !== "SOURCE_UNRESOLVABLE") throw error;
  }

  if (!options.shortLinksEnabled || !isTikTokShortUrl(input)) fail();

  const deadline = Date.now() + TOTAL_TIMEOUT_MS;
  const redirectReader = options.readRedirect ?? readRedirect;
  let current = new URL(input.trim());

  for (let redirectCount = 0; redirectCount < MAX_REDIRECTS; redirectCount += 1) {
    validateRedirectUrl(current);
    let location: string;
    try {
      location = await redirectReader(current, deadline);
    } catch (error) {
      if (error instanceof DomainError && error.code === "SOURCE_UNRESOLVABLE") throw error;
      fail();
    }

    let next: URL;
    try {
      next = new URL(location, current);
    } catch {
      fail();
    }
    validateRedirectUrl(next);

    try {
      return parseSourceUrl(next.toString());
    } catch (error) {
      if (!(error instanceof DomainError) || error.code !== "SOURCE_UNRESOLVABLE") fail();
    }
    current = next;
  }

  fail();
}
