"use client";

import { useState } from "react";

type InstagramEmbedProps = {
  mediaId: string;
  mediaKind: "post" | "reel";
  title: string;
};

export function InstagramPlayer({ mediaId, mediaKind, title, onError }: InstagramEmbedProps & { onError?: () => void }) {
  const mediaPath = mediaKind === "reel" ? "reel" : "p";
  const embedUrl = new URL(`https://www.instagram.com/${mediaPath}/${encodeURIComponent(mediaId)}/embed/captioned/`);

  return (
    <iframe
      className={`instagram-player instagram-player-${mediaKind}`}
      src={embedUrl.toString()}
      title={`Instagram ${mediaKind}: ${title}`}
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture; web-share"
      allowFullScreen
      loading="eager"
      referrerPolicy="strict-origin-when-cross-origin"
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-presentation allow-top-navigation-by-user-activation"
      onError={onError}
    />
  );
}

export function InstagramEmbed(props: InstagramEmbedProps) {
  const [loadFailed, setLoadFailed] = useState(false);

  if (loadFailed) {
    return <p className="embed-fallback" role="status">Instagram’s embed could not be loaded. Use the source link below instead.</p>;
  }

  return (
    <div className="instagram-embed-shell">
      <InstagramPlayer {...props} onError={() => setLoadFailed(true)} />
    </div>
  );
}
