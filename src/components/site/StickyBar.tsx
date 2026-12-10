"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

/**
 * The navigation row, a landmark in its own right. It sticks to the top of the
 * window once the nameplate above it has scrolled away, and says so with
 * `data-stuck`, which the stylesheet uses to bring a small nameplate and the
 * Subscribe button into the row. An observer on a marker just above the row
 * does the watching, so there is no scroll listener. Without script the row
 * still sticks; it just never shows the extras.
 */
export function StickyBar({ className, label, children }: { className?: string; label: string; children: ReactNode }) {
  const marker = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const node = marker.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={marker} aria-hidden="true" />
      <nav aria-label={label} className={className} data-stuck={stuck || undefined}>
        {children}
      </nav>
    </>
  );
}
