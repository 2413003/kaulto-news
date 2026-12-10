"use client";

import type { CSSProperties, FocusEvent, ReactNode } from "react";

/**
 * A list that may scroll sideways on small screens. Browsers do not always
 * scroll a half-visible item fully into view when it takes keyboard focus, so
 * this does: whatever is focused inside the list is brought wholly on screen.
 */
export function ScrollList({ className, style, children }: { className?: string; style?: CSSProperties; children: ReactNode }) {
  const reveal = (event: FocusEvent<HTMLUListElement>) => {
    event.target.closest("li")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  return (
    <ul className={className} style={style} onFocus={reveal}>
      {children}
    </ul>
  );
}
