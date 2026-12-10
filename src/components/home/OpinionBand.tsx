import { StoryCard } from "@/components/story/StoryCard";
import type { Story } from "@/content/types";
import { SectionHeader } from "./SectionHeader";
import styles from "./OpinionBand.module.css";

/**
 * Voice, set apart from reporting four ways: a soft band, black-and-white
 * pictures, the columnist's name where the topic label would be, and italic
 * headlines.
 */
export function OpinionBand({ stories }: { stories: readonly Story[] }) {
  return (
    <section aria-labelledby="opinion-heading" className={styles.band}>
      <div className="wrap">
        <SectionHeader id="opinion-heading" title="Opinion" href="/opinion" />
        <ul className={styles.list}>
          {stories.map((story) => (
            <li key={story.id} className={styles.item}>
              <StoryCard story={story} variant="opinion" phoneTile slot="opinion" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
