import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAbuseIdentity } from "@/lib/abuse/identity";
import { createComment } from "@/lib/comments/repository";
import { commentRequestSchema, normalizeCommentInput } from "@/lib/comments/validation";
import { getServerEnvironment } from "@/lib/config/server";
import { DomainError } from "@/lib/domain/errors";
import { routeErrorResponse } from "@/lib/http/route-error";
import { assertJsonWriteRequest } from "@/lib/http/write-request";

export const runtime = "nodejs";

type Context = { params: Promise<{ resourceId: string }> };

export async function POST(request: NextRequest, { params }: Context) {
  const requestId = randomUUID();
  try {
    if (!getServerEnvironment().publicWritesEnabled) throw new DomainError("WRITES_DISABLED", 503);
    assertJsonWriteRequest(request);
    const { resourceId: discussionId } = await params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(discussionId)) {
      throw new DomainError("DISCUSSION_NOT_FOUND", 404);
    }
    const submissionId = request.headers.get("idempotency-key");
    if (!submissionId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionId)) {
      throw new DomainError("INVALID_COMMENT", 400, { param: "Idempotency-Key" });
    }
    let body: unknown;
    try { body = await request.json(); } catch { throw new DomainError("INVALID_JSON", 400); }
    const parsed = commentRequestSchema.safeParse(body);
    if (!parsed.success) throw new DomainError("INVALID_COMMENT", 400);
    const normalized = normalizeCommentInput(parsed.data);
    if (!normalized) throw new DomainError("INVALID_COMMENT", 400);
    const result = await createComment({ discussionId, submissionId, ...normalized, parentCommentId: parsed.data.parentCommentId ?? null, identity: getAbuseIdentity(request, discussionId) });
    return NextResponse.json({ comment: result.comment, created: result.created }, {
      status: result.created ? 201 : 200,
      headers: { "x-request-id": requestId }
    });
  } catch (error) {
    return routeErrorResponse(error, requestId);
  }
}
