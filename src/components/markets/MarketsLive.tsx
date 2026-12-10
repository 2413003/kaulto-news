"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { MarketsView } from "@/lib/markets/types";

interface Live {
  view: MarketsView;
  /** Prices were on this page earlier and are gone for now: their space is kept, so nothing below jumps. */
  hadPrices: boolean;
}

const Markets = createContext<Live | null>(null);

function useLive(): Live {
  const live = useContext(Markets);
  if (!live) throw new Error("useMarkets needs a <MarketsLive> above it");
  return live;
}

/** The prices to print: the page's own, or newer ones fetched since it loaded. */
export function useMarkets(): MarketsView {
  return useLive().view;
}

export function useHadPrices(): boolean {
  return useLive().hadPrices;
}

/** Where the browser asks for newer prices: the same view the page was rendered from. */
const ENDPOINT = "/api/markets";
/**
 * A shared cache hands back the copy it is busy replacing: ask again this
 * soon, this many times. It is also the least time between any two requests.
 */
const FOLLOW_UP_MS = 4000;
const FOLLOW_UPS = 2;
/** The copy turns stale one interval after it was fetched; asking a moment later finds the cache already replacing it. */
const AFTER_STALE_MS = 2000;
/** A request that has not answered by now never will. */
const REQUEST_TIMEOUT_MS = 10_000;
/**
 * How long real prices stay on the page after the server starts answering
 * "unavailable". A vendor's bad few minutes should not wipe figures the reader
 * already has, each still under its own time; a longer outage should be said.
 */
const HOLD_MS = 20 * 60 * 1000;

function isView(value: unknown): value is MarketsView {
  const view = value as MarketsView | null;
  return (
    typeof view === "object" &&
    view !== null &&
    typeof view.status === "string" &&
    Array.isArray(view.quotes) &&
    Array.isArray(view.ribbon) &&
    Array.isArray(view.sources) &&
    Array.isArray(view.ribbonSources) &&
    typeof view.fetchedAt === "number" &&
    typeof view.pricedAt === "number" &&
    typeof view.refreshSeconds === "number" &&
    typeof view.note === "string"
  );
}

/**
 * Keeps the prices on the page current without anyone reloading it. The page
 * arrives with the prices printed; this asks for newer ones about once per
 * refresh interval while the tab is in view and swaps the text in place.
 * Nothing flashes, ticks or animates, and without scripts the page simply
 * keeps the prices it was served with.
 */
export function MarketsLive({ view, children }: { view: MarketsView; children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState({ fetched: view, hadPrices: view.status === "live" });
  const { fetched } = state;

  // The page itself can be rendered again with newer prices; whichever is newer wins,
  // except that a page saying "unavailable" does not take away prices fetched since.
  const pageWins = view.fetchedAt >= fetched.fetchedAt && !(view.status === "unavailable" && fetched.status === "live");
  const current = pageWins ? view : fetched;

  const interval = current.refreshSeconds * 1000;
  const fetchedAt = current.fetchedAt;
  const lastAsked = useRef(0);
  const heldSince = useRef<number | null>(null);
  const shown = useRef(current);
  const pageIsOff = view.status === "off";

  useEffect(() => {
    shown.current = current;
  });

  useEffect(() => {
    if (interval <= 0) return;

    let timer: number | undefined;
    let stopped = false;
    let followUps = 0;
    let request: AbortController | undefined;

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
      request = new AbortController();
      const giveUp = window.setTimeout(() => request?.abort(), REQUEST_TIMEOUT_MS);
      try {
        const response = await fetch(ENDPOINT, { cache: "no-store", signal: request.signal });
        const body: unknown = response.ok ? await response.json() : null;
        if (isView(body)) next = body;
      } catch {
        // Offline, too slow, or cut short: the prices on the page stay, and the next round tries again.
      } finally {
        window.clearTimeout(giveUp);
      }
      if (stopped) return;

      const now = shown.current;
      let news = next !== null && next.fetchedAt > fetchedAt;

      // Another server may answer with prices older than those already here: they are no news.
      if (news && next!.status === "live" && now.status === "live" && next!.pricedAt < now.pricedAt) news = false;

      if (news && next!.status === "unavailable" && now.status === "live") {
        // Real prices stay for a while; the server is asked again as usual.
        heldSince.current ??= performance.now();
        if (performance.now() - heldSince.current < HOLD_MS) {
          followUps = 0;
          wait(interval);
          return;
        }
      }

      if (news) {
        const accepted = next!;
        if (accepted.status !== "unavailable") heldSince.current = null;
        // Newer prices: this effect starts over from them, with a fresh timer.
        setState((previous) => ({ fetched: accepted, hadPrices: previous.hadPrices || accepted.status === "live" }));
        // A data vendor connected or disconnected changes what the page is made of, not only its figures.
        if ((accepted.status === "off") !== pageIsOff) router.refresh();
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

    // The first request is timed for just after the page's copy turns stale, so one request,
    // and one follow-up, usually brings the next prices. A page served from a cache may already
    // be that old: then ask straight away, though never within a few seconds of the last request.
    // The reader's clock may be wrong, so it can bring a request forward but never put one off.
    const due = () => {
      const now = Date.now();
      const sinceLast = lastAsked.current + FOLLOW_UP_MS - now;
      return Math.max(0, sinceLast, Math.min(interval, fetchedAt + interval - now) + AFTER_STALE_MS);
    };
    const onVisibility = () => {
      if (document.hidden) window.clearTimeout(timer);
      else wait(due());
    };

    wait(due());
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      request?.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [interval, fetchedAt, pageIsOff, router]);

  const live: Live = { view: current, hadPrices: state.hadPrices && current.status === "unavailable" };
  return <Markets value={live}>{children}</Markets>;
}
