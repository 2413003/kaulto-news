import Link from "next/link";
import styles from "./SectionHeader.module.css";

interface SectionHeaderProps {
  /** The id the section points its aria-labelledby at. */
  id: string;
  title: string;
  /** Where the title leads. Omit for modules that are not a section front. */
  href?: string;
  /** A quiet line at the far end, e.g. when the data was last updated. */
  note?: string;
}

/** A solid ink rule and a bold title that is itself the way into the section. Every titled module opens with it. */
export function SectionHeader({ id, title, href, note }: SectionHeaderProps) {
  return (
    <div className={styles.header}>
      <h2 id={id} className="t-title">
        {href ? (
          <Link href={href} prefetch={false} className={styles.link}>
            {title}
            <svg viewBox="0 0 10 16" width="8" height="13" aria-hidden="true">
              <path d="M2 2l6 6-6 6" />
            </svg>
          </Link>
        ) : (
          title
        )}
      </h2>
      {note ? <p className={`t-meta ${styles.note}`}>{note}</p> : null}
    </div>
  );
}
