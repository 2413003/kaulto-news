import Link from "next/link";
import { Picture } from "@/components/story/Picture";
import type { Story } from "@/content/types";
import styles from "./LongRead.module.css";

/**
 * The daily long read, on the page's one ink band: the picture clean on eight
 * columns, the words beside it on the ink, never on the photograph.
 */
export function LongRead({ story }: { story: Story }) {
  const { photo } = story;
  return (
    <section aria-labelledby="long-read-heading" className={styles.band}>
      <article className={`wrap ${styles.article}`}>
        <div className={styles.media} style={{ backgroundColor: photo.color }}>
          <Picture photo={photo} slot="longRead" alt={photo.alt} quality={60} />
        </div>
        <div className={styles.text}>
          <h2 id="long-read-heading" className="t-kicker">
            {story.kicker}
          </h2>
          <h3 className={`t-l ${styles.headline}`}>
            <Link href={story.href} prefetch={false} className={styles.link}>
              {story.headline}
            </Link>
          </h3>
          <p className={`t-dek ${styles.dek}`}>{story.dek}</p>
          {story.minutes ? <p className="t-meta">{story.minutes} min read</p> : null}
        </div>
      </article>
    </section>
  );
}
