import { StoryCard } from "@/components/story/StoryCard";
import type { Story } from "@/content/types";
import { SectionHeader } from "./SectionHeader";
import styles from "./Trio.module.css";

interface TrioProps {
  id: string;
  title: string;
  href: string;
  stories: readonly Story[];
}

/** Three stories of equal weight, side by side; on phones, one wide and two tiles. */
export function Trio({ id, title, href, stories }: TrioProps) {
  return (
    <section aria-labelledby={`${id}-heading`} className="wrap">
      <SectionHeader id={`${id}-heading`} title={title} href={href} />
      <div className={styles.grid}>
        {stories.map((story, index) => (
          <StoryCard
            key={story.id}
            story={story}
            phoneTile={index > 0}
            slot={index === 0 ? "third" : "thirdTile"}
          />
        ))}
      </div>
    </section>
  );
}
