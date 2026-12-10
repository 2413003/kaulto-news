import type { Metadata } from "next";
import Link from "next/link";
import styles from "../../prose.module.css";

export const metadata: Metadata = {
  title: "Morning edition",
  robots: { index: false },
};

/** Where the newsletter form lands until there is a list to join. */
export default function NewsletterThanks() {
  return (
    <main id="main" className={`wrap ${styles.page}`}>
      <p className="t-kicker">Morning edition</p>
      <h1 className="t-xl">The morning email is not being sent yet.</h1>
      <p className={`t-dek ${styles.intro}`}>
        Thank you for asking. Sign-up opens when Kaulto launches; until then your address has not
        been stored and you will not receive anything.
      </p>
      <Link href="/" className={styles.back}>
        Back to today’s edition
      </Link>
    </main>
  );
}
