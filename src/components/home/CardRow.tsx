import { StoryCard } from "@/components/story/StoryCard";
import type { Story } from "@/content/types";
import styles from "./CardRow.module.css";

interface CardRowProps {
  /** Three or four stories; the row is ruled into as many columns. */
  stories: readonly Story[];
  className?: string;
}

/**
 * Stories side by side, ruled apart: a picture over a headline. On phones the
 * first keeps its picture at full width and the others become rows.
 */
export function CardRow({ stories, className }: CardRowProps) {
  const three = stories.length === 3;
  return (
    <ul className={[styles.row, className].filter(Boolean).join(" ")} data-columns={stories.length}>
      {stories.map((story, index) => (
        <li key={story.id}>
          <StoryCard
            story={story}
            variant="card"
            phoneCard={index === 0}
            slot={three ? (index === 0 ? "thirdWide" : "third") : index === 0 ? "cardWide" : "card"}
          />
        </li>
      ))}
    </ul>
  );
}
