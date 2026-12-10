import type { InstrumentId, InstrumentSpec } from "./types";

/**
 * Every instrument the page knows how to print, in the order the table prints
 * them: shares, rates, currencies, commodities. Which of them appear depends
 * on the data vendors connected: an instrument nobody can price is not shown.
 */
export const INSTRUMENTS: readonly InstrumentSpec[] = [
  { id: "spx", name: "S&P 500", kind: "index", digits: 2, plausible: [1000, 50000] },
  { id: "ftse", name: "FTSE 100", kind: "index", digits: 2, plausible: [2000, 50000] },
  { id: "sxxp", name: "Stoxx 600", kind: "index", digits: 2, plausible: [150, 2500] },
  { id: "nky", name: "Nikkei 225", kind: "index", digits: 2, plausible: [8000, 300000] },
  { id: "us2y", name: "US 2-year", kind: "yield", digits: 2, suffix: "%", plausible: [0.01, 25] },
  { id: "us10y", name: "US 10-year", kind: "yield", digits: 2, suffix: "%", plausible: [0.05, 25] },
  { id: "us30y", name: "US 30-year", kind: "yield", digits: 2, suffix: "%", plausible: [0.1, 25] },
  { id: "eurusd", name: "EUR/USD", kind: "fx", digits: 4, plausible: [0.5, 2.5] },
  { id: "eurgbp", name: "EUR/GBP", kind: "fx", digits: 4, plausible: [0.4, 1.5] },
  { id: "eurjpy", name: "EUR/JPY", kind: "fx", digits: 2, plausible: [50, 400] },
  { id: "brent", name: "Brent crude", kind: "commodity", digits: 2, prefix: "$", plausible: [5, 500] },
  { id: "gold", name: "Gold", kind: "commodity", digits: 2, prefix: "$", plausible: [300, 30000] },
];

export const INSTRUMENT_IDS: readonly InstrumentId[] = INSTRUMENTS.map((spec) => spec.id);

/** The table has room for this many rows beside the chart, and the ribbon for this many cells. */
const TABLE_ROWS = 8;
const RIBBON_CELLS = 6;

/** Which rows the table keeps when more instruments can be priced than it has room for: the first of these. */
const TABLE_PRIORITY: readonly InstrumentId[] = [
  "spx", "ftse", "sxxp", "nky", "us10y", "eurusd", "brent", "gold", "us2y", "eurgbp", "eurjpy", "us30y",
];

/** The same for the ribbon: one of each kind of market before a second of any. */
const RIBBON_PRIORITY: readonly InstrumentId[] = [
  "spx", "sxxp", "nky", "us10y", "eurusd", "brent", "ftse", "gold", "us2y", "eurgbp", "eurjpy", "us30y",
];

const inTableOrder = (ids: readonly InstrumentId[]) => INSTRUMENT_IDS.filter((id) => ids.includes(id));

export interface Shown {
  /** The table's rows, in table order. */
  table: InstrumentId[];
  /** The ribbon's cells, in table order: always some of the table's rows. */
  ribbon: InstrumentId[];
}

/** The instruments on the page, given which ones the connected vendors can price. */
export function shownInstruments(supported: (id: InstrumentId) => boolean): Shown {
  const table = TABLE_PRIORITY.filter(supported).slice(0, TABLE_ROWS);
  const ribbon = RIBBON_PRIORITY.filter((id) => table.includes(id)).slice(0, RIBBON_CELLS);
  return { table: inTableOrder(table), ribbon: inTableOrder(ribbon) };
}

/** The four share indices the main chart compares. */
export const INDEX_CHART_IDS: readonly InstrumentId[] = ["spx", "ftse", "sxxp", "nky"];

/** Without share indices the chart shows the Treasury yield curve's three usual points instead. */
export const YIELD_CHART_IDS: readonly InstrumentId[] = ["us2y", "us10y", "us30y"];

export function spec(id: InstrumentId): InstrumentSpec {
  const found = INSTRUMENTS.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown instrument: ${id}`);
  return found;
}
