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
  eurgbp: "EUR/GBP",
  eurjpy: "EUR/JPY",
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
  // The vendor's own messages are logged; should one ever repeat the key, the key is taken out first.
  const safe = (message: string) => (key.length >= 8 ? message.split(key).join("[key]") : message).slice(0, 200);

  return {
    key: "twelvedata",
    // The credit Twelve Data asks for wherever its data is shown outside the company, linked.
    source: { label: "Twelve Data", href: "https://twelvedata.com", credit: "Data provided by Twelve Data" },
    // Spot currencies and metals are priced through the day, a minute or two behind.
    delay: {},
    // Its oil and gold are spot prices, not the futures most tickers show: the rows say so.
    names: { brent: "Brent spot", gold: "Gold spot" },
    supports: (id) => id in SYMBOLS,

    async quotes(ids, signal, explain) {
      const wanted = ids.filter((id) => SYMBOLS[id]);
      const url = new URL(`${BASE}/quote`);
      url.searchParams.set("symbol", wanted.map((id) => SYMBOLS[id]).join(","));
      const body = await getJson(url, headers, signal);
      const problem = failure(body);
      if (problem) throw new Error(safe(problem));
      if (!isRecord(body)) throw new Error("unexpected response");

      // One symbol comes back as the quote itself; several come back keyed by symbol.
      const answers = wanted.length === 1 ? { [SYMBOLS[wanted[0]]!]: body } : body;
      if (!wanted.some((id) => SYMBOLS[id]! in answers)) throw new Error("unexpected response: none of the symbols asked for is in it");

      return wanted.flatMap((id) => {
        const answer = answers[SYMBOLS[id]!];
        const quote = quoteFrom(id, answer);
        if (!quote) explain?.(id, safe(failure(answer) ?? (answer === undefined ? "not in the answer" : "the quote is incomplete")));
        return quote ?? [];
      });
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
      if (problem) throw new Error(safe(problem));
      if (!isRecord(body) || !Array.isArray(body.values)) throw new Error("unexpected response");

      return body.values.flatMap((row) => {
        const date = isRecord(row) ? toDate(row.datetime) : null;
        return date && isRecord(row) ? [{ date, close: toNumber(row.close) }] : [];
      });
    },
  };
}
