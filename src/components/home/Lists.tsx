import Link from "next/link";
import type { ReactNode } from "react";
import { Picture } from "@/components/story/Picture";
import type { Story } from "@/content/types";
import { SectionHeader } from "./SectionHeader";
import styles from "./Lists.module.css";

/**
 * The two standing lists, side by side: Latest, led by the clock, and Most
 * read, led by a numeral. Same row, different first column.
 */
export function Lists({ latest, mostRead }: { latest: readonly Story[]; mostRead: readonly Story[] }) {
  return (
    <div className={`wrap ${styles.lists}`}>
      <section aria-labelledby="latest-heading">
        <SectionHeader id="latest-heading" title="Latest" href="/latest" />
        <ul className={styles.list}>
          {latest.map((story) => (
            <li key={story.id}>
              <Row story={story} lead={<time className={styles.time}>{story.time}</time>} />
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="most-read-heading" className={styles.second}>
        <SectionHeader id="most-read-heading" title="Most read" />
        <ol className={styles.list}>
          {mostRead.map((story, index) => (
            <li key={story.id}>
              <Row
                story={story}
                lead={
                  // The list is ordered, so the numeral is already announced.
                  <span className={styles.rank} aria-hidden="true">
                    {index + 1}
                  </span>
                }
              />
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function Row({ story, lead }: { story: Story; lead: ReactNode }) {
  return (
    <article className={styles.row}>
      {lead}
      <div className={styles.text}>
        <p className="t-kicker">{story.author?.name ?? story.kicker}</p>
        <h3 className="t-xs">
          <Link href={story.href} prefetch={false} className={styles.link}>
            {story.headline}
          </Link>
        </h3>
      </div>
      <div className={styles.media} style={{ backgroundColor: story.photo.color }}>
        <Picture photo={story.photo} slot="small" alt="" />
      </div>
    </article>
  );
}
