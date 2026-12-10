import Link from "next/link";
import styles from "./SectionHeader.module.css";

interface SectionHeaderProps {
  /** The id the section points its aria-labelledby at. */
  id: string;
  title: string;
  /** Where "All ..." goes. Omit for modules that are not a section front. */
  href?: string;
  linkLabel?: string;
  /** A quiet line beside the label, e.g. when the data was last updated. */
  note?: string;
}

/** A hairline, a small uppercase label and one way onward. Every labelled module starts with it. */
export function SectionHeader({ id, title, href, linkLabel, note }: SectionHeaderProps) {
  return (
    <div className={styles.header}>
      <div className={styles.title}>
        <h2 id={id} className="t-label">
          {title}
        </h2>
        {note ? <p className={styles.note}>{note}</p> : null}
      </div>
      {href ? (
        <Link href={href} prefetch={false} className={styles.more}>
          {linkLabel ?? `All ${title}`}
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" />
          </svg>
        </Link>
      ) : null}
    </div>
  );
}
