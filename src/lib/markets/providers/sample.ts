import type { DailyClose, InstrumentId, MarketDataProvider, Quote } from "../types";

/**
 * Made-up figures for working on the page without a data vendor. Never a
 * default: it is used only when MARKET_DATA_PROVIDERS is exactly "sample", and
 * the page then says "Sample data, not real prices."
 */
const FIGURES: Record<InstrumentId, { last: number; previousClose: number; yearStart: number; seed: number }> = {
  spx: { last: 6842.31, previousClose: 6813.69, yearStart: 5960.2, seed: 11 },
  ftse: { last: 9214.05, previousClose: 9230.67, yearStart: 8453.3, seed: 23 },
  sxxp: { last: 571.42, previousClose: 569.94, yearStart: 524.2, seed: 37 },
  nky: { last: 46380.12, previousClose: 45902.73, yearStart: 39879.7, seed: 41 },
  us2y: { last: 3.52, previousClose: 3.54, yearStart: 4.25, seed: 47 },
  us10y: { last: 4.18, previousClose: 4.21, yearStart: 4.57, seed: 53 },
  us30y: { last: 4.81, previousClose: 4.8, yearStart: 4.79, seed: 59 },
  eurusd: { last: 1.1642, previousClose: 1.1628, yearStart: 1.0355, seed: 67 },
  eurgbp: { last: 0.8711, previousClose: 0.8702, yearStart: 0.8272, seed: 61 },
  eurjpy: { last: 176.42, previousClose: 175.9, yearStart: 162.8, seed: 73 },
  brent: { last: 68.4, previousClose: 68.98, yearStart: 74.64, seed: 71 },
  gold: { last: 3912.5, previousClose: 3888.01, yearStart: 2624.5, seed: 83 },
};

/** A small seeded generator, so the made-up history is the same on every run. */
function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Weekdays from `from` up to yesterday, as YYYY-MM-DD. */
function weekdays(from: string, now: number): string[] {
  const days: string[] = [];
  const day = new Date(`${from}T00:00:00Z`);
  const end = new Date(now);
  end.setUTCHours(0, 0, 0, 0);
  while (day < end) {
    if (day.getUTCDay() !== 0 && day.getUTCDay() !== 6) days.push(day.toISOString().slice(0, 10));
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return days;
}

export const sampleProvider: MarketDataProvider = {
  key: "sample",
  source: { label: "Sample data" },
  delay: {},
  supports: () => true,

  async quotes(ids): Promise<Quote[]> {
    const time = Date.now();
    return ids.map((id) => ({ id, last: FIGURES[id].last, previousClose: FIGURES[id].previousClose, time }));
  },

  /** A wandering path from the year's opening figure to yesterday's close. */
  async history(id, from): Promise<DailyClose[]> {
    const { yearStart, previousClose, seed } = FIGURES[id];
    const days = weekdays(from, Date.now());
    if (days.length < 2) return [];
    const next = random(seed);
    const last = days.length - 1;
    let drift = 0;
    const wander = days.map(() => (drift += next() - 0.5));
    return days.map((date, index) => {
      const along = index / last;
      // Pinned at both ends: the wander is pulled back to nothing by the final day.
      const noise = (wander[index] - along * wander[last]) * 0.012;
      return { date, close: yearStart * Math.exp(along * Math.log(previousClose / yearStart) + noise) };
    });
  },
};
