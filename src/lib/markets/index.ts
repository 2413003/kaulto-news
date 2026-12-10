import { cacheLife } from "next/cache";
import { londonDate } from "./format";
import { INDEX_CHART_IDS, YIELD_CHART_IDS, shownInstruments } from "./instruments";
import { chainFor, chainRefusals, loadHistories, loadQuotes } from "./load";
import { providerSetup } from "./providers";
import type { DailyClose, InstrumentId, MarketDataProvider, MarketsHistoryView, MarketsView, Quote } from "./types";
import { TREND_SESSIONS, buildHistoryView, buildMarketsView, chartHistoryStart, chartPeriod } from "./view";

const DEFAULT_REFRESH_SECONDS = 60;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** How often prices are fetched again, from MARKET_DATA_REFRESH_SECONDS: between 15 seconds and an hour. */
function refreshSeconds(): number {
  const asked = Number(process.env.MARKET_DATA_REFRESH_SECONDS);
  if (!Number.isFinite(asked) || asked <= 0) return DEFAULT_REFRESH_SECONDS;
  return Math.min(3600, Math.max(15, Math.round(asked)));
}

/**
 * What the server remembers between refreshes. The page and /api/markets are
 * built as separate bundles, each with its own copy of this module, so the
 * memory is hung on the process itself: one store, whichever of them asks.
 * It lasts as long as the server process does. A serverless host that starts a
 * fresh process for each request keeps nothing, and the page then simply shows
 * what the vendors answered this time.
 */
interface Store {
  /** Each instrument's last good quote: shown, under its own time, when its vendor misses a round. */
  quotes: Map<InstrumentId, { quote: Quote; provider: MarketDataProvider; fetchedAt: number }>;
  /** Daily closes already in hand, so a retry asks only for what is still missing. */
  histories: Map<string, { closes: DailyClose[]; provider: MarketDataProvider; at: number }>;
  /** When each log line was last written: a fault that lasts all day is logged hourly, not every minute. */
  reported: Map<string, number>;
}

const STORE = Symbol.for("kaulto.markets.store");

function store(): Store {
  const scope = globalThis as { [STORE]?: Store };
  return (scope[STORE] ??= { quotes: new Map(), histories: new Map(), reported: new Map() });
}

/** A quote is kept this long after it was last fetched successfully, however old the price itself is: a closed market's last price is still its price. */
const QUOTE_KEEP_MS = 12 * HOUR_MS;
/** Closes are kept a little under the hour between their refreshes, so each hourly refresh fetches them anew. */
const HISTORY_KEEP_MS = 55 * 60 * 1000;

function report(message: string) {
  const { reported } = store();
  const now = Date.now();
  for (const [line, at] of reported) if (now - at > HOUR_MS) reported.delete(line);
  if (reported.has(message)) return;
  reported.set(message, now);
  console.warn(`[markets] ${message}`);
}

/**
 * The ribbon and the markets table. Cached and shared by every visitor: the
 * vendors are asked once per refresh interval however many people are reading,
 * and the page is prerendered with the result. "remote" asks the host for a
 * cache shared by all its instances where it has one, which is what keeps a
 * rate-limited vendor from being asked by each instance in turn.
 */
