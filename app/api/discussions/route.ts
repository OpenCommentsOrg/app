import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAbuseIdentity } from "@/lib/abuse/identity";
import { consumeDiscussionCreateLimit } from "@/lib/abuse/repository";
import { getServerEnvironment } from "@/lib/config/server";
import { createOrGetDiscussion } from "@/lib/discussions/repository";
import { DomainError } from "@/lib/domain/errors";
import { routeErrorResponse } from "@/lib/http/route-error";
import { assertJsonWriteRequest } from "@/lib/http/write-request";
import { resolveSourceUrl } from "@/lib/sources/resolve";

export const runtime = "nodejs";

const requestSchema = z.object({ url: z.string().max(2048) }).strict();

export async function POST(request: NextRequest) {
  const requestId = randomUUID();

  try {
    const environment = getServerEnvironment();
    if (!environment.publicWritesEnabled) throw new DomainError("WRITES_DISABLED", 503);
    assertJsonWriteRequest(request);
    await consumeDiscussionCreateLimit(getAbuseIdentity(request));

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new DomainError("INVALID_JSON", 400);
    }

    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) throw new DomainError("INVALID_JSON", 400);

    const source = await resolveSourceUrl(parsed.data.url, {
      shortLinksEnabled: environment.shortLinksEnabled
    });
    const result = await createOrGetDiscussion(source);
    const discussionUrl = `/d/${result.discussion.sourcePlatform}/${result.discussion.externalMediaId}`;

    return NextResponse.json(
      { discussionUrl, discussion: result.discussion },
      { status: result.created ? 201 : 200, headers: { "x-request-id": requestId } }
    );
  } catch (error) {
    console.error(`[${requestId}] POST /api/discussions failed`);
    return routeErrorResponse(error, requestId);
  }
}
