"use client";

import Link from "next/link";

export default function FeedError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main-content" className="route-error-shell">
      <p className="eyebrow">The public conversation</p>
      <h1>The feed is taking a pause.</h1>
      <p>We couldn’t load conversations just now. Your place is safe—try the request again.</p>
      <div className="route-error-actions">
        <button type="button" onClick={reset}>Try again</button>
        <Link href="/">Return home</Link>
      </div>
    </main>
  );
}
