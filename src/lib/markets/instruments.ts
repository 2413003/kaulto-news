import type { InstrumentId, InstrumentSpec } from "./types";

/** The eight instruments on the page, in the order the table prints them: shares, rates, currencies, commodities. */
export const INSTRUMENTS: readonly InstrumentSpec[] = [
  { id: "spx", name: "S&P 500", kind: "index", digits: 2, plausible: [1000, 50000] },
  { id: "ftse", name: "FTSE 100", kind: "index", digits: 2, plausible: [2000, 50000] },
  { id: "sxxp", name: "Stoxx 600", kind: "index", digits: 2, plausible: [150, 2500] },
  { id: "nky", name: "Nikkei 225", kind: "index", digits: 2, plausible: [8000, 300000] },
  { id: "us10y", name: "US 10-year", kind: "yield", digits: 2, suffix: "%", plausible: [0.05, 25] },
  { id: "eurusd", name: "EUR/USD", kind: "fx", digits: 4, plausible: [0.5, 2.5] },
  { id: "brent", name: "Brent crude", kind: "commodity", digits: 2, prefix: "$", plausible: [5, 500] },
  { id: "gold", name: "Gold", kind: "commodity", digits: 2, prefix: "$", plausible: [300, 30000] },
];

export const INSTRUMENT_IDS: readonly InstrumentId[] = INSTRUMENTS.map((spec) => spec.id);

/** The six in the ribbon under the masthead. */
export const RIBBON_IDS: readonly InstrumentId[] = ["spx", "sxxp", "nky", "us10y", "eurusd", "brent"];

/** The four share indices the chart compares. */
export const CHART_IDS: readonly InstrumentId[] = ["spx", "ftse", "sxxp", "nky"];

export function spec(id: InstrumentId): InstrumentSpec {
  const found = INSTRUMENTS.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown instrument: ${id}`);
  return found;
}
