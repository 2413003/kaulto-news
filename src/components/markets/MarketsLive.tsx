"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { MarketsView } from "@/lib/markets/types";

const Markets = createContext<MarketsView | null>(null);

/** The prices to print: the page's own, or newer ones fetched since it loaded. */
export function useMarkets(): MarketsView {
  const view = useContext(Markets);
  if (!view) throw new Error("useMarkets needs a <MarketsLive> above it");
  return view;
}

/** Where the browser asks for newer prices: the same view the page was rendered from. */
const ENDPOINT = "/api/markets";
/**
 * A shared cache may hand back the copy it is busy replacing: ask again this
 * soon, this many times. It is also the least time between any two requests.
 */
const FOLLOW_UP_MS = 4000;
const FOLLOW_UPS = 2;

function isView(value: unknown): value is MarketsView {
  const view = value as MarketsView | null;
  return (
    typeof view === "object" &&
    view !== null &&
    Array.isArray(view.quotes) &&
    Array.isArray(view.sources) &&
    typeof view.fetchedAt === "number" &&
    typeof view.refreshSeconds === "number" &&
    typeof view.note === "string"
  );
}

/**
 * Keeps the prices on the page current without anyone reloading it. The page
 * arrives with the prices printed; this asks for newer ones once per refresh
 * interval while the tab is in view and swaps the text in place. Nothing
 * flashes, ticks or animates, and without scripts the page simply keeps the
 * prices it was served with.
 */
export function MarketsLive({ view, children }: { view: MarketsView; children: ReactNode }) {
  const [fetched, setFetched] = useState(view);
  // The page itself can be rendered again with newer prices; whichever is newer wins.
  const current = view.fetchedAt >= fetched.fetchedAt ? view : fetched;

  const interval = current.refreshSeconds * 1000;
  const fetchedAt = current.fetchedAt;
  const lastAsked = useRef(0);

  useEffect(() => {
    if (interval <= 0) return;

    let timer: number | undefined;
    let stopped = false;
    let followUps = 0;
    const abort = new AbortController();

    const wait = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(ask, ms);
    };

    async function ask() {
      if (stopped) return;
      // Out of sight, nothing is fetched; coming back into view asks at once.
      if (document.hidden) return;
      let next: MarketsView | null = null;
      lastAsked.current = Date.now();
      try {
        const response = await fetch(ENDPOINT, { cache: "no-store", signal: abort.signal });
        const body: unknown = response.ok ? await response.json() : null;
        if (isView(body)) next = body;
      } catch {
        // Offline, or the request was cut short: the prices on the page stay, and the next round tries again.
      }
      if (stopped) return;

      if (next && next.fetchedAt > fetchedAt) {
        // Newer prices: this effect starts over from them, with a fresh timer.
        setFetched(next);
        return;
      }
      if (next && followUps < FOLLOW_UPS) {
        followUps += 1;
        wait(FOLLOW_UP_MS);
        return;
      }
      followUps = 0;
      wait(interval);
    }

    // A page served from a cache may already be an interval old: then ask straight away,
    // though never within a few seconds of the last request. The reader's clock may be
    // wrong, so it can bring a request forward but never put one off beyond the interval.
    const due = () => {
      const now = Date.now();
      const sinceLast = lastAsked.current + FOLLOW_UP_MS - now;
      return Math.max(0, sinceLast, Math.min(interval, fetchedAt + interval - now));
    };
    const onVisibility = () => {
      if (document.hidden) window.clearTimeout(timer);
      else wait(due());
    };

    wait(due());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      abort.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [interval, fetchedAt]);

  return <Markets value={current}>{children}</Markets>;
}
