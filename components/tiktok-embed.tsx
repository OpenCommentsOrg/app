"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

type TikTokEmbedProps = {
  videoId: string;
  title: string;
  active?: boolean;
  priority?: boolean;
  onLoad?: () => void;
};

export function TikTokPlayer({
  videoId,
  title,
  active = true,
  priority = true,
  onLoad,
  onError,
  playerRef
}: TikTokEmbedProps & { onError?: () => void; playerRef?: RefObject<HTMLIFrameElement | null> }) {
  const playerUrl = new URL(`https://www.tiktok.com/player/v1/${encodeURIComponent(videoId)}`);
  playerUrl.searchParams.set("autoplay", active ? "1" : "0");
  playerUrl.searchParams.set("muted", "0");
  playerUrl.searchParams.set("controls", "1");
  playerUrl.searchParams.set("description", "1");

  return (
    <iframe
      ref={playerRef}
      className="tiktok-player"
      src={playerUrl.toString()}
      title={`TikTok video: ${title}`}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
      loading={priority ? "eager" : "lazy"}
      referrerPolicy="strict-origin-when-cross-origin"
      sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-presentation"
      onError={onError}
      onLoad={onLoad}
    />
  );
}

export function TikTokEmbed(props: TikTokEmbedProps) {
  const [loadFailed, setLoadFailed] = useState(false);
  const [playerReady, setPlayerReady] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const playerRef = useRef<HTMLIFrameElement>(null);
  const active = props.active ?? true;

  useEffect(() => {
    function receivePlayerMessage(event: MessageEvent) {
      if (event.origin !== "https://www.tiktok.com" || event.source !== playerRef.current?.contentWindow) return;
      if (event.data?.["x-tiktok-player"] !== true) return;

      if (event.data.type === "onPlayerReady") {
        setPlayerReady(true);
      }

      if (event.data.type === "onMute") {
        setSoundEnabled(event.data.value === false);
      }
    }

    window.addEventListener("message", receivePlayerMessage);
    return () => window.removeEventListener("message", receivePlayerMessage);
  }, []);

  useEffect(() => {
    const playerWindow = playerRef.current?.contentWindow;
    if (!playerReady || !playerWindow) return;

    if (active) {
      playerWindow.postMessage({ type: "unMute", "x-tiktok-player": true }, "https://www.tiktok.com");
      playerWindow.postMessage({ type: "play", "x-tiktok-player": true }, "https://www.tiktok.com");
    } else {
      playerWindow.postMessage({ type: "pause", "x-tiktok-player": true }, "https://www.tiktok.com");
    }
  }, [active, playerReady]);

  function enableSound() {
    const playerWindow = playerRef.current?.contentWindow;
    if (!playerWindow) return;

    playerWindow.postMessage({ type: "unMute", "x-tiktok-player": true }, "https://www.tiktok.com");
    playerWindow.postMessage({ type: "play", "x-tiktok-player": true }, "https://www.tiktok.com");
    setSoundEnabled(true);
  }

  if (loadFailed) {
    return <p className="embed-fallback" role="status">TikTok’s player could not be loaded. Use the source link below instead.</p>;
  }

  return (
    <div className="tiktok-embed-shell">
      <TikTokPlayer {...props} playerRef={playerRef} onError={() => {
        setLoadFailed(true);
        props.onLoad?.();
      }} />
      {active && playerReady && !soundEnabled ? (
        <button className="tiktok-sound-control" type="button" onClick={enableSound}>
          Enable sound
        </button>
      ) : null}
    </div>
  );
}
