import type { DailyClose, InstrumentId, MarketDataProvider, Quote } from "../types";
import { getJson, isRecord, toDate, toNumber } from "./http";

const BASE = "https://financialmodelingprep.com/stable";

/**
 * The vendor's symbol for each instrument, and what its own name for that
 * symbol must contain. A quote is used only if the name it comes back under
 * matches, so a symbol that turns out to mean something else can never be
 * printed under the wrong label.
 */
const SYMBOLS: Partial<Record<InstrumentId, { symbol: string; name: RegExp }>> = {
  spx: { symbol: "^GSPC", name: /s&p\s*500/i },
  ftse: { symbol: "^FTSE", name: /ftse\s*100/i },
  sxxp: { symbol: "^STOXX", name: /stoxx.*600/i },
  nky: { symbol: "^N225", name: /nikkei\s*225/i },
  eurusd: { symbol: "EURUSD", name: /eur\s*\/?\s*usd/i },
  brent: { symbol: "BZUSD", name: /brent/i },
  gold: { symbol: "GCUSD", name: /gold/i },
};

/** The first object in the vendor's answer, which is an array with one entry per symbol. */
function first(body: unknown): Record<string, unknown> | null {
  const row = Array.isArray(body) ? body[0] : body;
  return isRecord(row) ? row : null;
}

function rows(body: unknown): Record<string, unknown>[] {
  // Usually a bare array; some endpoints wrap it as { symbol, historical: [...] }.
  const list = Array.isArray(body) ? body : isRecord(body) && Array.isArray(body.historical) ? body.historical : null;
  if (!list) throw new Error("unexpected response");
  return list.filter(isRecord);
}

/** The Treasury publishes one par yield curve a day, in the New York afternoon. */
function treasuryTime(date: string): number {
  return Date.parse(`${date}T21:00:00Z`);
}

/**
 * https://site.financialmodelingprep.com/developer/docs : /stable/quote,
 * /stable/historical-price-eod/light and /stable/treasury-rates.
 */
export function fmp(key: string): MarketDataProvider {
  const headers = { apikey: key };

  async function quote(id: InstrumentId, signal: AbortSignal): Promise<Quote> {
    const { symbol, name } = SYMBOLS[id]!;
    const url = new URL(`${BASE}/quote`);
    url.searchParams.set("symbol", symbol);
    const row = first(await getJson(url, headers, signal));
    if (!row) throw new Error(`no quote for ${symbol}`);
    if (row.symbol !== symbol) throw new Error(`asked for ${symbol}, was sent ${String(row.symbol)}`);
    // An index symbol is only trusted under its name; a currency pair or a future is its own description.
    const named = typeof row.name === "string" && row.name.trim() !== "";
    if (named ? !name.test(row.name as string) : symbol.startsWith("^")) {
      throw new Error(`${symbol} is named "${String(row.name)}", which is not the instrument expected`);
    }
    return {
      id,
      last: toNumber(row.price),
      previousClose: toNumber(row.previousClose),
      time: toNumber(row.timestamp) * 1000,
    };
  }

  /** The 10-year yield is not quoted through the day: it is the latest daily par yield and the one before it. */
  async function treasury(from: string, signal: AbortSignal): Promise<DailyClose[]> {
    const url = new URL(`${BASE}/treasury-rates`);
    url.searchParams.set("from", from);
    return rows(await getJson(url, headers, signal)).flatMap((row) => {
      const date = toDate(row.date);
      return date ? [{ date, close: toNumber(row.year10) }] : [];
    });
  }

  return {
    key: "fmp",
    source: { label: "Financial Modeling Prep", href: "https://financialmodelingprep.com" },
    delay: { yield: "updated daily" },
    supports: (id) => id === "us10y" || id in SYMBOLS,

    async quotes(ids, signal) {
      const answers = await Promise.allSettled(
        ids.map(async (id): Promise<Quote> => {
          if (id !== "us10y") return quote(id, signal);
          const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
          const days = (await treasury(since, signal))
            .filter((day) => Number.isFinite(day.close))
            .sort((a, b) => (a.date < b.date ? 1 : -1));
          if (days.length < 2) throw new Error("fewer than two days of Treasury yields");
          return { id, last: days[0].close, previousClose: days[1].close, time: treasuryTime(days[0].date) };
        }),
      );
      const failed = answers.flatMap((answer) => (answer.status === "rejected" ? [String(answer.reason?.message ?? answer.reason)] : []));
      // Some instruments priced: return them and leave the rest to the next vendor. None: say why.
      if (failed.length === ids.length) throw new Error(failed[0] ?? "no quotes");
      return answers.flatMap((answer) => (answer.status === "fulfilled" ? [answer.value] : []));
    },

    async history(id, from, signal): Promise<DailyClose[]> {
      if (id === "us10y") return treasury(from, signal);
      const url = new URL(`${BASE}/historical-price-eod/light`);
      url.searchParams.set("symbol", SYMBOLS[id]!.symbol);
      url.searchParams.set("from", from);
      return rows(await getJson(url, headers, signal)).flatMap((row) => {
        const date = toDate(row.date);
        return date ? [{ date, close: toNumber(row.price ?? row.close) }] : [];
      });
    },
  };
}
