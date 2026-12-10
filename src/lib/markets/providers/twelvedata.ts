import type { DailyClose, InstrumentId, MarketDataProvider, Quote } from "../types";
import { getJson, isRecord, toDate, toNumber } from "./http";

const BASE = "https://api.twelvedata.com";

/**
 * Twelve Data has no share-index levels (its index product is "coming soon"),
 * so this adapter prices currencies and commodities only. Its bond symbols are
 * left out until a key is at hand to confirm that the quote is the yield.
 */
const SYMBOLS: Partial<Record<InstrumentId, string>> = {
  eurusd: "EUR/USD",
  brent: "XBR/USD",
  gold: "XAU/USD",
};

/** The vendor answers some failures with HTTP 200 and a body that says so. */
function failure(body: unknown): string | null {
  if (!isRecord(body) || body.status !== "error") return null;
  return typeof body.message === "string" ? body.message : `code ${String(body.code)}`;
}

function quoteFrom(id: InstrumentId, body: unknown): Quote | null {
  if (!isRecord(body) || failure(body)) return null;
  // `last_quote_at` is the last minute priced; `timestamp` is only the start of the day's bar.
  const seconds = toNumber(body.last_quote_at ?? body.timestamp);
  const quote = { id, last: toNumber(body.close), previousClose: toNumber(body.previous_close), time: seconds * 1000 };
  return Number.isFinite(quote.last) && Number.isFinite(quote.previousClose) && Number.isFinite(quote.time) ? quote : null;
}

/** https://twelvedata.com/docs : /quote and /time_series, one credit per symbol. */
export function twelveData(key: string): MarketDataProvider {
  const headers = { Authorization: `apikey ${key}` };

  return {
    key: "twelvedata",
    // The credit Twelve Data asks for wherever its data is shown outside the company, linked.
    source: { label: "Twelve Data", href: "https://twelvedata.com" },
    // Spot currencies and metals are priced through the day, a minute or two behind.
    delay: {},
    supports: (id) => id in SYMBOLS,

    async quotes(ids, signal) {
      const wanted = ids.filter((id) => SYMBOLS[id]);
      const url = new URL(`${BASE}/quote`);
      url.searchParams.set("symbol", wanted.map((id) => SYMBOLS[id]).join(","));
      const body = await getJson(url, headers, signal);
      const problem = failure(body);
      if (problem) throw new Error(problem);
      if (!isRecord(body)) throw new Error("unexpected response");

      // One symbol comes back as the quote itself; several come back keyed by symbol.
      if (wanted.length === 1) return [quoteFrom(wanted[0], body)].filter((quote) => quote !== null);
      return wanted.flatMap((id) => quoteFrom(id, body[SYMBOLS[id]!]) ?? []);
    },

    async history(id, from, signal): Promise<DailyClose[]> {
      const url = new URL(`${BASE}/time_series`);
      url.searchParams.set("symbol", SYMBOLS[id]!);
      url.searchParams.set("interval", "1day");
      url.searchParams.set("start_date", from);
      url.searchParams.set("order", "asc");
      url.searchParams.set("outputsize", "5000");
      const body = await getJson(url, headers, signal);
      const problem = failure(body);
      if (problem) throw new Error(problem);
      if (!isRecord(body) || !Array.isArray(body.values)) throw new Error("unexpected response");

      return body.values.flatMap((row) => {
        const date = isRecord(row) ? toDate(row.datetime) : null;
        return date && isRecord(row) ? [{ date, close: toNumber(row.close) }] : [];
      });
    },
  };
}
