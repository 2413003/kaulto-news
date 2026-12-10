import Link from "next/link";
import type { Instrument } from "@/content/types";
import { Change, changeInWords } from "./Change";
import { ScrollList } from "./ScrollList";
import styles from "./MarketsStrip.module.css";

/**
 * The ribbon under the navigation: six instruments, one line each. Static by
 * design: the values are rendered on the server and the "as of" time is printed
 * with the markets table; nothing scrolls by itself or flashes.
 */
export function MarketsStrip({ instruments }: { instruments: readonly Instrument[] }) {
  return (
    <section aria-label="Markets at a glance" className={styles.strip}>
      <div className="wrap">
        <ScrollList className={styles.list}>
          {instruments.map((item) => (
            <li key={item.id} className={styles.cell}>
              <Link href={`/markets/data/${item.id}`} prefetch={false} className={styles.link}>
                <span className="sr-only">
                  {`${item.name}, ${item.value}, ${changeInWords(item.changePct, item.changeText)}`}
                </span>
                <span className={styles.name} aria-hidden="true">
                  {item.name}
                </span>
                <span className={styles.figures} aria-hidden="true">
                  <span className={styles.value}>{item.value}</span>
                  <Change value={item.changePct} text={item.changeText} className={styles.change} />
                </span>
              </Link>
            </li>
          ))}
        </ScrollList>
      </div>
    </section>
  );
}
