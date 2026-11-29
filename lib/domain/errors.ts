export type ErrorCode =
  | "INVALID_JSON"
  | "INVALID_CURSOR"
  | "INVALID_COMMENT"
  | "REPLY_UNAVAILABLE"
  | "INVALID_REPORT"
  | "INVALID_URL"
  | "UNSUPPORTED_URL"
  | "SOURCE_UNRESOLVABLE"
  | "WRITES_DISABLED"
  | "CLIENT_IP_UNAVAILABLE"
  | "RATE_LIMITED"
  | "DUPLICATE_COMMENT"
  | "IDEMPOTENCY_CONFLICT"
  | "DISCUSSION_NOT_FOUND"
  | "INTERNAL_ERROR";

const messages: Record<ErrorCode, { message: string; cause: string; fix: string }> = {
  INVALID_JSON: {
    message: "The request body is not valid JSON.",
    cause: "The server could not read the submitted data.",
    fix: "Submit a JSON object with a url field."
  },
  INVALID_CURSOR: {
    message: "That page link is not valid.",
    cause: "The pagination cursor is missing, expired, or malformed.",
    fix: "Return to the first page and try again."
  },
  INVALID_COMMENT: {
    message: "Check your comment and try again.",
    cause: "The name or comment body does not meet the posting rules.",
    fix: "Use an optional name up to 50 characters and a comment up to 500 characters."
  },
  REPLY_UNAVAILABLE: {
    message: "That comment is no longer available to reply to. Your text is still here.",
    cause: "The selected comment is unavailable or belongs to another discussion.",
    fix: "Cancel the reply to post your thought as a new comment."
  },
  INVALID_REPORT: {
    message: "Choose a report reason and try again.",
    cause: "The report reason or optional detail is not valid.",
    fix: "Select one reason and keep optional detail under 500 characters."
  },
  INVALID_URL: {
    message: "Enter a complete HTTPS URL.",
    cause: "The pasted value is not a valid secure web address.",
    fix: "Copy the full link from TikTok or Instagram and try again."
  },
  UNSUPPORTED_URL: {
    message: "That link is not a supported TikTok video or Instagram post.",
    cause: "Only direct public TikTok video and Instagram post or reel URLs are supported right now.",
    fix: "Open the post, copy its direct link, and paste it here."
  },
  SOURCE_UNRESOLVABLE: {
    message: "Short links are not available yet.",
    cause: "This build accepts direct source URLs while secure short-link resolution is being verified.",
    fix: "Open the video in a browser and copy the full address."
  },
  WRITES_DISABLED: {
    message: "New discussions are temporarily paused.",
    cause: "Public writes are disabled for this environment.",
    fix: "Try again later or ask the operator to enable local writes."
  },
  CLIENT_IP_UNAVAILABLE: {
    message: "Posting is temporarily unavailable.",
    cause: "This deployment could not safely apply anonymous abuse controls.",
    fix: "Try again later. You can still read and share discussions."
  },
  RATE_LIMITED: {
    message: "Too many attempts. Try again soon.",
    cause: "This action reached its temporary anonymous posting limit.",
    fix: "Wait for the limit window to pass, then retry."
  },
  DUPLICATE_COMMENT: {
    message: "That comment was already posted.",
    cause: "The same comment was submitted to this discussion recently.",
    fix: "Refresh the conversation or write something different."
  },
  IDEMPOTENCY_CONFLICT: {
    message: "That retry no longer matches the original comment.",
    cause: "The same Idempotency-Key was reused with different content.",
    fix: "Create a new submission key and try again."
  },
  DISCUSSION_NOT_FOUND: {
    message: "This discussion does not exist.",
    cause: "No discussion matches that source.",
    fix: "Return home and create it from the original media URL."
  },
  INTERNAL_ERROR: {
    message: "We couldn’t complete the request.",
    cause: "The database or application service did not complete the request.",
    fix: "Try again in a moment."
  }
};

export class DomainError extends Error {
  constructor(
    public readonly code: ErrorCode,
    public readonly status: number,
    options?: { cause?: unknown; param?: string; retryAfterSeconds?: number }
  ) {
    super(messages[code].message, options);
    this.name = "DomainError";
    this.param = options?.param;
    this.retryAfterSeconds = options?.retryAfterSeconds;
  }

  readonly param?: string;
  readonly retryAfterSeconds?: number;
}

export function errorPayload(error: DomainError, requestId: string) {
  const copy = messages[error.code];
  return {
    error: {
      code: error.code,
      message: copy.message,
      cause: copy.cause,
      fix: copy.fix,
      docsUrl: `/docs/errors#${error.code.toLowerCase().replaceAll("_", "-")}`,
      requestId,
      ...(error.param ? { param: error.param } : {}),
      ...(error.retryAfterSeconds ? { retryAfterSeconds: error.retryAfterSeconds } : {})
    }
  };
}
