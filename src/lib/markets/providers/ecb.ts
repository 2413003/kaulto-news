import type { DailyClose, InstrumentId, MarketDataProvider, Quote } from "../types";
import { getText, shared } from "./http";

const BASE = "https://www.ecb.europa.eu/stats/eurofxref";
/** The last ninety days, and everything since 1999: the short file is read unless more is asked for. */
const RECENT = "eurofxref-hist-90d.xml";
const FULL = "eurofxref-hist.xml";
const RECENT_DAYS = 80;

/** The currency each pair quotes one euro in. */
const CURRENCIES: Partial<Record<InstrumentId, string>> = {
  eurusd: "USD",
  eurgbp: "GBP",
  eurjpy: "JPY",
};

/** One day's reference rates: units of each currency for one euro. */
export interface ReferenceDay {
  date: string;
  rates: Record<string, number>;
}

/**
 * Reads the ECB's file: <Cube time="2026-12-10"> holding one
 * <Cube currency="USD" rate="1.0855"/> per currency. The daily file quotes its
 * attributes with single marks and the history files with double; both are read.
 */
export function parseReferenceRates(xml: string): ReferenceDay[] {
  if (!xml.includes("<Cube")) throw new Error("unexpected response");
  const days: ReferenceDay[] = [];
  for (const [, date, body] of xml.matchAll(/<Cube\s+time=["'](\d{4}-\d{2}-\d{2})["']\s*>([\s\S]*?)<\/Cube>/g)) {
    const rates: ReferenceDay["rates"] = {};
    for (const [, currency, text] of body.matchAll(/<Cube\s+currency=["']([A-Z]{3})["']\s+rate=["']([0-9.]+)["']\s*\/>/g)) {
      const rate = Number(text);
      if (Number.isFinite(rate)) rates[currency] = rate;
    }
    days.push({ date, rates });
  }
  return days.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/**
 * The European Central Bank's euro foreign exchange reference rates, read from
 * its own public files: no key, free to republish with the ECB named as the
 * source. They are one fixing a day, set around 14:10 Central European Time
 * and published about 16:00, for information only: they are not live market
 * prices and say so on the page. The ECB publishes levels, not changes, so the
 * day's move is this site's own arithmetic, which its terms ask to be said.
 *
 * https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html
 */
export function ecb(): MarketDataProvider {
  const file = shared(10 * 60 * 1000, 10_000, async (name, signal) => parseReferenceRates(await getText(new URL(`${BASE}/${name}`), signal)));

  const series = (days: readonly ReferenceDay[], id: InstrumentId): DailyClose[] => {
    const currency = CURRENCIES[id]!;
    return days.flatMap((day) => (day.rates[currency] === undefined ? [] : [{ date: day.date, close: day.rates[currency] }]));
  };

  return {
    key: "ecb",
    source: {
      label: "European Central Bank",
      short: "ECB",
      href: "https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html",
    },
    delay: {},
    daily: { fx: "ECB euro reference rates" },
    caveat: "Changes in the reference rates are calculated by this site.",
    supports: (id) => id in CURRENCIES,

    async quotes(ids, signal, explain): Promise<Quote[]> {
      const days = await file(RECENT, signal);
      return ids.flatMap((id): Quote[] => {
        const rates = series(days, id);
        if (rates.length < 2) {
          explain?.(id, "fewer than two days of rates in the file");
          return [];
        }
        const [previous, latest] = rates.slice(-2);
        return [{ id, last: latest.close, previousClose: previous.close, day: latest.date }];
      });
    },

    async history(id, from, signal): Promise<DailyClose[]> {
      const recentFrom = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const days = await file(from >= recentFrom ? RECENT : FULL, signal);
      return series(days, id).filter((point) => point.date >= from);
    },
  };
}
