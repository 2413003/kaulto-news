import { StoryCard } from "@/components/story/StoryCard";
import type { Edition } from "@/content/edition";
import { CardRow } from "./CardRow";
import { Lead } from "./Lead";
import styles from "./TopStories.module.css";

/**
 * The top of the front page: the lead on eight columns, a ruled rail of four
 * stories beside it (the first with its picture large), and a row of four
 * cards beneath. Nine stories, three sizes, every one with a picture.
 */
export function TopStories({ top }: { top: Edition["top"] }) {
  const [first, ...rest] = top.rail;
  return (
    <section aria-labelledby="top-heading" className="wrap">
      <h2 id="top-heading" className="sr-only">
        Top stories
      </h2>
      <div className={styles.grid}>
        <Lead story={top.lead} related={top.related} />
        <ul className={styles.rail}>
          <li>
            <StoryCard story={first} variant="top" time slot="top" loading="eager" />
          </li>
          {rest.map((story) => (
            <li key={story.id}>
              <StoryCard story={story} variant="compact" time slot="thumb" loading="eager" />
            </li>
          ))}
        </ul>
      </div>
      <CardRow stories={top.row} className={styles.row} />
    </section>
  );
}
