import { CHART_IDS, INSTRUMENTS, spec } from "./instruments";
import { formatAsOf, formatNumber, quoteView, roundTo } from "./format";
import type {
  ChartView,
  DailyClose,
  InstrumentId,
  InstrumentKind,
  MarketsHistoryView,
  MarketsStatus,
  MarketsView,
  ProviderSource,
  Quote,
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
  quotes: readonly Quote[];
  /** How late each instrument's price runs, as printed ("delayed at least 15 minutes"); null or absent for real time. */
  delays: Partial<Record<InstrumentId, string | null>>;
  sources: readonly ProviderSource[];
  fetchedAt: number;
  refreshSeconds: number;
}

const QUIET_NOTES: Record<Exclude<MarketsStatus, "live">, string> = {
  sample: "Sample data, not real prices.",
  unavailable: "Market data is unavailable at the moment.",
  off: "Market data is not connected yet.",
};

/** The ribbon and the table, worded. Instruments without a usable quote print as a dash. */
export function buildMarketsView(input: MarketsViewInput): MarketsView {
  const byId = new Map(input.quotes.map((quote) => [quote.id, quote]));
  const showsFigures = input.status === "live" || input.status === "sample";
  // Without a provider the page prints dashes, never figures.
  const quotes = INSTRUMENTS.map((item) => quoteView(item, showsFigures ? byId.get(item.id) : undefined));
  const priced = INSTRUMENTS.filter((_, index) => quotes[index].direction !== null);

  let status = input.status;
  if (showsFigures && priced.length === 0) status = "unavailable";

  let note: string;
  if (status === "live") {
    const latest = Math.max(...priced.map((item) => byId.get(item.id)!.time));
    const delay = delayNote(priced.map((item) => ({ kind: item.kind, delay: input.delays[item.id] ?? null })));
    note = `As of ${formatAsOf(latest, input.fetchedAt)}.${delay ? ` ${delay}` : ""}`;
  } else {
    note = QUIET_NOTES[status];
  }

  return {
    status,
    quotes,
    note,
    sources: status === "live" ? [...input.sources] : [],
    fetchedAt: input.fetchedAt,
    // A provider that did not answer is asked again; sample figures and an unconnected page never change.
    refreshSeconds: status === "live" || status === "unavailable" ? input.refreshSeconds : 0,
  };
}

/** Fewer sessions than this between two month names and they would collide on the axis. */
const MIN_TICK_SESSIONS = 8;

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

/** The first day to ask a provider for, with room before it for the base close. */
export function chartHistoryStart(period: ChartPeriod): string {
  return period.kind === "year" ? `${period.year - 1}-12-15` : period.from;
}

interface ChartInput {
  histories: Partial<Record<InstrumentId, readonly DailyClose[]>>;
  period: ChartPeriod;
  sources: readonly ProviderSource[];
}

