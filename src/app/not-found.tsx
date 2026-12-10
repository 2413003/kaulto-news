import type { Metadata } from "next";
import Link from "next/link";
import styles from "./prose.module.css";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <main id="main" className={`wrap ${styles.page}`}>
      <p className="t-kicker">Page not found</p>
      <h1 className="t-xl">There is nothing at this address yet.</h1>
      <p className={`t-dek ${styles.intro}`}>
        The homepage is the first part of Kaulto to be built. Section fronts, story pages and
        account pages will appear here as they are added.
      </p>
      <Link href="/" className={styles.back}>
        Back to today’s edition
      </Link>
    </main>
  );
}
