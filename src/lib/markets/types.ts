/**
 * Market data, in three layers:
 *
 *   provider  ->  Quote, DailyClose      numbers, as a data vendor returns them
 *   view      ->  MarketsView, ChartView what the page prints, already worded
 *   page      ->  components that print a view and nothing else
 *
 * Everything the reader sees is formatted once, on the server, and travels as
 * text. The browser never formats a number or a time, so the server's page and
 * a later refresh can never disagree about how a figure is written.
 */

export type InstrumentId = "spx" | "ftse" | "sxxp" | "nky" | "us10y" | "eurusd" | "brent" | "gold";

export type InstrumentKind = "index" | "yield" | "fx" | "commodity";

export interface InstrumentSpec {
  id: InstrumentId;
  /** As printed: "S&P 500". */
  name: string;
  kind: InstrumentKind;
  /** Decimal places printed for the value and its move. */
  digits: number;
  /** Printed before the value ("$") or after it ("%"). */
  prefix?: string;
  suffix?: string;
  /**
   * The widest range a real price could fall in. A vendor's figure outside it
   * is some other instrument, or a different unit, under this one's symbol:
   * it is dropped, not printed.
   */
  plausible: readonly [min: number, max: number];
}

/** One instrument's latest price, as a provider reports it. */
export interface Quote {
  id: InstrumentId;
  last: number;
  /** The previous session's close: the day's move is measured from it. */
  previousClose: number;
  /** When the price was struck, in milliseconds since the epoch. */
  time: number;
}

/** One session's close. `date` is the market's own calendar day, YYYY-MM-DD. */
export interface DailyClose {
  date: string;
  close: number;
}

export interface ProviderSource {
  /** The vendor's name as it should be credited: "Twelve Data". */
  label: string;
  /** Where the credit links, if the vendor asks for a link. */
  href?: string;
}

/**
 * A market-data vendor. Adapters translate one vendor's API into these two
 * calls; nothing else in the app knows which vendor is behind them.
 * Both calls throw on failure; the caller decides what the reader sees.
 */
export interface MarketDataProvider {
  /** The name used in MARKET_DATA_PROVIDERS. */
  key: string;
  source: ProviderSource;
  /** How far behind the market the vendor's prices run, as it should be printed; null for real time. */
  delay: Partial<Record<InstrumentKind, string>>;
  /** The instruments this vendor can price. */
  supports(id: InstrumentId): boolean;
  quotes(ids: readonly InstrumentId[], signal: AbortSignal): Promise<Quote[]>;
  /** Daily closes from `from` (YYYY-MM-DD) to the latest session, oldest first. */
  history(id: InstrumentId, from: string, signal: AbortSignal): Promise<DailyClose[]>;
}

export type Direction = "up" | "down" | "flat";

/** One instrument, as printed. Empty strings and a null direction mean there is no price to show. */
export interface QuoteView {
  id: InstrumentId;
  name: string;
  /** "6,842.31", "4.18%", "$68.40"; an em dash when there is no price. */
  value: string;
  /** The day's move in the instrument's own units: "+28.62"; for a yield, percentage points. */
  net: string;
  /** The move as the market quotes it: "+0.42%"; "−3 bp" for a yield. */
  change: string;
  direction: Direction | null;
  /** The whole cell as a sentence for a screen reader: "S&P 500, 6,842.31, up 0.42 per cent". */
  spoken: string;
}

/**
 * live:        real prices from a provider.
 * sample:      made-up figures, asked for by name (MARKET_DATA_PROVIDERS=sample) and labelled as such.
 * unavailable: a provider is set up but did not answer; no figures are shown.
 * off:         no provider is set up; no figures are shown.
 */
export type MarketsStatus = "live" | "sample" | "unavailable" | "off";

/** The ribbon and the table, as printed. This is also the body of /api/markets. */
export interface MarketsView {
  status: MarketsStatus;
  /** Every instrument, in table order. */
  quotes: QuoteView[];
  /** The line under the table: "As of 16:32 GMT. Share indices delayed at least 15 minutes." */
  note: string;
  /** Vendors to credit beside the note. */
  sources: ProviderSource[];
  /** When the server last asked the providers, in milliseconds since the epoch. */
  fetchedAt: number;
  /** How often the browser should ask for a newer view; 0 means never. */
  refreshSeconds: number;
}

export interface ChartSeriesView {
  name: string;
  /** One value per point, rebased so the starting close is 100. */
  values: number[];
}

/** The chart of the year so far, as printed. */
export interface ChartView {
  /** What the chart shows; its accessible name. */
  title: string;
  /** The one thing the figures say, worked out from them. */
  headline: string;
  note: string;
  /** One label per trading day, oldest first: "2 Jan". */
  labels: string[];
  series: ChartSeriesView[];
  /** Month names along the axis, each at the index of the month's first point. */
  ticks: { label: string; at: number }[];
  /** The series drawn in the accent colour. */
  highlight: string;
  /** A short table of the same data: one row for the last session of each month, then the latest close. */
  table: { label: string; values: number[] }[];
}

/** The slower-moving half of the page: sparklines and the chart. */
export interface MarketsHistoryView {
  /** The last month of daily closes for each instrument, oldest first; absent where there is none. */
  trends: Partial<Record<InstrumentId, number[]>>;
  chart: ChartView | null;
}
