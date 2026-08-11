import Link from "next/link";
import { Suspense } from "react";
import { CreateDiscussionForm } from "@/components/create-discussion-form";
import { BrandMark } from "@/components/brand-mark";
import { InteractiveGrid } from "@/components/interactive-grid";
import { HomeFeedPreview } from "@/components/feed/home-feed-preview";
import { SiteNav } from "@/components/site-nav";
import { parseFeedSort } from "@/lib/feed/types";

export const dynamic = "force-dynamic";

async function FeedPreview({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  return <HomeFeedPreview sort={parseFeedSort(query.sort)} />;
}

export default function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <main id="main-content" className="home-shell">
      <InteractiveGrid />
      <header className="masthead" aria-label="Site header">
        <Link className="wordmark" href="/" aria-label="Independent Comments home">
          <BrandMark className="wordmark-mark" />
          <span>Independent<br />Comments</span>
        </Link>
        <div className="masthead-actions">
          <SiteNav active="home" />
          <span className="edition">Public beta</span>
        </div>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-content">
          <p className="eyebrow"><span>01</span> Comments shouldn’t disappear with the platform</p>
          <h1 id="hero-title">
            <span className="hero-line hero-line-primary">The post is theirs.</span>
            <span className="hero-line hero-line-accent">The conversation is yours.</span>
          </h1>
          <p className="hero-copy">
            Paste a public TikTok video, Instagram post, or Reel to open one permanent
            discussion anyone can find, read, share, and join.
          </p>
          <CreateDiscussionForm />
        </div>
      </section>

      <section className="principles" aria-label="Product principles">
        <p><strong>One link</strong><span>One public conversation</span></p>
        <p><strong>No account</strong><span>Open to read and reply</span></p>
        <p><strong>Media stays put</strong><span>We never download the post</span></p>
      </section>

      <Suspense fallback={<section className="home-feed home-feed-loading" aria-busy="true"><p>Loading public conversations…</p></section>}>
        <FeedPreview searchParams={searchParams} />
      </Suspense>

      <footer className="home-footer">
        <p>Built for conversations that deserve somewhere to continue.</p>
        <p className="platforms">TikTok + Instagram</p>
      </footer>
    </main>
  );
}
