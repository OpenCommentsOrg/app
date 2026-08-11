"use client";

import Link from "next/link";

export default function DiscussionError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main-content" className="route-error-shell">
      <p className="eyebrow">Independent comments</p>
      <h1>This conversation couldn’t open.</h1>
      <p>The discussion is still here, but its comments could not be loaded just now.</p>
      <div className="route-error-actions">
        <button type="button" onClick={reset}>Try again</button>
        <Link href="/feed">Browse the feed</Link>
      </div>
    </main>
  );
}
