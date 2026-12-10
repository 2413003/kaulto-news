/**
 * Small, dependency-free helpers for server-rendered SVG charts.
 * Everything here is pure, so charts render to static markup with no client JS.
 */

export type Point = readonly [x: number, y: number];

const round = (n: number) => Math.round(n * 10) / 10;

/** Map a series onto a box of `width` x `height`, leaving `pad` px above and below. */
export function seriesToPoints(
  values: readonly number[],
  width: number,
  height: number,
  pad = 2,
  domain?: readonly [min: number, max: number],
): Point[] {
  if (values.length === 0) return [];
  const min = domain ? domain[0] : Math.min(...values);
  const max = domain ? domain[1] : Math.max(...values);
  const span = max - min || 1;
  const stepX = values.length > 1 ? width / (values.length - 1) : 0;
  return values.map((v, i) => [
    round(i * stepX),
    round(pad + (1 - (v - min) / span) * (height - pad * 2)),
  ]);
}

/** Straight-segment path through the points (no smoothing: it would invent data). */
export function linePath(points: readonly Point[]): string {
  return points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ");
}

/** Round axis ticks that cover [min, max] in about `target` steps. */
export function niceTicks(min: number, max: number, target = 4): number[] {
  const span = max - min || 1;
  const rough = span / target;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const residual = rough / magnitude;
  const step = (residual >= 5 ? 10 : residual >= 2 ? 5 : residual >= 1 ? 2 : 1) * magnitude;
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= end + step / 2; v += step) ticks.push(Number(v.toFixed(10)));
  return ticks;
}

/**
 * One number as a chart prints it everywhere (end labels, read-out, table,
 * spoken summary): a fixed count of decimals, a true minus sign, then the unit.
 */
export function formatValue(value: number, digits = 1, suffix = ""): string {
  const text = value.toFixed(digits);
  // "-0.0" is not a value anyone should read.
  const signed = Number(text) === 0 ? (0).toFixed(digits) : text.replace(/^-/, "−");
  return `${signed}${suffix}`;
}

/** Axis tick labels with the same number of decimals, so 4 sits as 4.0 between 3.5 and 4.5. */
export function tickLabels(ticks: readonly number[]): string[] {
  const decimals = Math.max(0, ...ticks.map((t) => (String(t).split(".")[1] ?? "").length));
  return ticks.map((t) => formatValue(t, Math.min(decimals, 4)));
}

/**
 * Push label positions apart so neighbours keep at least `gap` between them,
 * staying inside [min, max]. Input order is preserved in the result.
 */
export function spreadLabels(
  positions: readonly number[],
  gap: number,
  min: number,
  max: number,
): number[] {
  const order = positions.map((p, i) => ({ p, i })).sort((a, b) => a.p - b.p);
  for (let k = 1; k < order.length; k++) {
    if (order[k].p - order[k - 1].p < gap) order[k].p = order[k - 1].p + gap;
  }
  const overflow = order.length ? order[order.length - 1].p - max : 0;
  if (overflow > 0) {
    order[order.length - 1].p = max;
    for (let k = order.length - 2; k >= 0; k--) {
      if (order[k + 1].p - order[k].p < gap) order[k].p = order[k + 1].p - gap;
    }
  }
  const result = new Array<number>(positions.length);
  for (const { p, i } of order) result[i] = Math.max(min, p);
  return result;
}
