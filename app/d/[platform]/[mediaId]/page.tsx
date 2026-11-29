import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findDiscussion } from "@/lib/discussions/repository";
import { getSourceMetadata } from "@/lib/sources/metadata";
import type { SourcePlatform } from "@/lib/sources/types";
import { truncateSourceTitle } from "@/lib/sources/title";
import { BrandMark } from "@/components/brand-mark";
import { CommentsSection } from "@/components/comments/comments-section";
import { SiteNav } from "@/components/site-nav";
import { InstagramEmbed } from "@/components/instagram-embed";
import { InteractiveGrid } from "@/components/interactive-grid";
import { TikTokEmbed } from "@/components/tiktok-embed";
import { listVisibleComments } from "@/lib/comments/repository";
import { DiscussionMedia } from "@/components/discussion-media";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ platform: string; mediaId: string }>;
};

function isPlatform(value: string): value is SourcePlatform {
  return value === "tiktok" || value === "instagram";
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { platform, mediaId } = await params;
  if (!isPlatform(platform)) return { title: "Discussion not found", robots: { index: false } };
  const discussion = await findDiscussion(platform, mediaId);
  if (!discussion || discussion.lifecycle !== "active") return { title: "Discussion not found", robots: { index: false } };

  const source = await getSourceMetadata(discussion);
  const platformLabel = platform === "tiktok" ? "TikTok" : "Instagram";
  const sourceLabel = source.title
    ? source.title.slice(0, 90)
    : `${platformLabel} ${discussion.mediaKind === "reel" ? "Reel" : discussion.mediaKind}`;
  const title = `${sourceLabel} — comments and discussion`;
  const description = source.authorName
    ? `Join the independent public discussion about ${sourceLabel} by ${source.authorName} on ${platformLabel}.`
    : `Read and join the independent public discussion about this ${platformLabel} ${discussion.mediaKind}.`;
  const canonical = `/d/${platform}/${mediaId}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      title,
      description,
      ...(source.thumbnailUrl ? { images: [{ url: source.thumbnailUrl, alt: sourceLabel }] } : {})
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(source.thumbnailUrl ? { images: [source.thumbnailUrl] } : {})
    }
  };
}

export default async function DiscussionPage({ params }: PageProps) {
  const { platform, mediaId } = await params;
  if (!isPlatform(platform)) notFound();

  const discussion = await findDiscussion(platform, mediaId);
  if (!discussion || discussion.lifecycle !== "active") notFound();

  const platformLabel = discussion.sourcePlatform === "tiktok" ? "TikTok" : "Instagram";
  const [source, comments] = await Promise.all([
    getSourceMetadata(discussion),
    listVisibleComments(discussion.id, { limit: 20 })
  ]);
  const sourceTitle = source.title ?? `${platformLabel} ${discussion.mediaKind}`;
  const displaySourceTitle = truncateSourceTitle(sourceTitle, 64);
  const canonicalUrl = new URL(
    `/d/${platform}/${mediaId}`,
    process.env.APP_URL ?? "http://localhost:3000"
  ).toString();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `${sourceTitle} — comments and discussion`,
    url: canonicalUrl,
    datePublished: discussion.createdAt,
    isPartOf: { "@type": "WebSite", name: "imustcomment", url: process.env.APP_URL ?? "http://localhost:3000" },
    about: {
      "@type": "SocialMediaPosting",
      url: discussion.normalizedSourceUrl,
      ...(source.title ? { headline: source.title } : {}),
      ...(source.authorName ? { author: { "@type": "Person", name: source.authorName, ...(source.authorUrl ? { url: source.authorUrl } : {}) } } : {})
    }
  };

  return (
    <main id="main-content" className="discussion-shell">
      <InteractiveGrid />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <header className="discussion-header">
        <Link className="wordmark discussion-wordmark" href="/">
          <BrandMark className="wordmark-mark" />
          <span>imustcomment</span>
        </Link>
        <SiteNav active="discussion" />
      </header>

      <div className="discussion-grid">
        <aside className="source-card" aria-labelledby="source-title">
          <p className="source-label">Source · {platformLabel}</p>
          <h2 id="source-title" title={sourceTitle}>{displaySourceTitle}</h2>
          {source.authorName ? <p className="source-author">Posted by {source.authorName}</p> : null}
          <DiscussionMedia>
            {discussion.sourcePlatform === "tiktok" ? (
              <TikTokEmbed
                videoId={discussion.externalMediaId}
                title={sourceTitle}
              />
            ) : (
              <InstagramEmbed
                mediaId={discussion.externalMediaId}
                mediaKind={discussion.mediaKind === "reel" ? "reel" : "post"}
                title={sourceTitle}
              />
            )}
            <p className="source-availability">If this media cannot be embedded, you can still read and post comments.</p>
          </DiscussionMedia>
          <a className="source-link" href={discussion.normalizedSourceUrl} target="_blank" rel="noreferrer">
            Open on {platformLabel} ↗
          </a>
        </aside>

        <CommentsSection
          discussionId={discussion.id}
          platform={discussion.sourcePlatform}
          mediaId={discussion.externalMediaId}
          initialPage={comments}
          canonicalUrl={canonicalUrl}
        />
      </div>
    </main>
  );
}
