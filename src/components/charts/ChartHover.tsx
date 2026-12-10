"use client";

import { useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import type { ChartSeries } from "./LineChart";
import styles from "./LineChart.module.css";

interface ChartHoverProps {
  labels: readonly string[];
  series: readonly ChartSeries[];
  highlight: string;
  domain: readonly [min: number, max: number];
}

/** About a month of trading days: the step for Page Up and Page Down. */
const PAGE = 21;

/**
 * The chart's hover layer: a crosshair that snaps to the nearest day and one
 * read-out listing every series on that day. Works with pointer, touch and the
 * keyboard: the arrow keys move a day, Page Up and Page Down about a month.
 * It adds to the chart; the month-end values are also in the data table.
 *
 * To assistive technology it is a slider over the days whose value text is the
 * read-out, so screen readers pass the keys through and announce each day's
 * figures without a separate live region.
 */
export function ChartHover({ labels, series, highlight, domain }: ChartHoverProps) {
  const [index, setIndex] = useState<number | null>(null);
  const last = labels.length - 1;

  const fromPointer = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left) / box.width;
    setIndex(Math.max(0, Math.min(last, Math.round(ratio * last))));
  };

  const fromKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = index ?? last;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") setIndex(Math.max(0, current - 1));
    else if (event.key === "ArrowRight" || event.key === "ArrowUp") setIndex(Math.min(last, current + 1));
    else if (event.key === "PageDown") setIndex(Math.max(0, current - PAGE));
    else if (event.key === "PageUp") setIndex(Math.min(last, current + PAGE));
    else if (event.key === "Home") setIndex(0);
    else if (event.key === "End") setIndex(last);
    else if (event.key === "Escape") setIndex(null);
    else return;
    event.preventDefault();
  };

  const ranked = (at: number) =>
    [...series].map((s) => ({ name: s.name, value: s.values[at] })).sort((a, b) => b.value - a.value);

  const shown = index ?? last;
  const left = (shown / last) * 100;
  const toPct = (v: number) => (1 - (v - domain[0]) / (domain[1] - domain[0])) * 100;
  const rows = index === null ? [] : ranked(index);
  const valueText = `${labels[shown]}: ${ranked(shown)
    .map((row) => `${row.name} ${row.value.toFixed(1)}`)
    .join(", ")}`;

  return (
    <div
      className={styles.hover}
      tabIndex={0}
      role="slider"
      aria-label="Date"
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={last}
      aria-valuenow={shown}
      aria-valuetext={valueText}
      onPointerMove={fromPointer}
      onPointerDown={fromPointer}
      // A touch ends with a pointerleave and then a focus: keep the day that was tapped.
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setIndex(null);
      }}
      onFocus={(event) => {
        if (event.currentTarget.matches(":focus-visible")) setIndex((current) => current ?? last);
      }}
      onBlur={() => setIndex(null)}
      onKeyDown={fromKey}
    >
      {index !== null ? (
        <>
          <span className={styles.crosshair} style={{ left: `${left}%` }} aria-hidden="true" />
          {series.map((s) => (
            <span
              key={s.name}
              className={s.name === highlight ? styles.hoverDotLead : styles.hoverDot}
              style={{ left: `${left}%`, top: `${toPct(s.values[index])}%` }}
              aria-hidden="true"
            />
          ))}
          <div
            className={styles.tooltip}
            data-side={left > 55 ? "left" : "right"}
            style={{ left: `${left}%` }}
            aria-hidden="true"
          >
            <span className={styles.tooltipTitle}>{labels[index]}</span>
            {rows.map((row) => (
              <span key={row.name} className={styles.tooltipRow}>
                <span className={row.name === highlight ? styles.keyLead : styles.key} />
                <b>{row.value.toFixed(1)}</b>
                <span>{row.name}</span>
              </span>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