export async function getMarketsView(): Promise<MarketsView> {
  "use cache: remote";
  const refresh = refreshSeconds();
  // Fresh for one interval, then refreshed in the background while readers keep the copy in hand.
  // With no reader for an hour the copy is dropped, and the next reader waits for the vendors (a few seconds at most).
  cacheLife({ stale: 300, revalidate: refresh, expire: Math.max(3600, refresh * 2) });

  const fetchedAt = Date.now();
  const setup = providerSetup();
  setup.problems.forEach(report);

  if (setup.mode === "off") {
    return buildMarketsView({
      status: "off",
      shown: { table: [], ribbon: [] },
      quotes: [],
      priced: new Map(),
      fetchedAt,
      refreshSeconds: refresh,
    });
  }

  const { providers } = setup;
  const shown = shownInstruments((id) => providers.some((provider) => provider.supports(id)));
  chainRefusals(shown.table, providers).forEach(report);
  const names: Partial<Record<InstrumentId, string>> = {};
  for (const id of shown.table) names[id] = chainFor(id, providers)[0]?.names?.[id];

  const { quotes, priced } = await loadQuotes(providers, shown.table, report);

  if (setup.mode === "sample") {
    return buildMarketsView({ status: "sample", shown, quotes, priced, names, fetchedAt, refreshSeconds: 0 });
  }

  // Remember what answered; fill what did not from the last time it did.
  const kept = store().quotes;
  for (const quote of quotes) kept.set(quote.id, { quote, provider: priced.get(quote.id)!, fetchedAt });
  const held = new Set<InstrumentId>();
  for (const id of shown.table) {
    const last = kept.get(id);
    if (priced.has(id) || !last || fetchedAt - last.fetchedAt > QUOTE_KEEP_MS || !providers.includes(last.provider)) continue;
    quotes.push(last.quote);
    priced.set(id, last.provider);
    held.add(id);
  }

  // With nothing to print, the view says the data is unavailable.
  return buildMarketsView({ status: "live", shown, quotes, priced, names, held, fetchedAt, refreshSeconds: refresh });
}

/**
 * The sparklines and the chart: daily closes, which change once a day per
 * market, so they are fetched far less often than the prices: hourly once
 * everything that can be had is in hand, and every five minutes until then.
 */
export async function getMarketsHistory(): Promise<MarketsHistoryView> {
  "use cache: remote";

  const setup = providerSetup();
  if (setup.mode === "off") {
    // Looked at again soon, so a vendor connected later is picked up without a rebuild.
    cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
    return { trends: {}, chart: null };
  }

  const { providers } = setup;
  const supported = (id: InstrumentId) => providers.some((provider) => provider.supports(id));
  const shown = shownInstruments(supported);

  const now = Date.now();
  const period = chartPeriod(londonDate(now));
  const chartFrom = chartHistoryStart(period);
  // Enough calendar days to hold a month of sessions, holidays included.
  const trendFrom = londonDate(now - (TREND_SESSIONS * 2 + 10) * DAY_MS);

  // The chart compares share indices where at least two can be had, and otherwise shows Treasury yields.
  const indices = INDEX_CHART_IDS.filter(supported);
  const chartIds = indices.length >= 2 ? indices : YIELD_CHART_IDS.filter(supported);
  const wanted = [...new Set([...shown.table, ...chartIds])].map((id) => ({ id, from: chartIds.includes(id) ? chartFrom : trendFrom }));

  const kept = store().histories;
  for (const [key, entry] of kept) if (now - entry.at > HISTORY_KEEP_MS) kept.delete(key);

  const histories: Partial<Record<InstrumentId, DailyClose[]>> = {};
  const suppliers = new Map<InstrumentId, MarketDataProvider>();
  const missing = wanted.filter((request) => {
    const entry = kept.get(`${request.id}:${request.from}`);
    if (!entry || !providers.includes(entry.provider)) return true;
    histories[request.id] = entry.closes;
    suppliers.set(request.id, entry.provider);
    return false;
  });

  const loaded = await loadHistories(providers, missing, report);
  for (const request of missing) {
    const closes = loaded.histories[request.id];
    const provider = loaded.suppliers.get(request.id);
    if (!closes || !provider) continue;
    histories[request.id] = closes;
    suppliers.set(request.id, provider);
    kept.set(`${request.id}:${request.from}`, { closes, provider, at: now });
  }

  const view = buildHistoryView({ histories, suppliers, period, shown: shown.table, sample: setup.mode === "sample", report });

  // What a vendor flatly refuses will not arrive by asking again in five minutes; anything else might.
  const complete = wanted.every((request) => histories[request.id] !== undefined || loaded.refused.has(request.id));
  if (complete) cacheLife("hours");
  else cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  return view;
}
