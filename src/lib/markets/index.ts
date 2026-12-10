import { cacheLife } from "next/cache";
import { londonDate } from "./format";
import { CHART_IDS, INSTRUMENT_IDS, spec } from "./instruments";
import { loadHistories, loadQuotes, sourcesOf } from "./load";
import { providerSetup } from "./providers";
import type { InstrumentId, MarketsHistoryView, MarketsView, Quote } from "./types";
import { TREND_SESSIONS, buildHistoryView, buildMarketsView, chartHistoryStart, chartPeriod } from "./view";

const DEFAULT_REFRESH_SECONDS = 60;

/** How often prices are fetched again, from MARKET_DATA_REFRESH_SECONDS: between 15 seconds and an hour. */
function refreshSeconds(): number {
  const asked = Number(process.env.MARKET_DATA_REFRESH_SECONDS);
  if (!Number.isFinite(asked) || asked <= 0) return DEFAULT_REFRESH_SECONDS;
  return Math.min(3600, Math.max(15, Math.round(asked)));
}

function report(message: string) {
  console.warn(`[markets] ${message}`);
}

/**
 * The last complete answer, kept in memory. If every provider fails on a later
 * refresh the page goes on showing these figures under their true time rather
 * than a row of dashes. (A long-running server keeps it; a serverless function
 * usually will not, and then the page says the data is unavailable.)
 */
let lastGood: { quotes: Quote[]; delays: Partial<Record<InstrumentId, string | null>>; sources: ReturnType<typeof sourcesOf> } | null =
  null;
const LAST_GOOD_MAX_AGE_MS = 12 * 60 * 60 * 1000;

/**
 * The ribbon and the markets table. Cached and shared by every visitor: the
 * providers are asked once per refresh interval however many people are
 * reading, and the page is prerendered with the result. "remote" asks the host
 * for a cache shared by all its instances where it has one, which is what keeps
 * a rate-limited vendor from being asked by each instance in turn.
 */
export async function getMarketsView(): Promise<MarketsView> {
  "use cache: remote";
  const refresh = refreshSeconds();
  // Fresh for one interval, then refreshed in the background; rebuilt outright after an hour without readers.
  cacheLife({ stale: 300, revalidate: refresh, expire: 3600 });

  const fetchedAt = Date.now();
  const setup = providerSetup();
  setup.problems.forEach(report);

  if (setup.mode === "off") {
    return buildMarketsView({ status: "off", quotes: [], delays: {}, sources: [], fetchedAt, refreshSeconds: 0 });
  }

  const { quotes, priced } = await loadQuotes(setup.providers, INSTRUMENT_IDS, report);

  if (setup.mode === "sample") {
    return buildMarketsView({ status: "sample", quotes, delays: {}, sources: [], fetchedAt, refreshSeconds: 0 });
  }

  if (quotes.length === 0) {
    const newest = lastGood ? Math.max(...lastGood.quotes.map((quote) => quote.time)) : 0;
    if (lastGood && fetchedAt - newest < LAST_GOOD_MAX_AGE_MS) {
      return buildMarketsView({ status: "live", ...lastGood, fetchedAt, refreshSeconds: refresh });
    }
    return buildMarketsView({ status: "unavailable", quotes: [], delays: {}, sources: [], fetchedAt, refreshSeconds: refresh });
  }

  const delays: Partial<Record<InstrumentId, string | null>> = {};
  for (const [id, provider] of priced) {
    delays[id] = provider.delay[spec(id).kind] ?? null;
  }
  const sources = sourcesOf(priced.values());
  lastGood = { quotes, delays, sources };

  return buildMarketsView({ status: "live", quotes, delays, sources, fetchedAt, refreshSeconds: refresh });
}

/**
 * The sparklines and the chart: daily closes, which change once a day per
 * market, so they are fetched far less often than the prices.
 */
export async function getMarketsHistory(): Promise<MarketsHistoryView> {
  "use cache: remote";

  const setup = providerSetup();
  if (setup.mode === "off") {
    cacheLife("hours");
    return { trends: {}, chart: null };
  }

  const now = Date.now();
  const period = chartPeriod(londonDate(now));
  const chartFrom = chartHistoryStart(period);
  // Enough calendar days to hold a month of sessions, holidays included.
  const trendFrom = londonDate(now - (TREND_SESSIONS * 2 + 10) * 24 * 60 * 60 * 1000);

  const { histories, used } = await loadHistories(
    setup.providers,
    INSTRUMENT_IDS.map((id) => ({ id, from: CHART_IDS.includes(id) ? chartFrom : trendFrom })),
    report,
  );

  const view = buildHistoryView({ histories, period, sources: setup.mode === "sample" ? [] : sourcesOf(used) });
  // With everything in hand the closes hold for an hour; with something missing, try again sooner.
  const complete = view.chart !== null && INSTRUMENT_IDS.every((id) => view.trends[id]);
  if (complete) cacheLife("hours");
  else cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  return view;
}
