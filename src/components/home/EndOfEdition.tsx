import styles from "./EndOfEdition.module.css";

interface EndOfEditionProps {
  storyCount: number;
  dateLabel: string;
  isoDate: string;
  /** When this edition was last updated, e.g. "17:00 GMT". */
  updated: string;
  /** When the next one is due, e.g. "07:00". */
  nextEdition: string;
}

/** The page is finite. This is where it says so, and offers tomorrow's by email. */
export function EndOfEdition({ storyCount, dateLabel, isoDate, updated, nextEdition }: EndOfEditionProps) {
  return (
    <section aria-labelledby="end-heading" className="wrap">
      <div className={styles.inner}>
        <div className={styles.message}>
          <h2 id="end-heading" className={styles.title}>
            You’re up to date.
          </h2>
          <p className={styles.line}>
            <time dateTime={isoDate}>{dateLabel}</time> · {storyCount} stories · Updated {updated} · Next
            edition {nextEdition}
          </p>
          <a href="#top" className={styles.top}>
            Back to the top
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M8 13V4M4.5 7.5L8 4l3.5 3.5" />
            </svg>
          </a>
        </div>
        {/* POST, so the address never appears in a URL, the history or a log. */}
        <form action="/newsletters/sign-up" method="post" className={styles.form}>
          <label htmlFor="newsletter-email" className="t-ui">
            Get the morning edition by email
          </label>
          <div className={styles.field}>
            <input
              id="newsletter-email"
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="Email address"
            />
            <button type="submit">Sign up</button>
          </div>
          <p className="t-meta">One email each weekday at 07:00. Unsubscribe at any time.</p>
        </form>
      </div>
    </section>
  );
}
