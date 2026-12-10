import type { Direction, InstrumentSpec, Quote, QuoteView } from "./types";

/** A real minus sign, as the page's typography uses everywhere. */
const MINUS = "−";
const NO_PRICE = "—";

const formatters = new Map<number, Intl.NumberFormat>();

/** "6,842.31": British grouping, a fixed number of decimal places. */
export function formatNumber(value: number, digits: number): string {
  let formatter = formatters.get(digits);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits });
    formatters.set(digits, formatter);
  }
  return formatter.format(value);
}

/** "+28.62", "−0.03", "0.00": the sign is taken after rounding, so a move that rounds to nothing has none. */
export function formatSigned(value: number, digits: number, suffix = ""): string {
  const rounded = roundTo(value, digits);
  const sign = rounded > 0 ? "+" : rounded < 0 ? MINUS : "";
  return `${sign}${formatNumber(Math.abs(rounded), digits)}${suffix}`;
}

export function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  const rounded = Math.round((value + Number.EPSILON * Math.sign(value)) * factor) / factor;
  return rounded === 0 ? 0 : rounded;
}

export function directionOf(value: number): Direction {
  return value > 0 ? "up" : value < 0 ? "down" : "flat";
}

/** "6,842.31", "4.18%", "$68.40". */
export function formatValue(spec: InstrumentSpec, value: number): string {
  return `${spec.prefix ?? ""}${formatNumber(value, spec.digits)}${spec.suffix ?? ""}`;
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

/**
 * One instrument as the page prints it. The move is measured from the previous
 * close: in per cent for prices, in basis points for a yield (a percentage of
 * a percentage would mislead). Direction follows the figure as printed, so the
 * triangle never disagrees with the number beside it.
 */
export function quoteView(spec: InstrumentSpec, quote: Quote | undefined): QuoteView {
  const usable =
    quote !== undefined &&
    Number.isFinite(quote.last) &&
    Number.isFinite(quote.previousClose) &&
    quote.last > 0 &&
    quote.previousClose > 0;

  if (!usable) {
    return {
      id: spec.id,
      name: spec.name,
      value: NO_PRICE,
      net: "",
      change: "",
      direction: null,
      spoken: `${spec.name}, no price available`,
    };
  }

  const value = formatValue(spec, quote.last);
  const net = quote.last - quote.previousClose;

  let change: string;
  let direction: Direction;
  let amount: string;

  if (spec.kind === "yield") {
    const basisPoints = roundTo(net * 100, 0);
    direction = directionOf(basisPoints);
    const size = Math.abs(basisPoints);
    change = `${direction === "up" ? "+" : direction === "down" ? MINUS : ""}${size} bp`;
    amount = `${size} basis ${plural(size, "point", "points")}`;
  } else {
    const percent = roundTo((net / quote.previousClose) * 100, 2);
    direction = directionOf(percent);
    change = formatSigned(percent, 2, "%");
    amount = `${formatNumber(Math.abs(percent), 2)} per cent`;
  }

  return {
    id: spec.id,
    name: spec.name,
    value,
    net: formatSigned(net, spec.digits),
    change,
    direction,
    spoken: `${spec.name}, ${value}, ${direction === "flat" ? "unchanged" : `${direction} ${amount}`}`,
  };
}

const LONDON = "Europe/London";

const clock = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: LONDON,
  timeZoneName: "short",
});

const day = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: LONDON });
const isoDay = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: LONDON });

/**
 * "16:32 GMT" for a time on the same London day as `now`; "21:00 GMT, Fri 4 Dec"
 * for an earlier one, so a weekend's page does not read as today's prices.
 */
export function formatAsOf(time: number, now: number): string {
  const parts = clock.formatToParts(time);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  const stamp = `${part("hour")}:${part("minute")} ${part("timeZoneName")}`.trim();
  return isoDay.format(time) === isoDay.format(now) ? stamp : `${stamp}, ${day.format(time).replace(",", "")}`;
}

/** Today's date in London, YYYY-MM-DD. */
export function londonDate(now: number): string {
  return isoDay.format(now);
}
