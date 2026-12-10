"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { Change } from "./Change";
import { useMarkets } from "./MarketsLive";
import { ScrollList } from "./ScrollList";
import { SourceLinks } from "./SourceLinks";
import styles from "./MarketsStrip.module.css";

/**
 * The ribbon under the navigation: up to six instruments, the name over its
 * price and move, and at the end whose figures they are. They are printed by
 * the server and quietly replaced when newer ones arrive; nothing scrolls by
 * itself or flashes, and how fresh they are is said with the markets table.
 * Which instruments appear depends on the data vendors connected. With none
 * there is no ribbon: the page never prints a figure it does not have.
 */
export function MarketsStrip() {
  const { status, quotes, ribbon, ribbonSources, note } = useMarkets();
  if (status === "off") return null;

  const cells = ribbon.flatMap((id) => quotes.find((quote) => quote.id === id) ?? []);

  return (
    <section aria-label="Markets at a glance" className={styles.strip}>
      <div className="wrap">
        {status === "sample" ? (
          <p className={styles.sample} data-ribbon-note="">
            Sample data, not real prices
          </p>
        ) : null}
        {status === "unavailable" ? (
          // The ribbon keeps its place and says why it is empty, in one sentence, not six dashes.
          <p className={styles.quiet}>{note}</p>
        ) : (
          <ScrollList className={styles.list} style={{ "--cells": cells.length } as CSSProperties}>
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
            {ribbonSources.length > 0 ? (
              <li className={styles.credit}>
                <span className={styles.name}>{ribbonSources.length > 1 ? "Sources" : "Source"}</span>
                <span className={styles.by}>
                  <SourceLinks sources={ribbonSources} short />
                </span>
              </li>
            ) : null}
          </ScrollList>
        )}
      </div>
    </section>
  );
}
