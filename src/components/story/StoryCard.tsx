import Link from "next/link";
import type { Story } from "@/content/types";
import { Picture } from "./Picture";
import type { ImageSlot } from "./sizes";
import styles from "./StoryCard.module.css";

export type CardVariant = "lead" | "feature" | "standard" | "opinion";

interface StoryCardProps {
  story: Story;
  variant?: CardVariant;
  /** Phones: a half-width tile with a tall picture. Two of these sit side by side. */
  phoneTile?: boolean;
  /**
   * How the picture gets its height on desktop.
   * "fill": the card is as tall as its grid row and the picture takes what the words leave.
   * "shared": the card's picture and words sit on its parent's two rows (subgrid), so
   * neighbouring cards have pictures of one height and words that start on one line.
   */
  rows?: "fill" | "shared";
  /** A tall picture: 4:5 on phones, square on tablets, the shared row's height on desktop. */
  tall?: boolean;
  /** The words sit on the picture, on a scrim, instead of beneath it. For the lead only. */
  overlay?: boolean;
  /** Which layout slot the picture fills; it decides the file and the `sizes` attribute. See ./sizes. */
  slot: ImageSlot;
  /** Above-the-fold images load eagerly; exactly one per page is the preloaded LCP image. */
  loading?: "lazy" | "eager" | "lcp";
  className?: string;
}

const HEADLINE_CLASS: Record<CardVariant, string> = {
  lead: "t-xl",
  feature: "t-l",
  standard: "t-m",
  opinion: "t-m",
};

/**
 * Every story on the page is one of these: picture, one kicker, headline.
 * The headline link is stretched over the whole card, so each story is a single
 * tab stop and the picture is as clickable as the words.
 */
export function StoryCard({
  story,
  variant = "standard",
  phoneTile = false,
  rows,
  tall = false,
  overlay = false,
  slot,
  loading = "lazy",
  className,
}: StoryCardProps) {
  const { photo } = story;
  const showDek = variant === "lead" || variant === "feature";
  const isOpinion = variant === "opinion";

  return (
    <article
      className={[styles.card, className].filter(Boolean).join(" ")}
      data-variant={variant}
      data-phone-tile={phoneTile || undefined}
      data-rows={rows}
      data-tall={tall || undefined}
      data-overlay={overlay || undefined}
    >
      <div className={styles.media} style={{ backgroundColor: photo.color }}>
        <Picture
          photo={photo}
          slot={slot}
          // The headline carries the story; only the lead picture is described.
          alt={variant === "lead" ? photo.alt : ""}
          quality={variant === "lead" ? 60 : 75}
          loading={loading}
        />
      </div>
      <div className={styles.text}>
        <p className={`t-kicker ${styles.kicker}`}>
          {isOpinion && story.author ? story.author.name : story.kicker}
        </p>
        <h3 className={`${HEADLINE_CLASS[variant]} ${styles.headline}`}>
          <Link href={story.href} prefetch={false} className={styles.link}>
            {story.headline}
          </Link>
        </h3>
        {showDek ? <p className={`t-dek ${styles.dek}`}>{story.dek}</p> : null}
      </div>
    </article>
  );
}
