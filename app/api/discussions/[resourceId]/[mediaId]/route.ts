import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { listVisibleComments } from "@/lib/comments/repository";
import { DomainError } from "@/lib/domain/errors";
import { findDiscussion } from "@/lib/discussions/repository";
import { routeErrorResponse } from "@/lib/http/route-error";
import type { SourcePlatform } from "@/lib/sources/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ resourceId: string; mediaId: string }> };

export async function GET(request: NextRequest, { params }: Context) {
  const requestId = randomUUID();
  try {
    const { resourceId: platform, mediaId } = await params;
    if (platform !== "tiktok" && platform !== "instagram") throw new DomainError("DISCUSSION_NOT_FOUND", 404);
    const discussion = await findDiscussion(platform as SourcePlatform, mediaId);
    if (!discussion || discussion.lifecycle !== "active") throw new DomainError("DISCUSSION_NOT_FOUND", 404);
    const rawLimit = request.nextUrl.searchParams.get("limit");
    const limit = rawLimit === null ? 50 : Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new DomainError("INVALID_CURSOR", 400, { param: "limit" });
    const comments = await listVisibleComments(discussion.id, { cursor: request.nextUrl.searchParams.get("cursor"), limit });
    return NextResponse.json({ discussion, comments }, { headers: { "x-request-id": requestId, "cache-control": "no-store" } });
  } catch (error) {
    return routeErrorResponse(error, requestId);
  }
}
