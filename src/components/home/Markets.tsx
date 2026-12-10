import { LineChart } from "@/components/charts/LineChart";
import { MarketsTable } from "@/components/markets/MarketsTable";
import { StoryCard } from "@/components/story/StoryCard";
import type { Edition } from "@/content/edition";
import { SectionHeader } from "./SectionHeader";
import styles from "./Markets.module.css";

/**
 * Markets as standing furniture: the chart of the day, which makes one point,
 * beside the table of the day's prices, and under them the two stories that
 * explain the moves.
 */
export function Markets({ markets }: { markets: Edition["markets"] }) {
  const { chart, table, stories, asOf } = markets;
  return (
    <section aria-labelledby="markets-heading" className="wrap">
      <SectionHeader id="markets-heading" title="Markets" href="/markets" />
      <div className={styles.grid}>
        <div className={styles.chart}>
          <p className="t-kicker">Chart of the day</p>
          <h3 className={`t-l ${styles.headline}`}>{chart.headline}</h3>
          <LineChart
            title={chart.title}
            note={chart.note}
            labels={chart.labels}
            series={chart.series}
            highlight={chart.highlight}
            className={styles.figure}
          />
        </div>
        <div className={styles.table}>
          <MarketsTable instruments={table} note={asOf} />
        </div>
      </div>
      <ul className={styles.stories}>
        {stories.map((story) => (
          <li key={story.id}>
            <StoryCard story={story} variant="compact" time slot="thumb" />
          </li>
        ))}
      </ul>
    </section>
  );
}
