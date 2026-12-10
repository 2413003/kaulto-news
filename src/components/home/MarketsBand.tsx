import { LineChart } from "@/components/charts/LineChart";
import { NumberTile } from "@/components/markets/NumberTile";
import { StoryCard } from "@/components/story/StoryCard";
import type { Edition } from "@/content/edition";
import { SectionHeader } from "./SectionHeader";
import styles from "./MarketsBand.module.css";

/**
 * Market data as imagery, and the home of Insight: one chart that makes a point,
 * and two figures that each sit on the photograph of the story that explains
 * them. Set on an ink band whose subtree always uses the dark palette, so chart,
 * figures and cards recolour themselves.
 */
export function MarketsBand({ markets }: { markets: Edition["markets"] }) {
  const { chart, pairs, asOf } = markets;
  return (
    <section aria-labelledby="markets-heading" className={styles.band}>
      <div className="wrap">
        <SectionHeader
          id="markets-heading"
          title="Markets today"
          note={asOf}
          href="/markets"
          linkLabel="All markets"
        />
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
          {pairs.map(({ instrument, story }) => (
            <div key={instrument.id} className={styles.pair}>
              <NumberTile instrument={instrument} />
              <StoryCard story={story} phoneTile tall rows="fill" slot="portrait" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
