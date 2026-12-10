import Link from "next/link";
import { Picture } from "@/components/story/Picture";
import type { Story } from "@/content/types";
import styles from "./Dossier.module.css";

/**
 * The daily long read and the page's one cinematic pause, edge to edge. The
 * band is a grid cell the words sit in, so it grows if the text wraps or is
 * zoomed instead of clipping it, and the scrim is part of the text block, so
 * every line keeps its contrast however long the headline runs.
 */
export function Dossier({ story }: { story: Story }) {
  const { photo } = story;
  return (
    <section aria-labelledby="dossier-heading" className={styles.dossier}>
      <article className={styles.article}>
        <div className={styles.media} style={{ backgroundColor: photo.color }}>
          <Picture photo={photo} slot="bleed" alt={photo.alt} quality={60} />
        </div>
        <div className={styles.scrim}>
          <div className={`wrap ${styles.text}`}>
            <h2 id="dossier-heading" className={`t-kicker ${styles.kicker}`}>
              {story.kicker}
            </h2>
            <h3 className={`t-xl ${styles.headline}`}>
              <Link href={story.href} prefetch={false} className={styles.link}>
                {story.headline}
              </Link>
            </h3>
            <p className={`t-dek ${styles.dek}`}>{story.dek}</p>
          </div>
        </div>
      </article>
    </section>
  );
}
