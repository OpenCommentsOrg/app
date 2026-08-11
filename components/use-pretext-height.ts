"use client";

import { layout, prepare } from "@chenglou/pretext";
import { useEffect, useRef } from "react";

export function usePretextHeight(text: string, maxLines?: number) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let cancelled = false;
    let resizeObserver: ResizeObserver | undefined;

    void document.fonts.ready.then(() => {
      if (cancelled) return;
      const recalculate = () => {
        const styles = getComputedStyle(element);
        const lineHeight = Number.parseFloat(styles.lineHeight);
        const measured = layout(prepare(text, styles.font), element.clientWidth, lineHeight).height;
        element.style.height = `${maxLines ? Math.min(measured, lineHeight * maxLines) : measured}px`;
      };
      recalculate();
      resizeObserver = new ResizeObserver(recalculate);
      resizeObserver.observe(element);
    });

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
    };
  }, [maxLines, text]);

  return ref;
}
