import type { DailyClose, InstrumentId, MarketDataProvider, Quote } from "../types";
import { getText, shared } from "./http";

const FEED = "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml";

/** The field of the daily par yield curve each instrument is read from. */
const FIELDS: Partial<Record<InstrumentId, string>> = {
  us2y: "BC_2YEAR",
  us10y: "BC_10YEAR",
  us30y: "BC_30YEAR",
};

/** One day's curve: the rates wanted here, in per cent. */
export interface Curve {
  date: string;
  rates: Partial<Record<InstrumentId, number>>;
}

/**
 * Reads the Treasury's feed: an Atom document with one <entry> a day, each
 * holding d:NEW_DATE and one d:BC_... element per maturity. A day or a
 * maturity that cannot be read is left out, never guessed.
 */
export function parseCurves(xml: string): Curve[] {
  if (!xml.includes("<feed")) throw new Error("unexpected response");
  const curves: Curve[] = [];
  for (const [, entry] of xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/g)) {
    const date = /<d:NEW_DATE\b[^>]*>(\d{4}-\d{2}-\d{2})/.exec(entry)?.[1];
    if (!date) continue;
    const rates: Curve["rates"] = {};
    for (const [id, field] of Object.entries(FIELDS) as [InstrumentId, string][]) {
      const text = new RegExp(`<d:${field}\\b[^>]*>([^<]+)<`).exec(entry)?.[1];
      const rate = text === undefined ? Number.NaN : Number(text);
      if (Number.isFinite(rate)) rates[id] = rate;
    }
    curves.push({ date, rates });
  }
  return curves.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * The U.S. Treasury's daily par yield curve rates, read from its own public
 * feed: no key, no licence fee, free to republish with the source named. The
 * Treasury publishes one curve each business day, in the New York afternoon,
 * so these are end-of-day figures: each carries the day it is for and no time.
 *
 * https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve
 */
export function treasury(): MarketDataProvider {
  // A month or a year, as the feed's own filter: "field_tdr_date_value_month=202612".
  const curves = shared(10 * 60 * 1000, 10_000, async (filter, signal): Promise<Curve[]> => {
    const url = new URL(`${FEED}?data=daily_treasury_yield_curve&${filter}`);
    try {
      return parseCurves(await getText(url, signal));
    } catch (error) {
      // A month or a year with nothing published yet is "not found", which here only means "none so far".
      if (error instanceof Error && error.message === "HTTP 404") return [];
      throw error;
    }
  });

  return {
    key: "treasury",
    source: {
      label: "U.S. Department of the Treasury",
      short: "US Treasury",
      href: "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve",
    },
    delay: {},
    daily: { yield: "Treasury daily par yields" },
    supports: (id) => id in FIELDS,

    async quotes(ids, signal, explain): Promise<Quote[]> {
      const now = new Date();
      const month = (date: Date) => `field_tdr_date_value_month=${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}`;
      let days = await curves(month(now), signal);
      // In a month's first days there are not yet two curves in it to compare.
      if (days.length < 2) {
        const before = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
        days = [...(await curves(month(before), signal)), ...days];
      }

      return ids.flatMap((id): Quote[] => {
        const rates = days.flatMap((day) => (day.rates[id] === undefined ? [] : [{ date: day.date, rate: day.rates[id] }]));
        if (rates.length < 2) {
          explain?.(id, "fewer than two days of rates in the feed");
          return [];
        }
        const [previous, latest] = rates.slice(-2);
        return [{ id, last: latest.rate, previousClose: previous.rate, day: latest.date }];
      });
    },

    async history(id, from, signal): Promise<DailyClose[]> {
      const first = Number(from.slice(0, 4));
      const last = new Date().getUTCFullYear();
      const years = Array.from({ length: Math.max(0, last - first) + 1 }, (_, index) => first + index);
      const days = (await Promise.all(years.map((year) => curves(`field_tdr_date_value=${year}`, signal)))).flat();
      return days.flatMap((day) => (day.date >= from && day.rates[id] !== undefined ? [{ date: day.date, close: day.rates[id] }] : []));
    },
  };
}
