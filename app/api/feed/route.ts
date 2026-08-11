import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { DomainError } from "@/lib/domain/errors";
import { listFeed } from "@/lib/feed/repository";
import { feedSorts, type FeedSort } from "@/lib/feed/types";
import { routeErrorResponse } from "@/lib/http/route-error";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = randomUUID();
  try {
    const value = request.nextUrl.searchParams.get("sort") ?? "trending";
    if (!feedSorts.includes(value as FeedSort)) throw new DomainError("INVALID_CURSOR", 400, { param: "sort" });
    const rawLimit = request.nextUrl.searchParams.get("limit");
    const limit = rawLimit === null ? 20 : Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new DomainError("INVALID_CURSOR", 400, { param: "limit" });
    const page = await listFeed({ sort: value as FeedSort, cursor: request.nextUrl.searchParams.get("cursor"), limit });
    return NextResponse.json(page, { headers: { "x-request-id": requestId, "cache-control": "no-store" } });
  } catch (error) {
    return routeErrorResponse(error, requestId);
  }
}
