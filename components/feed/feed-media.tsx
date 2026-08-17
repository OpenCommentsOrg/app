"use client";

import { useEffect, useRef, useState } from "react";
import { InstagramEmbed } from "@/components/instagram-embed";
import { TikTokEmbed } from "@/components/tiktok-embed";
import type { MediaKind, SourcePlatform } from "@/lib/sources/types";

type FeedMediaProps = {
  platform: SourcePlatform;
  mediaId: string;
  mediaKind: MediaKind;
  title: string;
  priority?: boolean;
  onReady?: () => void;
};

const FEED_MEDIA_ACTIVATE_EVENT = "independent-comments:feed-media-activate";

export function FeedMedia({ platform, mediaId, mediaKind, title, priority = false, onReady }: FeedMediaProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const [isActive, setIsActive] = useState(priority);
  const mediaKey = `${platform}:${mediaId}`;

  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;

    function selectActiveMedia(event: Event) {
      setIsActive((event as CustomEvent<string>).detail === mediaKey);
    }

    window.addEventListener(FEED_MEDIA_ACTIVATE_EVENT, selectActiveMedia);

    if (!("IntersectionObserver" in window)) {
      return () => window.removeEventListener(FEED_MEDIA_ACTIVATE_EVENT, selectActiveMedia);
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
        window.dispatchEvent(new CustomEvent(FEED_MEDIA_ACTIVATE_EVENT, { detail: mediaKey }));
      } else if (entry.intersectionRatio < 0.2) {
        setIsActive(false);
      }
    }, { threshold: [0, 0.2, 0.6, 1] });

    observer.observe(shell);
    return () => {
      observer.disconnect();
      window.removeEventListener(FEED_MEDIA_ACTIVATE_EVENT, selectActiveMedia);
    };
  }, [mediaKey]);

  const placeholderKind = mediaKind === "post" ? "post" : "video";

  if (!isActive) {
    return (
      <div ref={shellRef} className="feed-media-shell" data-autoplay-on-scroll="true" data-active="false">
        <div className={`feed-media-placeholder feed-media-placeholder-${placeholderKind}`} aria-label="Media loads when scrolled into view" />
      </div>
    );
  }

  if (platform === "tiktok") {
    return (
      <div ref={shellRef} className="feed-media-shell" data-autoplay-on-scroll="true" data-active={isActive}>
        <TikTokEmbed
          key={isActive ? "active" : "inactive"}
          videoId={mediaId}
          title={title}
          active
          priority={priority}
          onLoad={onReady}
        />
      </div>
    );
  }

  return (
    <div ref={shellRef} className="feed-media-shell" data-autoplay-on-scroll="true" data-active={isActive}>
      <InstagramEmbed
        key={isActive ? "active" : "inactive"}
        mediaId={mediaId}
        mediaKind={mediaKind === "reel" ? "reel" : "post"}
        title={title}
        active
        priority={priority}
        onLoad={onReady}
      />
    </div>
  );
}
