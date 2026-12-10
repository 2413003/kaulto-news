import { formatAsOf, formatDay, formatNumber, formatValue, londonDate, quoteView, roundTo } from "./format";
import { INDEX_CHART_IDS, YIELD_CHART_IDS, spec } from "./instruments";
import type { Shown } from "./instruments";
import { sourcesOf } from "./load";
import type {
  ChartView,
  DailyClose,
  InstrumentId,
  InstrumentKind,
  InstrumentSpec,
  MarketDataProvider,
  MarketsHistoryView,
  MarketsStatus,
  MarketsView,
  ProviderSource,
  Quote,
  QuoteView,
} from "./types";

const KIND_NAMES: Record<InstrumentKind, string> = {
  index: "share indices",
  yield: "bond yields",
  fx: "currencies",
  commodity: "commodities",
};

const sentence = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;

function list(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

const unique = <T,>(items: readonly T[]): T[] => [...new Set(items)];

/**
 * How late the prices run, said once and plainly: "Prices delayed at least 15
 * minutes." when everything shares one delay, otherwise one sentence per delay
 * naming what it covers. Real-time prices need no sentence.
 */
export function delayNote(priced: readonly { kind: InstrumentKind; delay: string | null }[]): string {
  const kinds = new Set(priced.map((item) => item.kind));
  const groups = new Map<string, Set<InstrumentKind>>();
  for (const { kind, delay } of priced) {
    if (!delay) continue;
    groups.set(delay, (groups.get(delay) ?? new Set()).add(kind));
  }
  if (groups.size === 0) return "";
  if (groups.size === 1) {
    const [[delay, covered]] = [...groups];
    if (covered.size === kinds.size) return sentence(`prices ${delay}`);
  }
  return [...groups]
    .map(([delay, covered]) => sentence(`${list([...covered].map((kind) => KIND_NAMES[kind]))} ${delay}`))
    .join(" ");
}

interface MarketsViewInput {
  status: MarketsStatus;
  /** The instruments on the page: those the connected vendors can price. */
  shown: Shown;
  quotes: readonly Quote[];
  /** Which vendor priced each quote. */
  priced: ReadonlyMap<InstrumentId, MarketDataProvider>;
  /** The name each row prints where a vendor's instrument needs saying ("Brent spot"). */
  names?: Partial<Record<InstrumentId, string>>;
  /** Quotes kept from an earlier round because their vendor did not answer this time. */
  held?: ReadonlySet<InstrumentId>;
  fetchedAt: number;
  refreshSeconds: number;
}

const QUIET_NOTES: Record<Exclude<MarketsStatus, "live">, string> = {
  sample: "Sample data, not real prices.",
  unavailable: "Market data is unavailable at the moment.",
  off: "Market data is not connected yet.",
};

/** A page with no vendor asks now and then whether one has been connected; one that only has daily figures need not ask every minute. */
const OFF_REFRESH_SECONDS = 300;
const DAILY_REFRESH_SECONDS = 900;
/** A held price this much older than the newest is named in the note. */
const HELD_GAP_MS = 15 * 60 * 1000;

interface Row {
  item: InstrumentSpec;
  view: QuoteView;
  quote: Quote;
  provider: MarketDataProvider | undefined;
}

/** "Share indices" when the rows are every priced row of their kinds; otherwise, or for one row alone, their names. */
function subject(group: readonly Row[], all: readonly Row[]): string {
  if (group.length === 1) return group[0].view.name;
  const kinds = unique(group.map((row) => row.item.kind));
  const whole = kinds.every((kind) => all.filter((row) => row.item.kind === kind).every((row) => group.includes(row)));
  return whole ? list(kinds.map((kind) => KIND_NAMES[kind])) : list(group.map((row) => row.view.name));
}

function groupBy<T>(items: readonly T[], key: (item: T) => string): T[][] {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return [...groups.values()];
}

/**
 * How fresh the figures are, each said as what it is. Prices struck during the
 * day share one "as of", the newest; anything from an earlier day is named with
 * its own time, so a weekend's page never passes Friday's close off as now. A
 * figure published once a day says what it is and which day it is for.
 */
function liveNote(rows: readonly Row[], held: ReadonlySet<InstrumentId>, fetchedAt: number): { note: string; pricedAt: number } {
  const parts: string[] = [];
  const timed = rows.filter((row) => row.quote.time !== undefined);
  const dated = rows.filter((row) => row.quote.day !== undefined);
  // A vendor's clock may run a little ahead of this server's: never print a time that has not come yet.
  const timeOf = (row: Row) => Math.min(row.quote.time!, fetchedAt);
  let pricedAt = 0;

  if (timed.length > 0) {
    const newest = Math.max(...timed.map(timeOf));
    pricedAt = newest;
    parts.push(`As of ${formatAsOf(newest)}.`);

    const someFresh = timed.some((row) => !held.has(row.item.id));
    const behind = timed.filter(
      (row) =>
        londonDate(timeOf(row)) < londonDate(newest) ||
        (someFresh && held.has(row.item.id) && newest - timeOf(row) > HELD_GAP_MS),
    );
    for (const group of groupBy(behind, (row) => londonDate(timeOf(row)))) {
      parts.push(sentence(`${subject(group, rows)} as of ${formatAsOf(Math.max(...group.map(timeOf)))}`));
    }
  }

  const what = (row: Row) => row.provider?.daily?.[row.item.kind] ?? "daily figures";
  for (const group of groupBy(dated, (row) => `${what(row)}|${row.quote.day}`)) {
    parts.push(sentence(`${subject(group, rows)}: ${what(group[0])} for ${formatDay(group[0].quote.day!)}`));
    pricedAt = Math.max(pricedAt, Date.parse(`${group[0].quote.day}T00:00:00Z`));
  }

  const delay = delayNote(timed.map((row) => ({ kind: row.item.kind, delay: row.provider?.delay[row.item.kind] ?? null })));
  if (delay) parts.push(delay);
  parts.push(...unique(rows.flatMap((row) => row.provider?.caveat ?? [])));

  return { note: parts.join(" "), pricedAt };
}

/** The ribbon and the table, worded. An instrument without a usable quote prints as a dash. */
export function buildMarketsView(input: MarketsViewInput): MarketsView {
  const byId = new Map(input.quotes.map((quote) => [quote.id, quote]));
  const showsFigures = input.status === "live" || input.status === "sample";

  const cells = input.shown.table.map((id) => {
    const item = spec(id);
    const quote = showsFigures ? byId.get(id) : undefined;
    const view = quoteView(item, quote, input.priced.get(id)?.names?.[id] ?? input.names?.[id]);
    return { item, view, quote, provider: input.priced.get(id) };
  });
  const rows = cells.filter((cell): cell is Row => cell.quote !== undefined && cell.view.direction !== null);

  let status = input.status;
  if (showsFigures && rows.length === 0) status = "unavailable";

  let note = status === "live" ? "" : QUIET_NOTES[status];
  let pricedAt = 0;
  let refreshSeconds = 0;
  if (status === "live") {
    ({ note, pricedAt } = liveNote(rows, input.held ?? new Set(), input.fetchedAt));
    const onlyDaily = rows.every((row) => row.quote.day !== undefined);
    refreshSeconds = onlyDaily ? Math.max(input.refreshSeconds, DAILY_REFRESH_SECONDS) : input.refreshSeconds;
  } else if (status === "unavailable") {
    // A provider that did not answer is asked again.
    refreshSeconds = input.refreshSeconds;
  } else if (status === "off") {
    refreshSeconds = OFF_REFRESH_SECONDS;
  }

  const credit = (ids: readonly InstrumentId[]): ProviderSource[] =>
    status === "live" ? sourcesOf(rows.filter((row) => ids.includes(row.item.id)).flatMap((row) => row.provider ?? [])) : [];

  return {
    status,
    quotes: status === "off" ? [] : cells.map((cell) => cell.view),
    ribbon: status === "off" ? [] : [...input.shown.ribbon],
    note,
    sources: credit(input.shown.table),
    ribbonSources: credit(input.shown.ribbon),
    fetchedAt: input.fetchedAt,
    pricedAt,
    refreshSeconds,
  };
}

/** Two names along the axis need at least this share of its width between them, or they collide. */
const MIN_TICK_SHARE = 0.06;
/** A line whose last close is this many sessions behind the others has stopped: it is left out, not drawn flat. */
const MAX_SESSIONS_BEHIND = 5;
/** Fewer sessions than this is not yet a chart. */
const MIN_SESSIONS = 15;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-03-12" -> "12 Mar". Read straight from the string: a market's calendar day has no time zone to convert. */
function dayLabel(date: string): string {
  return `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;
}

const monthOf = (date: string) => date.slice(0, 7);

export type ChartPeriod =
  /** From the last close of the year before `year`. */
  | { kind: "year"; year: number }
  /** From `from` (YYYY-MM-DD), a year before today. */
  | { kind: "trailing"; from: string };

/**
 * The period the chart covers. A year-to-date chart has almost nothing to draw
 * in January and February, so until March it shows the past twelve months.
 */
export function chartPeriod(today: string): ChartPeriod {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  if (month >= 3) return { kind: "year", year };
  // A year before 29 February is the 28th: the year before has no 29th.
  const monthDay = today.slice(4) === "-02-29" ? "-02-28" : today.slice(4);
  return { kind: "trailing", from: `${year - 1}${monthDay}` };
}

const periodStart = (period: ChartPeriod) => (period.kind === "year" ? `${period.year}-01-01` : period.from);

/**
 * The first day to ask a provider for: a fortnight or so before the period, so
 * every line has a close from before it to be measured from, holidays or not.
 */
export function chartHistoryStart(period: ChartPeriod): string {
  if (period.kind === "year") return `${period.year - 1}-12-15`;
  return new Date(Date.parse(`${period.from}T00:00:00Z`) - 16 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

interface HistoryInput {
  histories: Partial<Record<InstrumentId, readonly DailyClose[]>>;
  /** Which vendor supplied each instrument's closes: the chart credits those it draws from, and no others. */
  suppliers: ReadonlyMap<InstrumentId, MarketDataProvider>;
  period: ChartPeriod;
  /** The table's rows: each gets a sparkline where there are closes for it. */
  shown: readonly InstrumentId[];
  /** Made-up figures: said on the chart itself. */
  sample?: boolean;
  /** For the server log: what was left out, and why. */
  report?: (message: string) => void;
}

function clean(history: readonly DailyClose[] | undefined): DailyClose[] {
  return (history ?? [])
    .filter((point) => /^\d{4}-\d{2}-\d{2}$/.test(point.date) && Number.isFinite(point.close) && point.close > 0)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

interface Line {
  id: InstrumentId;
  name: string;
  /** The last close before the period: what the line is measured from. */
  base: DailyClose;
  inside: Map<string, number>;
  last: string;
}

/**
 * The lines there is enough to draw. Each needs a close from before the period
 * (or it would be measured from a different day than the others) and must run
 * to within a few sessions of the latest day anyone has: markets keep different
 * holidays, but a line that simply stopped weeks ago would be drawn flat to
 * today as though nothing had happened since.
 */
function linesFor(ids: readonly InstrumentId[], input: HistoryInput): Line[] {
  const start = periodStart(input.period);
  const lines = ids.flatMap((id): Line[] => {
    const history = clean(input.histories[id]);
    const before = history.filter((point) => point.date < start);
    const inside = history.filter((point) => point.date >= start);
    if (history.length === 0) return [];
    if (before.length === 0 || inside.length < 2) {
      input.report?.(`chart: ${id} left out: no close from before the period, or too few in it`);
      return [];
    }
    return [
      {
        id,
        name: spec(id).name,
        base: before[before.length - 1],
        inside: new Map(inside.map((point) => [point.date, point.close])),
        last: inside[inside.length - 1].date,
      },
    ];
  });

  const dates = unique(lines.flatMap((line) => [...line.inside.keys()])).sort();
  return lines.filter((line) => {
    const behind = dates.length - 1 - dates.indexOf(line.last);
    if (behind > MAX_SESSIONS_BEHIND) input.report?.(`chart: ${line.id} left out: its last close is ${line.last}, ${behind} sessions behind`);
    return behind <= MAX_SESSIONS_BEHIND;
  });
}

/**
 * The days along the axis and everything worked out from them. Markets keep
 * different holidays, so the days are pooled and a closed market carries its
 * last close forward. The first point is the base: the last close before the
 * period, labelled with its year.
 */
function frame(lines: readonly Line[], period: ChartPeriod, value: (line: Line, close: number) => number) {
  const dates = unique(lines.flatMap((line) => [...line.inside.keys()])).sort();
  const baseDate = lines.map((line) => line.base.date).sort()[lines.length - 1];
  const points = [baseDate, ...dates];
  const lastIndex = points.length - 1;

  const series = lines.map((line) => {
    let last = line.base.close;
    return {
      name: line.name,
      values: points.map((date) => {
        last = line.inside.get(date) ?? last;
        return value(line, last);
      }),
    };
  });

  const monthStarts: ChartView["ticks"] = [];
  points.forEach((date, index) => {
    if (index === 0) return;
    if (index === 1 || monthOf(date) !== monthOf(points[index - 1])) {
      monthStarts.push({ label: MONTHS[Number(date.slice(5, 7)) - 1], at: index });
    }
  });
  // A month with only a few sessions at the start of the period has no room for its name.
  const ticks = monthStarts.filter((tick, index) => {
    const next = monthStarts[index + 1];
    return !next || (next.at - tick.at) / lastIndex >= MIN_TICK_SHARE;
  });

  // A year-to-date chart is all one year, bar its base close in the last days of the year before;
  // twelve trailing months span two. Wherever the year could be mistaken, the date says which.
  const labels = points.map((date, index) =>
    period.kind === "year" && index > 0 ? dayLabel(date) : `${dayLabel(date)} ${date.slice(0, 4)}`,
  );

  // One row for the last session of each month; the final row is the latest close.
  const table: ChartView["table"] = [];
  points.forEach((date, index) => {
    if (index === 0) return;
    if (index !== lastIndex && monthOf(date) === monthOf(points[index + 1])) return;
    table.push({ label: labels[index], values: series.map((line) => line.values[index]) });
  });

  return { dates, points, series, ticks, labels, table, end: dayLabel(points[lastIndex]) };
}

function creditFor(lines: readonly Line[], input: HistoryInput): string {
  const sources = sourcesOf(lines.flatMap((line) => input.suppliers.get(line.id) ?? []));
  if (sources.length === 0) return "";
  return ` ${sources.length > 1 ? "Sources" : "Source"}: ${list(sources.map((source) => source.label))}.`;
}

const SAMPLE_NOTE = "Sample data, not real prices.";

/**
 * The year so far for the share indices, each rebased to 100 at its last close
 * before the period so four very different numbers can share one scale. Needs
 * at least two indices with a few weeks of closes.
 */
function buildIndexChart(input: HistoryInput): ChartView | null {
  const { period } = input;
  const lines = linesFor(INDEX_CHART_IDS, input);
  if (lines.length < 2) return null;

  const { dates, points, series, ticks, labels, table, end } = frame(lines, period, (line, close) =>
    roundTo((close / line.base.close) * 100, 2),
  );
  if (dates.length < MIN_SESSIONS) return null;

  const ranked = series
    .map((line) => ({ name: line.name, change: roundTo(line.values[line.values.length - 1] - 100, 1) }))
    .sort((a, b) => b.change - a.change);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const span = period.kind === "year" ? "this year" : "over the past year";
  const size = (change: number) => `${formatNumber(Math.abs(change), 1)}%`;
  const moved = (change: number) => (change > 0 ? `up ${size(change)}` : change < 0 ? `down ${size(change)}` : "unchanged");
  // "Leads" and "furthest" are claims about all four: with one missing they are not ours to make.
  const all = lines.length === INDEX_CHART_IDS.length;

  let headline: string;
  let highlight = best.name;
  if (all && worst.change >= 0) {
    headline = `${best.name} leads the big share indices ${span}, up ${size(best.change)}`;
  } else if (all && best.change <= 0) {
    headline = `${worst.name} has fallen furthest among the big share indices ${span}, down ${size(worst.change)}`;
    highlight = worst.name;
  } else {
    headline = `${best.name} is ${moved(best.change)} ${span}; ${worst.name} is ${moved(worst.change)}`;
  }

  const baseText =
    period.kind === "year" ? `at the end of ${period.year - 1}` : `on ${dayLabel(points[0])} ${points[0].slice(0, 4)}`;
  const title = period.kind === "year" ? "Share indices, year to date" : "Share indices, past 12 months";

  if (input.sample) {
    return {
      title: `${title}: sample data`,
      headline: "A sample chart: these index levels are made up",
      note: `${SAMPLE_NOTE} Rebased to 100 ${baseText}.`,
      digits: 1,
      suffix: "",
      labels,
      series,
      ticks,
      highlight,
      table,
    };
  }

  return {
    title,
    headline,
    note: `Daily closes to ${end}, in local currency, rebased to 100 ${baseText}.${creditFor(lines, input)}`,
    digits: 1,
    suffix: "",
    labels,
    series,
    ticks,
    highlight,
    table,
  };
}

/**
 * Without share indices to compare, the chart is the Treasury yield curve's
 * usual points over the same period, in per cent: nothing rebased, since they
 * already share a unit.
 */
function buildYieldChart(input: HistoryInput): ChartView | null {
  const { period } = input;
  const lines = linesFor(YIELD_CHART_IDS, input);
  if (lines.length === 0) return null;

  const { dates, series, ticks, labels, table, end } = frame(lines, period, (_, close) => roundTo(close, 2));
  if (dates.length < MIN_SESSIONS) return null;

  const lead = lines.find((line) => line.id === "us10y") ?? lines[0];
  const values = series[lines.indexOf(lead)].values;
  const latest = values[values.length - 1];
  const change = roundTo(latest - values[0], 2);
  const level = formatValue(spec(lead.id), latest);
  const points = `${formatNumber(Math.abs(change), 2)} percentage ${Math.abs(change) === 1 ? "point" : "points"}`;
  const year = period.kind === "year";

  let headline: string;
  if (change > 0) headline = `The ${lead.name} Treasury yield has risen ${points} ${year ? "this year" : "over the past year"}, to ${level}`;
  else if (change < 0) headline = `The ${lead.name} Treasury yield has fallen ${points} ${year ? "this year" : "over the past year"}, to ${level}`;
  else headline = `The ${lead.name} Treasury yield is where it ${year ? "began the year" : "was a year ago"}, at ${level}`;

  const title = year ? "US Treasury yields, year to date" : "US Treasury yields, past 12 months";
  const what = unique(lines.map((line) => input.suppliers.get(line.id)?.daily?.yield ?? "daily yields"));

  return {
    title: input.sample ? `${title}: sample data` : title,
    headline: input.sample ? "A sample chart: these yields are made up" : headline,
    note: input.sample ? SAMPLE_NOTE : `${sentence(`${list(what)} to ${end}, in per cent`)}${creditFor(lines, input)}`,
    digits: 2,
    suffix: "%",
    labels,
    series,
    ticks,
    highlight: lead.name,
    table,
  };
}

/** The share indices where there are any to compare; otherwise Treasury yields; otherwise nothing. */
export function buildChart(input: HistoryInput): ChartView | null {
  return buildIndexChart(input) ?? buildYieldChart(input);
}

/** About a month of sessions. */
export const TREND_SESSIONS = 22;

/** The sparklines and the chart, from each instrument's daily closes. */
export function buildHistoryView(input: HistoryInput): MarketsHistoryView {
  const trends: MarketsHistoryView["trends"] = {};
  for (const id of input.shown) {
    const closes = clean(input.histories[id]).slice(-TREND_SESSIONS).map((point) => point.close);
    if (closes.length >= 5) trends[id] = closes;
  }
  return { trends, chart: buildChart(input) };
}
