import { NextResponse } from "next/server";
import { DomainError, errorPayload } from "@/lib/domain/errors";

export function routeErrorResponse(error: unknown, requestId: string) {
  const domainError = error instanceof DomainError
    ? error
    : new DomainError("INTERNAL_ERROR", 503, { cause: error });
  return NextResponse.json(errorPayload(domainError, requestId), {
    status: domainError.status,
    headers: {
      "x-request-id": requestId,
      ...(domainError.retryAfterSeconds ? { "retry-after": String(domainError.retryAfterSeconds) } : {})
    }
  });
}
