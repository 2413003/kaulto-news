import Link from "next/link";
import { Sparkline } from "@/components/charts/Sparkline";
import type { Instrument } from "@/content/types";
import { direction } from "@/lib/charts";
import { Change, changeInWords } from "./Change";
import { ScrollList } from "./ScrollList";
import styles from "./MarketsStrip.module.css";

interface MarketsStripProps {
  instruments: readonly Instrument[];
  /** The edition line at the end of the strip on wide screens: its date and how long it is. */
  edition: { dateLabel: string; isoDate: string; storyCount: number };
}

/**
 * Five instruments as small pictures and, where there is room, one line saying
 * which edition this is and that it is finite. Static by design: values are
 * rendered on the server with an "as of" time elsewhere on the page; nothing
 * scrolls by itself or flashes.
 */
export function MarketsStrip({ instruments, edition }: MarketsStripProps) {
  return (
    <section aria-label="Markets at a glance" className={styles.strip}>
      <div className={`wrap ${styles.inner}`}>
        <ScrollList className={styles.list}>
          {instruments.map((item) => (
            <li key={item.id} className={styles.cell} data-direction={direction(item.changePct)}>
              <Link href={`/markets/data/${item.id}`} prefetch={false} className={styles.link}>
                <span className="sr-only">
                  {`${item.name}, ${item.value}, ${changeInWords(item.changePct, item.changeText)}`}
                </span>
                <span className={styles.name} aria-hidden="true">
                  {item.name}
                </span>
                <span className={styles.figures} aria-hidden="true">
                  <span>{item.value}</span>
                  <Change value={item.changePct} text={item.changeText} />
                </span>
                <Sparkline values={item.series} width={64} height={24} className={styles.spark} />
              </Link>
            </li>
          ))}
        </ScrollList>
        <p className={styles.edition}>
          <time dateTime={edition.isoDate}>{edition.dateLabel}</time>
          <span aria-hidden="true"> · </span>
          <span>{edition.storyCount} stories</span>
        </p>
      </div>
    </section>
  );
}
