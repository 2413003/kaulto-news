import { useId } from "react";
import { formatValue, linePath, niceTicks, seriesToPoints, spreadLabels, tickLabels } from "@/lib/charts";
import { ChartHover } from "./ChartHover";
import styles from "./LineChart.module.css";

export interface ChartSeries {
  name: string;
  /** One value per point, oldest first. */
  values: readonly number[];
}

interface LineChartProps {
  /** What the chart shows (not the conclusion): used as the accessible name. */
  title: string;
  /** Unit, base and source, printed under the chart. */
  note: string;
  /** One label per point, as the read-out prints it: "12 Mar". */
  labels: readonly string[];
  series: readonly ChartSeries[];
  /** The names along the axis, each at the index of the point it marks. */
  ticks: readonly { label: string; at: number }[];
  /** The one series drawn in the accent colour; the rest recede to grey. */
  highlight: string;
  /** The table view: a few rows of the same data. */
  table: readonly { label: string; values: readonly number[] }[];
  /** Decimals for every printed value: 1 for an index level, 2 for a yield. */
  digits?: number;
  /** Unit after every printed value, such as "%". The axis states its unit in the note. */
  suffix?: string;
  className?: string;
}

const VIEW_W = 1000;
const VIEW_H = 1000;

/**
 * A fluid line chart. Lines are an SVG stretched to the plot box (strokes do not
 * scale); every label is HTML positioned by percentage, so type stays the same size
 * at any width instead of shrinking with the drawing.
 */
export function LineChart({
  title,
  note,
  labels,
  series,
  ticks: xTicks,
  highlight,
  table,
  digits = 1,
  suffix = "",
  className,
}: LineChartProps) {
  const titleId = useId();
  const format = (v: number) => formatValue(v, digits, suffix);
  const all = series.flatMap((s) => s.values);
  const ticks = niceTicks(Math.min(...all), Math.max(...all), 4);
  const tickText = tickLabels(ticks);
  const domain = [ticks[0], ticks[ticks.length - 1]] as const;
  const lastIndex = Math.max(1, labels.length - 1);
  const toPct = (v: number) => (1 - (v - domain[0]) / (domain[1] - domain[0])) * 100;

  // Direct labels at the line ends, nudged apart so they never collide.
  const endValues = series.map((s) => s.values[s.values.length - 1]);
  const labelTops = spreadLabels(endValues.map(toPct), 7.5, 2, 98);

  const drawn = series.map((s, i) => ({
    ...s,
    emphasised: s.name === highlight,
    d: linePath(seriesToPoints(s.values, VIEW_W, VIEW_H, 0, domain)),
    endTop: toPct(endValues[i]),
    labelTop: labelTops[i],
  }));
  // Paint the highlighted series last so it sits on top.
  const paintOrder = [...drawn].sort((a, b) => Number(a.emphasised) - Number(b.emphasised));

  const widestLabel = drawn
    .map((s) => `${s.name} ${format(s.values[s.values.length - 1])}`)
    .reduce((a, b) => (b.length > a.length ? b : a), "");

  const widestTick = tickText.reduce((a, b) => (b.length > a.length ? b : a), "");

  const lead = drawn.find((s) => s.emphasised) ?? drawn[0];
  const summary = `${title}. ${drawn
    .map((s) => `${s.name} ended at ${format(s.values[s.values.length - 1])}`)
    .join(", ")}.`;

  return (
    <figure className={[styles.chart, className].filter(Boolean).join(" ")}>
      <div className={styles.frame}>
        {/* Names the drawing below. Hidden, so it is read once, as the image's name. */}
        <span id={titleId} hidden>
          {summary}
        </span>

        <div className={styles.yAxis} aria-hidden="true">
          <span className={styles.ySizer}>{widestTick}</span>
          {ticks.map((t, i) => (
            <span key={t} className={styles.yTick} style={{ top: `${toPct(t)}%` }}>
              {tickText[i]}
            </span>
          ))}
        </div>

        <div className={styles.plot}>
          {ticks.map((t) => (
            <span key={t} className={styles.gridline} style={{ top: `${toPct(t)}%` }} aria-hidden="true" />
          ))}
          <svg
            className={styles.lines}
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            preserveAspectRatio="none"
            role="img"
            aria-labelledby={titleId}
            focusable="false"
          >
            {paintOrder.map((s) => (
              <path
                key={s.name}
                d={s.d}
                className={s.emphasised ? styles.lineLead : styles.line}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {drawn.map((s) => (
            <span
              key={s.name}
              className={s.emphasised ? styles.endDotLead : styles.endDot}
              style={{ top: `${s.endTop}%` }}
              aria-hidden="true"
            />
          ))}
          <ChartHover
            labels={labels}
            series={series}
            highlight={lead.name}
            domain={domain}
            digits={digits}
            suffix={suffix}
          />
        </div>

        <div className={styles.endLabels} aria-hidden="true">
          {/* In-flow copy of the widest label: it gives the column its width. */}
          <span className={styles.endSizer}>{widestLabel}</span>
          {drawn.map((s) => (
            <span
              key={s.name}
              className={s.emphasised ? styles.endLabelLead : styles.endLabel}
              style={{ top: `${s.labelTop}%` }}
            >
              {s.name} <b>{format(s.values[s.values.length - 1])}</b>
            </span>
          ))}
        </div>

        <div className={styles.xAxis} aria-hidden="true">
          {xTicks.map((tick, i) => (
            <span
              key={tick.at}
              className={styles.xTick}
              style={{ left: `${(tick.at / lastIndex) * 100}%` }}
              // Narrow plots name every other month; the narrowest, every third.
              data-minor={i % 2 === 1 ? "" : undefined}
              data-sparse={i % 3 !== 0 ? "" : undefined}
            >
              {tick.label}
            </span>
          ))}
        </div>
      </div>

      <figcaption className={styles.note}>{note}</figcaption>

      <details className={styles.data}>
        <summary>Show the data</summary>
        <div className={styles.tableWrap}>
          <table>
            <caption className={styles.srOnly}>{title}</caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                {series.map((s) => (
                  <th key={s.name} scope="col">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  {series.map((s, i) => (
                    <td key={s.name}>{format(row.values[i])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
