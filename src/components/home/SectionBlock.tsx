import { StoryCard } from "@/components/story/StoryCard";
import type { Story } from "@/content/types";
import { CardRow } from "./CardRow";
import { SectionHeader } from "./SectionHeader";
import styles from "./SectionBlock.module.css";

interface SectionBlockProps {
  /** Anchor id and the prefix of the heading's id. */
  id: string;
  title: string;
  href: string;
  /** The picture story with a standfirst. Omit it and the stories run as a row of cards. */
  feature?: Story;
  stories: readonly Story[];
  /** Put the feature on the right. Used on alternate blocks so the page does not repeat one shape. */
  mirror?: boolean;
}

/**
 * A section of the front page. It opens with an ink rule and the section's
 * name, then takes one of two forms: a feature beside a ruled list of three,
 * or a row of cards.
 */
export function SectionBlock({ id, title, href, feature, stories, mirror = false }: SectionBlockProps) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="wrap">
      <SectionHeader id={`${id}-heading`} title={title} href={href} />
      {feature ? (
        <div className={styles.grid} data-mirror={mirror || undefined}>
          <StoryCard story={feature} variant="feature" slot="feature" className={styles.feature} />
          <ul className={styles.list}>
            {stories.map((story) => (
              <li key={story.id}>
                <StoryCard story={story} variant="row" time slot="row" />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <CardRow stories={stories} />
      )}
    </section>
  );
}
