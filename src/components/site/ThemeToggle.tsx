"use client";

import { useLayoutEffect } from "react";
import styles from "./ThemeToggle.module.css";

/**
 * Flips between the light and dark palettes and remembers the choice.
 * Both icons are always rendered and CSS shows the right one for the active
 * scheme, so the server and the browser agree on the markup.
 */
export function ThemeToggle({ className }: { className?: string }) {
  // Strict Mode's remount in development clears the attribute the inline script set
  // on <html>; put it back before paint. Does nothing in a production build.
  useLayoutEffect(() => {
    try {
      const stored = localStorage.getItem("theme");
      if (stored === "light" || stored === "dark") document.documentElement.dataset.theme = stored;
    } catch {
      // No storage: the system setting applies.
    }
  }, []);

  function toggle() {
    const root = document.documentElement;
    const current =
      root.dataset.theme ??
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = current === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Private browsing: the choice simply lasts for this visit.
    }
  }

  return (
    <button
      type="button"
      className={[styles.toggle, className].filter(Boolean).join(" ")}
      onClick={toggle}
      aria-label="Switch between light and dark theme"
    >
      <svg className={styles.sun} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
      </svg>
      <svg className={styles.moon} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
    </button>
  );
}
