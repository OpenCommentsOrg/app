import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { FeedFilters } from "@/components/feed/feed-filters";
import { FeedStream } from "@/components/feed/feed-stream";
import { InteractiveGrid } from "@/components/interactive-grid";
import { SiteNav } from "@/components/site-nav";
import { listFeed } from "@/lib/feed/repository";
import { parseFeedSort } from "@/lib/feed/types";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const sort = parseFeedSort(query.sort);
  const isCanonical = sort === "trending" && !query.sort;
  return {
    title: "Public conversation feed",
    description: "Discover active independent discussions about TikTok and Instagram posts.",
    alternates: { canonical: "/feed" },
    robots: { index: isCanonical, follow: true }
  };
}

export default async function FeedPage({ searchParams }: Props) {
  const query = await searchParams;
  const sort = parseFeedSort(query.sort);
  const initialPage = await listFeed({ sort, limit: 20 });

  return (
    <main id="main-content" className="feed-shell">
      <InteractiveGrid />
      <header className="masthead feed-masthead">
        <Link className="wordmark" href="/" aria-label="Independent Comments home">
          <BrandMark className="wordmark-mark" />
          <span>Independent<br />Comments</span>
        </Link>
        <SiteNav active="feed" />
      </header>
      <section className="feed-hero" aria-labelledby="feed-title">
        <p className="eyebrow">Public conversations · updated by people</p>
        <h1 id="feed-title">The feed without<span> {" "}the algorithm.</span></h1>
        <p>Recent voices decide what rises. One video plays at a time as you scroll. No account required.</p>
      </section>
      <div className="feed-content">
        <FeedFilters active={sort} location="feed" />
        <FeedStream initialPage={initialPage} sort={sort} />
      </div>
    </main>
  );
}
