import styles from "./SignOff.module.css";

interface SignOffProps {
  storyCount: number;
  /** When the page was last updated, e.g. "17:00 GMT". */
  updated: string;
}

/**
 * The foot of the front page: the one newsletter offer, and a quiet line that
 * says the page has an end and this is it.
 */
export function SignOff({ storyCount, updated }: SignOffProps) {
  return (
    <section aria-labelledby="newsletter-heading" className="wrap">
      <div className={styles.inner}>
        <div className={styles.pitch}>
          <h2 id="newsletter-heading" className="t-title">
            The morning edition, by email
          </h2>
          <p className={styles.line}>The day’s front page in your inbox at 07:00, every weekday.</p>
        </div>
        {/* POST, so the address never appears in a URL, the history or a log. */}
        <form action="/newsletters/sign-up" method="post" className={styles.form}>
          <label htmlFor="newsletter-email" className="sr-only">
            Email address
          </label>
          <input
            id="newsletter-email"
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder="Email address"
          />
          <button type="submit">Sign up</button>
        </form>
      </div>
      <p className={`t-meta ${styles.end}`}>
        {/* Each item carries its own separator and does not break inside, so no line starts with a dot. */}
        <span>End of today’s front page ·</span> <span>{storyCount} stories ·</span>{" "}
        <span>Updated {updated} ·</span> <a href="#top">Back to top</a>
      </p>
    </section>
  );
}
