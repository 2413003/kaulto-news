import Link from "next/link";
import { Picture } from "@/components/story/Picture";
import type { Story } from "@/content/types";
import { SectionHeader } from "./SectionHeader";
import styles from "./Opinion.module.css";

/**
 * Opinion is a different species, and says so three ways: a deeper paper
 * band, the columnist's name where the subject label would be (in the page's
 * one accent), and a small black-and-white picture instead of a news photograph.
 */
export function Opinion({ stories }: { stories: readonly Story[] }) {
  return (
    <section aria-labelledby="opinion-heading" className={styles.band}>
      <div className="wrap">
        <SectionHeader id="opinion-heading" title="Opinion" href="/opinion" />
        <ul className={styles.list}>
          {stories.map((story) => (
            <li key={story.id}>
              <article className={styles.item}>
                <div className={styles.media} style={{ backgroundColor: story.photo.color }}>
                  <Picture photo={story.photo} slot="small" alt="" />
                </div>
                <div className={styles.text}>
                  <p className={`t-kicker ${styles.name}`}>{story.author?.name ?? story.kicker}</p>
                  <h3 className={`t-s ${styles.headline}`}>
                    <Link href={story.href} prefetch={false} className={styles.link}>
                      {story.headline}
                    </Link>
                  </h3>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
