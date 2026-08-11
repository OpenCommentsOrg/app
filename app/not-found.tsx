import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main-content" className="discussion-shell">
      <div className="discussion-grid">
        <section>
          <p className="eyebrow">404 · discussion not found</p>
          <h1 className="conversation-title">Nothing has been said here yet.</h1>
          <p className="empty-copy">The link may be incomplete, or this discussion has been removed.</p>
          <Link className="back-link" href="/">Create a discussion →</Link>
        </section>
      </div>
    </main>
  );
}
