"use client";

import { useId, useState, useSyncExternalStore, type ReactNode } from "react";

const desktopQuery = "(min-width: 761px)";
function subscribe(onChange: () => void) {
  const query = window.matchMedia(desktopQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
function isDesktop() { return window.matchMedia(desktopQuery).matches; }

export function DiscussionMedia({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const desktop = useSyncExternalStore(subscribe, isDesktop, () => false);
  const playerId = useId();
  return (
    <div className="discussion-media">
      <button className="text-action source-media-toggle" type="button" aria-expanded={expanded} aria-controls={playerId} onClick={() => setExpanded((value) => !value)}>
        {expanded ? "Hide media" : "Watch the source"} <span aria-hidden="true">{expanded ? "−" : "+"}</span>
      </button>
      <div id={playerId} className="source-media-player">
        {desktop || expanded ? children : null}
      </div>
    </div>
  );
}
