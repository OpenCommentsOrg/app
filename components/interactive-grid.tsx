"use client";

import { useEffect, useRef } from "react";

export function InteractiveGrid() {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = gridRef.current;
    const surface = grid?.parentElement;
    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (!grid || !surface || !finePointer.matches || reducedMotion.matches) return;

    let frame = 0;
    let pointerX = surface.clientWidth / 2;
    let pointerY = surface.clientHeight / 2;

    const paint = () => {
      grid.style.setProperty("--pointer-x", `${pointerX}px`);
      grid.style.setProperty("--pointer-y", `${pointerY}px`);
      frame = 0;
    };

    const onPointerMove = (event: PointerEvent) => {
      const bounds = surface.getBoundingClientRect();
      pointerX = event.clientX - bounds.left;
      pointerY = event.clientY - bounds.top;
      grid.dataset.active = "true";

      if (!frame) frame = window.requestAnimationFrame(paint);
    };

    const onPointerLeave = () => {
      grid.dataset.active = "false";
    };

    surface.addEventListener("pointermove", onPointerMove, { passive: true });
    surface.addEventListener("pointerleave", onPointerLeave);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      surface.removeEventListener("pointermove", onPointerMove);
      surface.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return <div ref={gridRef} className="interactive-grid" aria-hidden="true" />;
}
