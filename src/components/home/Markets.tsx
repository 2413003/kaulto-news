import { LineChart } from "@/components/charts/LineChart";
import { MarketsTable } from "@/components/markets/MarketsTable";
import { StoryCard } from "@/components/story/StoryCard";
import type { Story } from "@/content/types";
import type { MarketsHistoryView, MarketsStatus } from "@/lib/markets/types";
import { SectionHeader } from "./SectionHeader";
import styles from "./Markets.module.css";

interface MarketsProps {
  status: MarketsStatus;
  history: MarketsHistoryView;
  /** The stories behind the day's moves. */
  stories: readonly Story[];
}

/**
 * Markets as standing furniture: the year so far, drawn from daily closes,
 * beside the table of the day's figures, and under them the two stories that
 * explain the moves. The chart compares the big share indices where a vendor
 * supplies them, and otherwise shows Treasury yields.
 *
 * Nothing here is invented. If the closes could not be fetched there is no
 * chart and the stories take its place beside the table; with no data vendor
 * connected at all, the section is its stories and nothing else.
 */
export function Markets({ status, history, stories }: MarketsProps) {
  const { chart, trends } = history;

  const list = (className: string) => (
    <ul className={className}>
      {stories.map((story) => (
        <li key={story.id}>
          <StoryCard story={story} variant="compact" time slot="thumb" />
        </li>
      ))}
    </ul>
  );

  return (
    <section aria-labelledby="markets-heading" className="wrap">
      <SectionHeader id="markets-heading" title="Markets" href="/markets" />
      {status === "off" ? (
        list(`${styles.stories} ${styles.alone}`)
      ) : (
        <>
          <div className={styles.grid}>
            {chart ? (
              <div className={styles.chart}>
                <p className="t-kicker">{chart.title}</p>
                <h3 className={`t-l ${styles.headline}`}>{chart.headline}</h3>
                <LineChart
                  title={chart.title}
                  note={chart.note}
                  labels={chart.labels}
                  series={chart.series}
                  ticks={chart.ticks}
                  highlight={chart.highlight}
                  table={chart.table}
                  digits={chart.digits}
                  suffix={chart.suffix}
                  className={styles.figure}
                />
              </div>
            ) : (
              list(styles.beside)
            )}
            <div className={styles.table}>
              <MarketsTable trends={trends} />
            </div>
          </div>
          {chart ? list(styles.stories) : null}
        </>
      )}
    </section>
  );
}
