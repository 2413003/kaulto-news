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
  eurgbp: { symbol: "EURGBP", name: /eur\s*\/?\s*gbp/i },
  eurjpy: { symbol: "EURJPY", name: /eur\s*\/?\s*jpy/i },
  brent: { symbol: "BZUSD", name: /brent/i },
  gold: { symbol: "GCUSD", name: /gold/i },
};

/** The field of the vendor's Treasury-rates table each yield is read from. */
const YIELDS: Partial<Record<InstrumentId, string>> = {
  us2y: "year2",
  us10y: "year10",
  us30y: "year30",
};

/**
 * https://site.financialmodelingprep.com/developer/docs : /stable/quote,
 * /stable/historical-price-eod/light and /stable/treasury-rates.
 */
export function fmp(key: string): MarketDataProvider {
  const headers = { apikey: key };
  // The vendor's own messages are logged; should one ever repeat the key, the key is taken out first.
  const safe = (message: string) => (key.length >= 8 ? message.split(key).join("[key]") : message).slice(0, 200);

  /** Some refusals arrive as HTTP 200 with a body that says so. */
  function refusal(body: unknown): void {
    if (isRecord(body) && typeof body["Error Message"] === "string") throw new Error(safe(body["Error Message"]));
  }

  /** The first object in the vendor's answer, which is an array with one entry per symbol. */
  function first(body: unknown): Record<string, unknown> | null {
    refusal(body);
    const row = Array.isArray(body) ? body[0] : body;
    return isRecord(row) ? row : null;
  }

  function rows(body: unknown): Record<string, unknown>[] {
    refusal(body);
    // Usually a bare array; some endpoints wrap it as { symbol, historical: [...] }.
    const list = Array.isArray(body) ? body : isRecord(body) && Array.isArray(body.historical) ? body.historical : null;
    if (!list) throw new Error("unexpected response");
    return list.filter(isRecord);
  }

  /** Whether each symbol has come back under the name expected of it. History is only read for one that has. */
  const identified = new Map<string, boolean>();

  async function quote(id: InstrumentId, signal: AbortSignal): Promise<Quote> {
    const { symbol, name } = SYMBOLS[id]!;
    const url = new URL(`${BASE}/quote`);
    url.searchParams.set("symbol", symbol);
    const row = first(await getJson(url, headers, signal));
    if (!row) throw new Error(`no quote for ${symbol}`);
    if (row.symbol !== symbol) throw new Error(`asked for ${symbol}, was sent ${safe(String(row.symbol))}`);
    // An index symbol is only trusted under its name; a currency pair or a future is its own description.
    const named = typeof row.name === "string" && row.name.trim() !== "";
    const wrong = named ? !name.test(row.name as string) : symbol.startsWith("^");
    identified.set(symbol, !wrong);
    if (wrong) throw new Error(`${symbol} is named "${safe(String(row.name))}", which is not the instrument expected`);
    return {
      id,
      last: toNumber(row.price),
      previousClose: toNumber(row.previousClose),
      time: toNumber(row.timestamp) * 1000,
    };
  }

  /** The Treasury's daily par yield curve, as the vendor republishes it: one row a day. */
  async function treasury(id: InstrumentId, from: string, signal: AbortSignal): Promise<DailyClose[]> {
    const url = new URL(`${BASE}/treasury-rates`);
    url.searchParams.set("from", from);
    return rows(await getJson(url, headers, signal)).flatMap((row) => {
      const date = toDate(row.date);
      return date ? [{ date, close: toNumber(row[YIELDS[id]!]) }] : [];
    });
  }

  return {
    key: "fmp",
    source: { label: "Financial Modeling Prep", short: "FMP", href: "https://financialmodelingprep.com" },
    delay: {},
    // Yields are not quoted through the day: each is the day's Treasury rate, with its date and no time.
    daily: { yield: "Treasury daily par yields" },
    // Its oil and gold are futures prices, not spot: the rows say so.
    names: { brent: "Brent crude future", gold: "Gold future" },
    supports: (id) => id in YIELDS || id in SYMBOLS,

    async quotes(ids, signal, explain) {
      const answers = await Promise.allSettled(
        ids.map(async (id): Promise<Quote> => {
          if (!(id in YIELDS)) return quote(id, signal);
          const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
          const days = (await treasury(id, since, signal))
            .filter((day) => Number.isFinite(day.close))
            .sort((a, b) => (a.date < b.date ? 1 : -1));
          if (days.length < 2) throw new Error("fewer than two days of Treasury yields");
          return { id, last: days[0].close, previousClose: days[1].close, day: days[0].date };
        }),
      );
      const reasons = answers.map((answer) => (answer.status === "rejected" ? String(answer.reason?.message ?? answer.reason) : null));
      // None priced: say why. Some priced: return them, and leave the rest to the next vendor with the reason.
      if (reasons.every((reason) => reason !== null)) throw new Error(reasons[0] ?? "no quotes");
      reasons.forEach((reason, index) => {
        if (reason !== null) explain?.(ids[index], reason);
      });
      return answers.flatMap((answer) => (answer.status === "fulfilled" ? [answer.value] : []));
    },

    async history(id, from, signal): Promise<DailyClose[]> {
      if (id in YIELDS) return treasury(id, from, signal);
      const { symbol } = SYMBOLS[id]!;
      // The closes carry no name to check, so the symbol must first have answered to its name as a quote.
      if (!identified.has(symbol)) await quote(id, signal);
      if (!identified.get(symbol)) throw new Error(`${symbol} did not come back under the name expected, so its history is not used`);
      const url = new URL(`${BASE}/historical-price-eod/light`);
      url.searchParams.set("symbol", symbol);
      url.searchParams.set("from", from);
      return rows(await getJson(url, headers, signal)).flatMap((row) => {
        const date = toDate(row.date);
        return date ? [{ date, close: toNumber(row.price ?? row.close) }] : [];
      });
    },
  };
}
