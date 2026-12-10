import { StoryCard } from "@/components/story/StoryCard";
import type { Edition } from "@/content/edition";
import styles from "./Front.module.css";

/** Longer than this and a headline on the photograph runs past three lines. */
const ON_PICTURE_MAX = 60;

/**
 * The day's ranking: one lead, two seconds, three more. On desktop the lead and
 * the two seconds fill the first screen exactly.
 *
 * From tablets up the lead carries its headline on the photograph, so most of
 * that screen is one picture. That is the default, not a rule: a long headline
 * falls back to words beneath the picture by itself, and the edition can switch
 * it off for a photograph that is bright or busy at the foot.
 */
export function Front({ front }: { front: Edition["front"] }) {
  const [third, ...rest] = front.more;
  const onPicture = front.leadOnPicture && front.lead.headline.length <= ON_PICTURE_MAX;
  return (
    <section aria-labelledby="front-heading" className={`wrap ${styles.front}`}>
      <h2 id="front-heading" className="sr-only">
        Top stories
      </h2>
      <StoryCard
        story={front.lead}
        variant="lead"
        slot="lead"
        loading="lcp"
        rows="fill"
        overlay={onPicture}
        className={styles.lead}
      />
      <div className={styles.seconds}>
        {front.seconds.map((story) => (
          <StoryCard key={story.id} story={story} phoneTile slot="second" loading="eager" rows="fill" />
        ))}
      </div>
      <div className={styles.more}>
        <StoryCard story={third} slot="third" />
        {rest.map((story) => (
          <StoryCard key={story.id} story={story} phoneTile slot="thirdTile" />
        ))}
      </div>
    </section>
  );
}
