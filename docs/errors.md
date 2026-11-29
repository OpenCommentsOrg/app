# Error reference

Every API error includes a stable code, safe cause and recovery guidance, and a request ID for logs.

## invalid-json

Send `Content-Type: application/json` and a JSON object containing a string `url` field.

## invalid-cursor

Return to the first feed or comment page. Cursors are opaque, versioned, and tied to their original sort.

## invalid-comment

Use an optional name of at most 50 Unicode code points and a comment of at most 500 code points.

## invalid-report

Choose a supported report reason and keep optional detail to at most 500 Unicode code points.

## reply-unavailable

The selected parent comment is hidden, missing, or belongs to another discussion. Cancel the reply to post the preserved draft as a new comment.

## invalid-url

Use a complete HTTPS URL without embedded credentials or a custom port.

## unsupported-url

The current source adapters accept direct TikTok `/@user/video/{id}` URLs and Instagram `/p/{shortcode}` or `/reel/{shortcode}` URLs.

## source-unresolvable

Short-link resolution fails closed until outbound DNS/IP pinning is proven in the production runtime. Copy the direct URL from the browser instead.

## writes-disabled

The `PUBLIC_WRITES_ENABLED` kill switch is off. Reads remain available.

## client-ip-unavailable

The deployment could not derive a trusted client identity, so anonymous writes fail closed while reads remain available.

## rate-limited

The anonymous action exceeded its temporary abuse-control window. Honor `retryAfterSeconds` before retrying.

## duplicate-comment

The same normalized comment was recently submitted to this discussion. Refresh before trying different text.

## idempotency-conflict

An `Idempotency-Key` was reused with different normalized content. Generate a new UUID for the new submission.

## discussion-not-found

No active discussion matches the requested platform and media identity.

## internal-error

The application could not complete a dependency operation. Use the response `requestId` to correlate operator logs, then retry after the dependency recovers.
