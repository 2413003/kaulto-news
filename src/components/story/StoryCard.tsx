import Link from "next/link";
import type { Story } from "@/content/types";
import { Picture } from "./Picture";
import type { ImageSlot } from "./sizes";
import styles from "./StoryCard.module.css";

/**
 * "feature": a section's main story. A 16:9 picture, a large headline and the standfirst.
 * "top":     the picture story at the head of a list. 16:9, a medium headline.
 * "card":    one of a row of four. A 3:2 picture over the headline.
 * "row":     a line in a section's list: headline with a 3:2 thumbnail beside it.
 * "compact": a line in a tight list (the rail, the Markets stories): headline with a square thumbnail.
 *
 * On phones every variant but "feature" and "top" becomes the same ruled row,
 * headline left and square thumbnail right, unless `phoneCard` keeps it a picture.
 */
export type CardVariant = "feature" | "top" | "card" | "row" | "compact";

interface StoryCardProps {
  story: Story;
  variant: CardVariant;
  /** Phones: keep a `card` as a full-width picture instead of folding it into a row. */
  phoneCard?: boolean;
  /** Print the time of publication beside the label. For lists; picture cards go without. */
  time?: boolean;
  /** Which layout slot the picture fills; it decides the `sizes` attribute. See ./sizes. */
  slot: ImageSlot;
  loading?: "lazy" | "eager";
  className?: string;
}

const HEADLINE_CLASS: Record<CardVariant, string> = {
  feature: "t-l",
  top: "t-m",
  card: "t-s",
  row: "t-s",
  compact: "t-xs",
};

/**
 * The story card used by the rail, the card rows, the Markets stories and the
 * section blocks: a label, a headline and a picture. (The lead, the long read,
 * Opinion and the two lists have markup of their own, built the same way.) The
 * headline link is stretched over the whole card, so each story is a single tab
 * stop and the picture is as clickable as the words.
 */
export function StoryCard({
  story,
  variant,
  phoneCard = false,
  time = false,
  slot,
  loading = "lazy",
  className,
}: StoryCardProps) {
  const { photo } = story;

  return (
    <article
      className={[styles.card, className].filter(Boolean).join(" ")}
      data-variant={variant}
      data-phone-card={phoneCard || undefined}
    >
      <div className={styles.media} style={{ backgroundColor: photo.color }}>
        {/* The headline carries the story, so the picture is decoration to a screen reader. */}
        <Picture photo={photo} slot={slot} alt="" loading={loading} />
      </div>
      <div className={styles.text}>
        <p className={styles.label}>
          <span className="t-kicker">{story.kicker}</span>
          {time && story.time ? (
            <>
              <span className="t-meta" aria-hidden="true">
                ·
              </span>
              <time className="t-meta">{story.time}</time>
            </>
          ) : null}
        </p>
        <h3 className={`${HEADLINE_CLASS[variant]} ${styles.headline}`}>
          <Link href={story.href} prefetch={false} className={styles.link}>
            {story.headline}
          </Link>
        </h3>
        {variant === "feature" ? <p className={`t-dek ${styles.dek}`}>{story.dek}</p> : null}
      </div>
    </article>
  );
}
