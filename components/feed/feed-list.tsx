import type { DiscussionFeedItem } from "@/lib/feed/types";
import { FeedCard } from "./feed-card";

export function FeedList({ items, startIndex = 0 }: { items: DiscussionFeedItem[]; startIndex?: number }) {
  if (!items.length) {
    return (
      <div className="feed-empty">
        <p className="eyebrow">Quiet for now</p>
        <h3>No conversations to rank yet.</h3>
        <p>Paste a public post on the homepage and write the first comment.</p>
      </div>
    );
  }
  return <div className="feed-list">{items.map((item, index) => <FeedCard key={item.id} item={item} index={startIndex + index} total={startIndex + items.length} />)}</div>;
}
