import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAbuseIdentity } from "@/lib/abuse/identity";
import { createReport } from "@/lib/comments/repository";
import { normalizeReportDetail, reportRequestSchema } from "@/lib/comments/validation";
import { getServerEnvironment } from "@/lib/config/server";
import { DomainError } from "@/lib/domain/errors";
import { routeErrorResponse } from "@/lib/http/route-error";
import { assertJsonWriteRequest } from "@/lib/http/write-request";

export const runtime = "nodejs";

type Context = { params: Promise<{ commentId: string }> };

export async function POST(request: NextRequest, { params }: Context) {
  const requestId = randomUUID();
  try {
    if (!getServerEnvironment().publicWritesEnabled) throw new DomainError("WRITES_DISABLED", 503);
    assertJsonWriteRequest(request);
    const { commentId } = await params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(commentId)) {
      return NextResponse.json({ accepted: true }, { status: 202 });
    }
    let body: unknown;
    try { body = await request.json(); } catch { throw new DomainError("INVALID_JSON", 400); }
    const parsed = reportRequestSchema.safeParse(body);
    if (!parsed.success) throw new DomainError("INVALID_REPORT", 400);
    const detail = normalizeReportDetail(parsed.data.detail);
    if (detail === undefined) throw new DomainError("INVALID_REPORT", 400, { param: "detail" });
    await createReport({ commentId, reason: parsed.data.reason, detail, identity: getAbuseIdentity(request) });
    return NextResponse.json({ accepted: true }, { status: 202, headers: { "x-request-id": requestId } });
  } catch (error) {
    return routeErrorResponse(error, requestId);
  }
}
