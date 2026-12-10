"use client";

import Link from "next/link";
import { Sparkline } from "@/components/charts/Sparkline";
import type { MarketsHistoryView } from "@/lib/markets/types";
import { Change } from "./Change";
import { useMarkets } from "./MarketsLive";
import styles from "./MarketsTable.module.css";

/**
 * The markets table: last price, the day's move in the instrument's own units,
 * the move as the market quotes it (per cent; basis points for a yield) and the
 * shape of the past month. A real table, so the figures line up and a screen
 * reader can read across a row. Under it, how fresh the prices are and whose
 * they are. An instrument no vendor could price keeps its row and prints a dash.
 */
export function MarketsTable({ trends }: { trends: MarketsHistoryView["trends"] }) {
  const { status, quotes, note, sources } = useMarkets();
  const hasTrends = quotes.some((item) => trends[item.id]);

  // No vendor answered: one line saying so, not eight rows of dashes. The table returns with the prices.
  if (status === "unavailable") return <p className={`t-meta ${styles.unavailable}`}>{note}</p>;

  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <caption className="sr-only">Markets: last price and the day’s change</caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">Market</span>
            </th>
            <th scope="col">Last</th>
            <th scope="col" className={styles.net}>
              Net change
            </th>
            <th scope="col">Change</th>
            {/* The sparklines are for the eye only: the column is kept out of the table a screen reader reads. */}
            {hasTrends ? (
              <th className={styles.trend} aria-hidden="true">
                1 month
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {quotes.map((item) => {
            const trend = trends[item.id];
            return (
              <tr key={item.id} data-direction={item.direction ?? undefined}>
                <th scope="row">
                  <Link href={`/markets/data/${item.id}`} prefetch={false}>
                    {item.name}
                  </Link>
                </th>
                {item.direction ? (
                  <>
                    <td>{item.value}</td>
                    <td className={`${styles.net} ${styles.move}`}>{item.net}</td>
                    <td className={styles.move}>
                      <Change direction={item.direction} text={item.change} />
                    </td>
                  </>
                ) : (
                  <>
                    <td className={styles.none}>
                      <span aria-hidden="true">{item.value}</span>
                      <span className="sr-only">No price</span>
                    </td>
                    <td className={styles.net} />
                    <td />
                  </>
                )}
                {hasTrends ? (
                  <td className={styles.trend} aria-hidden="true">
                    {trend ? <Sparkline values={trend} width={56} height={18} /> : null}
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={`t-meta ${styles.note}`}>
        {note}
        {sources.length > 0 ? (
          <>
            {sources.length > 1 ? " Sources: " : " Source: "}
            {sources.map((source, index) => (
              <span key={source.label}>
                {index > 0 ? ", " : null}
                {source.href ? (
                  <a href={source.href} rel="noopener noreferrer">
                    {source.label}
                  </a>
                ) : (
                  source.label
                )}
              </span>
            ))}
            .
          </>
        ) : null}
      </p>
    </div>
  );
}
