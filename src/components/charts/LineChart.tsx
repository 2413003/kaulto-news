import { useId } from "react";
import { linePath, niceTicks, seriesToPoints, spreadLabels } from "@/lib/charts";
import type { ChartSeries } from "@/content/types";
import { ChartHover } from "./ChartHover";
import styles from "./LineChart.module.css";

interface LineChartProps {
  /** What the chart shows (not the conclusion): used as the accessible name. */
  title: string;
  /** Unit or caveat printed under the chart, e.g. "Rebased to 100. Sample data." */
  note: string;
  labels: readonly string[];
  series: readonly ChartSeries[];
  /** The one series drawn in the accent colour; the rest recede to grey. */
  highlight: string;
  className?: string;
}

const VIEW_W = 1000;
const VIEW_H = 1000;

/**
 * A fluid line chart. Lines are an SVG stretched to the plot box (strokes do not
 * scale); every label is HTML positioned by percentage, so type stays the same size
 * at any width instead of shrinking with the drawing.
 */
export function LineChart({ title, note, labels, series, highlight, className }: LineChartProps) {
  const titleId = useId();
  const all = series.flatMap((s) => s.values);
  const ticks = niceTicks(Math.min(...all), Math.max(...all), 4);
  const domain = [ticks[0], ticks[ticks.length - 1]] as const;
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
    .map((s) => `${s.name} ${s.values[s.values.length - 1].toFixed(1)}`)
    .reduce((a, b) => (b.length > a.length ? b : a), "");

  const widestTick = ticks.map(String).reduce((a, b) => (b.length > a.length ? b : a), "");

  const lead = drawn.find((s) => s.emphasised) ?? drawn[0];
  const summary = `${title}. ${drawn
    .map((s) => `${s.name} ended at ${s.values[s.values.length - 1].toFixed(1)}`)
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
          {ticks.map((t) => (
            <span key={t} className={styles.yTick} style={{ top: `${toPct(t)}%` }}>
              {t}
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
          <ChartHover labels={labels} series={series} highlight={lead.name} domain={domain} />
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
              {s.name} <b>{s.values[s.values.length - 1].toFixed(1)}</b>
            </span>
          ))}
        </div>

        <div className={styles.xAxis} aria-hidden="true">
          {labels.map((label, i) => (
            <span key={label} className={styles.xTick} data-minor={i % 2 === 1 ? "" : undefined}>
              {label}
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
                <th scope="col">Month</th>
                {series.map((s) => (
                  <th key={s.name} scope="col">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {labels.map((label, i) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {series.map((s) => (
                    <td key={s.name}>{s.values[i].toFixed(1)}</td>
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