function clean(history: readonly DailyClose[] | undefined): DailyClose[] {
  return (history ?? [])
    .filter((point) => /^\d{4}-\d{2}-\d{2}$/.test(point.date) && Number.isFinite(point.close) && point.close > 0)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/**
 * The year so far for the share indices, each rebased to 100 at its starting
 * close so four very different numbers can share one scale. Markets keep
 * different holidays, so the days are pooled and a closed market carries its
 * last close forward. Needs at least two indices with a few weeks of closes.
 */
export function buildChart({ histories, period, sources }: ChartInput): ChartView | null {
  const start = period.kind === "year" ? `${period.year}-01-01` : period.from;

  const lines = CHART_IDS.flatMap((id) => {
    const history = clean(histories[id]);
    const before = history.filter((point) => point.date < start);
    const inside = history.filter((point) => point.date >= start);
    // The base is the last close before the period where there is one, else the first close inside it.
    const base = before.length > 0 ? before[before.length - 1] : inside[0];
    if (!base || inside.length < 2) return [];
    return [{ id, name: spec(id).name, base, inside: new Map(inside.map((point) => [point.date, point.close])) }];
  });
  if (lines.length < 2) return null;

  const dates = [...new Set(lines.flatMap((line) => [...line.inside.keys()]))].sort();
  if (dates.length < 15) return null;

  const baseDate = lines.map((line) => line.base.date).sort()[lines.length - 1];
  const startsBefore = baseDate < dates[0];
  const points = startsBefore ? [baseDate, ...dates] : dates;

  const series = lines.map((line) => {
    let last = line.base.close;
    const values = points.map((date) => {
      last = line.inside.get(date) ?? last;
      return roundTo((last / line.base.close) * 100, 2);
    });
    return { name: line.name, values };
  });

  const monthStarts: ChartView["ticks"] = [];
  points.forEach((date, index) => {
    if (startsBefore && index === 0) return;
    if (index === (startsBefore ? 1 : 0) || monthOf(date) !== monthOf(points[index - 1])) {
      monthStarts.push({ label: MONTHS[Number(date.slice(5, 7)) - 1], at: index });
    }
  });
  // A month with only a few sessions at the start of the period has no room for its name.
  const ticks = monthStarts.filter((tick, index) => {
    const next = monthStarts[index + 1];
    return !next || next.at - tick.at >= MIN_TICK_SESSIONS;
  });

  // A year-to-date chart is all one year, bar its base close in the last days of the year before;
  // twelve trailing months span two. Wherever the year could be mistaken, the date says which.
  const labels = points.map((date, index) =>
    period.kind === "year" && !(startsBefore && index === 0) ? dayLabel(date) : `${dayLabel(date)} ${date.slice(0, 4)}`,
  );

  // One row for the last session of each month; the final row is the latest close.
  const table: ChartView["table"] = [];
  points.forEach((date, index) => {
    const isLast = index === points.length - 1;
    if (!isLast && monthOf(date) === monthOf(points[index + 1])) return;
    if (startsBefore && index === 0) return;
    table.push({ label: labels[index], values: series.map((line) => line.values[index]) });
  });

  const ranked = series
    .map((line) => ({ name: line.name, change: roundTo(line.values[line.values.length - 1] - 100, 1) }))
    .sort((a, b) => b.change - a.change);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const span = period.kind === "year" ? "this year" : "over the past year";
  const size = (change: number) => `${formatNumber(Math.abs(change), 1)}%`;

  let headline: string;
  let highlight = best.name;
  if (worst.change >= 0) {
    headline = `${best.name} leads the big share indices ${span}, up ${size(best.change)}`;
  } else if (best.change <= 0) {
    headline = `${worst.name} has fallen furthest among the big share indices ${span}, down ${size(worst.change)}`;
    highlight = worst.name;
  } else {
    headline = `${best.name} is up ${size(best.change)} ${span}; ${worst.name} is down ${size(worst.change)}`;
  }

  const credit = sources.length > 0 ? ` ${sources.length > 1 ? "Sources" : "Source"}: ${list(sources.map((source) => source.label))}.` : "";
  const baseText =
    period.kind === "year" ? `at the end of ${period.year - 1}` : `on ${dayLabel(points[0])} ${points[0].slice(0, 4)}`;

  return {
    title: period.kind === "year" ? "Share indices, year to date" : "Share indices, past 12 months",
    headline,
    note: `Daily closes in local currency, rebased to 100 ${baseText}.${credit}`,
    labels,
    series,
    ticks,
    highlight,
    table,
  };
}

/** About a month of sessions. */
export const TREND_SESSIONS = 22;

/** The sparklines and the chart, from each instrument's daily closes. */
export function buildHistoryView(input: ChartInput): MarketsHistoryView {
  const trends: MarketsHistoryView["trends"] = {};
  for (const item of INSTRUMENTS) {
    const closes = clean(input.histories[item.id]).slice(-TREND_SESSIONS).map((point) => point.close);
    if (closes.length >= 5) trends[item.id] = closes;
  }
  return { trends, chart: buildChart(input) };
}
