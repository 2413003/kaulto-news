import Link from "next/link";
import { Picture } from "@/components/story/Picture";
import type { RelatedLink, Story } from "@/content/types";
import styles from "./Lead.module.css";

/**
 * The lead: the day's main picture with its headline beneath it, never on it,
 * then the standfirst and two related headlines. The picture gives up height on
 * short windows, just enough to keep the headline on the first screen.
 */
export function Lead({ story, related }: { story: Story; related: readonly RelatedLink[] }) {
  const { photo } = story;
  return (
    <article className={styles.lead}>
      <div className={styles.media} style={{ backgroundColor: photo.color }}>
        <Picture photo={photo} slot="lead" alt={photo.alt} quality={60} loading="lcp" />
      </div>
      <div className={styles.text}>
        <p className={styles.label}>
          <span className="t-kicker">{story.kicker}</span>
          {story.time ? (
            <>
              <span className="t-meta" aria-hidden="true">
                ·
              </span>
              <time className="t-meta">{story.time}</time>
            </>
          ) : null}
        </p>
        <h3 className={`t-xl ${styles.headline}`}>
          <Link href={story.href} prefetch={false} className={styles.link}>
            {story.headline}
          </Link>
        </h3>
        <p className={`t-dek ${styles.dek}`}>{story.dek}</p>
      </div>
      <ul className={styles.related} aria-label="More on this story">
        {related.map((item) => (
          <li key={item.href}>
            <Link href={item.href} prefetch={false}>
              {item.headline}
            </Link>
          </li>
        ))}
      </ul>
    </article>
  );
}
