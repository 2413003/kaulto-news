import { StoryCard } from "@/components/story/StoryCard";
import type { Story } from "@/content/types";
import { SectionHeader } from "./SectionHeader";
import styles from "./SectionModule.module.css";

interface SectionModuleProps {
  id: string;
  title: string;
  href: string;
  feature: Story;
  /** Two stories whose pictures stand up beside the feature. Choose them by picture. */
  beside: readonly [Story, Story];
  /** Put the feature on the right, so two section modules never look like a repeat. */
  mirror?: boolean;
}

/**
 * Section depth in three pictures: one wide feature with a standfirst, and two
 * tall cards beside it whose pictures are exactly as high as the feature's.
 */
export function SectionModule({ id, title, href, feature, beside, mirror = false }: SectionModuleProps) {
  return (
    <section aria-labelledby={`${id}-heading`} className="wrap">
      <SectionHeader id={`${id}-heading`} title={title} href={href} />
      <div className={styles.grid} data-mirror={mirror || undefined}>
        <StoryCard story={feature} variant="feature" rows="shared" slot="feature" className={styles.feature} />
        {beside.map((story) => (
          <StoryCard key={story.id} story={story} phoneTile tall rows="shared" slot="portrait" className={styles.item} />
        ))}
      </div>
    </section>
  );
}
