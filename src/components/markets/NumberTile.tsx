import Link from "next/link";
import { Sparkline } from "@/components/charts/Sparkline";
import type { Instrument } from "@/content/types";
import { direction } from "@/lib/charts";
import { Change, changeInWords } from "./Change";
import styles from "./NumberTile.module.css";

/**
 * One figure worth a second look: the number is the picture. Label, figure, move
 * and the day's shape, kept quiet because it sits directly above the photograph
 * of the story that explains it. The whole tile is a single link.
 */
export function NumberTile({ instrument }: { instrument: Instrument }) {
  return (
    <Link
      href={`/markets/data/${instrument.id}`}
      prefetch={false}
      className={styles.tile}
      data-direction={direction(instrument.changePct)}
    >
      <span className="sr-only">
        {`${instrument.name}, ${instrument.value}, ${changeInWords(instrument.changePct, instrument.changeText)}`}
      </span>
      <span className={styles.label} aria-hidden="true">
        {instrument.name}
      </span>
      <span className={styles.figure} aria-hidden="true">
        {instrument.value}
      </span>
      <span className={styles.change} aria-hidden="true">
        <Change value={instrument.changePct} text={instrument.changeText} />
      </span>
      <Sparkline values={instrument.series} width={96} height={36} area className={styles.spark} />
    </Link>
  );
}
