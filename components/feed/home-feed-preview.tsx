import Link from "next/link";
import { listFeed } from "@/lib/feed/repository";
import type { FeedSort } from "@/lib/feed/types";
import { FeedFilters } from "./feed-filters";
import { FeedStream } from "./feed-stream";

export async function HomeFeedPreview({ sort }: { sort: FeedSort }) {
  let page;
  try {
    page = await listFeed({ sort, limit: 6 });
  } catch(error) {
    console.error(error);
    console.error("Home feed query failed");
    return (
      <section className="home-feed" id="discussions" aria-labelledby="home-feed-title">
        <div className="home-feed-heading">
          <div>
            <p className="eyebrow"><span>02</span> The public conversation</p>
            <h2 id="home-feed-title">Conversations are taking a pause.</h2>
          </div>
        </div>
        <div className="feed-empty" role="status">
          <p>We couldn’t load the feed just now.</p>
          <Link href={`/?sort=${sort}#discussions`}>Try again →</Link>
        </div>
      </section>
    );
  }
  return (
    <section className="home-feed" id="discussions" aria-labelledby="home-feed-title">
      <div className="home-feed-heading">
        <div>
          <p className="eyebrow"><span>02</span> The public conversation</p>
          <h2 id="home-feed-title">What people are discussing.</h2>
        </div>
        <Link className="see-all-link" href={`/feed?sort=${sort}`}>See all conversations →</Link>
      </div>
      <FeedFilters active={sort} location="home" />
      <FeedStream initialPage={page} sort={sort} preview />
      <Link className="see-all-mobile" href={`/feed?sort=${sort}`}>See all conversations →</Link>
    </section>
  );
}
