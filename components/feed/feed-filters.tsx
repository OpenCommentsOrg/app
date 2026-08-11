import Link from "next/link";
import type { FeedSort } from "@/lib/feed/types";

const labels: Record<FeedSort, string> = {
  trending: "Trending",
  latest: "Latest",
  "most-commented": "Most commented"
};

export function FeedFilters({ active, location }: { active: FeedSort; location: "home" | "feed" }) {
  return (
    <nav className="feed-filters" aria-label="Sort discussions">
      {(Object.keys(labels) as FeedSort[]).map((sort) => (
        <Link
          key={sort}
          href={location === "home" ? `/?sort=${sort}#discussions` : `/feed?sort=${sort}`}
          aria-current={sort === active ? "page" : undefined}
        >
          {labels[sort]}
        </Link>
      ))}
    </nav>
  );
}
