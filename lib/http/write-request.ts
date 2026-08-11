import "server-only";
import { getServerEnvironment } from "@/lib/config/server";
import { DomainError } from "@/lib/domain/errors";

export function assertJsonWriteRequest(request: Request): void {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    throw new DomainError("INVALID_JSON", 400);
  }

  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(getServerEnvironment().APP_URL).origin) {
    throw new DomainError("INVALID_JSON", 400);
  }
}
