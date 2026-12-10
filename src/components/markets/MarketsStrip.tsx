"use client";

import Link from "next/link";
import { RIBBON_IDS } from "@/lib/markets/instruments";
import { Change } from "./Change";
import { useMarkets } from "./MarketsLive";
import { ScrollList } from "./ScrollList";
import styles from "./MarketsStrip.module.css";

/**
 * The ribbon under the navigation: six instruments, one line each. The figures
 * are printed by the server and quietly replaced when newer ones arrive;
 * nothing scrolls by itself or flashes, and the "as of" time is printed with
 * the markets table. With no data vendor connected there is no ribbon: the
 * page never prints a figure it does not have.
 */
export function MarketsStrip() {
  const { status, quotes } = useMarkets();
  if (status === "off") return null;

  const cells = RIBBON_IDS.flatMap((id) => quotes.find((quote) => quote.id === id) ?? []);

  return (
    <section aria-label="Markets at a glance" className={styles.strip}>
      <div className="wrap">
        {status === "sample" ? (
          <p className={styles.sample} data-ribbon-note="">
            Sample data, not real prices
          </p>
        ) : null}
        <ScrollList className={styles.list}>
          {cells.map((item) => (
            <li key={item.id} className={styles.cell}>
              <Link href={`/markets/data/${item.id}`} prefetch={false} className={styles.link}>
                <span className="sr-only">{item.spoken}</span>
                <span className={styles.name} aria-hidden="true">
                  {item.name}
                </span>
                <span className={styles.figures} aria-hidden="true">
                  <span>{item.value}</span>
                  {item.direction ? (
                    <Change direction={item.direction} text={item.change} className={styles.change} />
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ScrollList>
      </div>
    </section>
  );
}
