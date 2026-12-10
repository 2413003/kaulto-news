import Link from "next/link";
import { Sparkline } from "@/components/charts/Sparkline";
import { netChange } from "@/content/markets";
import type { Instrument } from "@/content/types";
import { direction } from "@/lib/charts";
import { Change } from "./Change";
import styles from "./MarketsTable.module.css";

/**
 * The markets table: last price, the day's move in the instrument's own units,
 * the move as the market quotes it (per cent; basis points for a yield) and the
 * shape of the session. A real table, so the figures line up and a screen
 * reader can read across a row.
 */
export function MarketsTable({ instruments, note }: { instruments: readonly Instrument[]; note: string }) {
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
            <th className={styles.trend} aria-hidden="true" />
          </tr>
        </thead>
        <tbody>
          {instruments.map((item) => (
            <tr key={item.id} data-direction={direction(item.changePct)}>
              <th scope="row">
                <Link href={`/markets/data/${item.id}`} prefetch={false}>
                  {item.name}
                </Link>
              </th>
              <td>{item.value}</td>
              <td className={`${styles.net} ${styles.move}`}>{netChange(item)}</td>
              <td className={styles.move}>
                <Change value={item.changePct} text={item.changeText} />
              </td>
              <td className={styles.trend} aria-hidden="true">
                <Sparkline values={item.series} width={56} height={18} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`t-meta ${styles.note}`}>{note}</p>
    </div>
  );
}
