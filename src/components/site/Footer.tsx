import Link from "next/link";
import { footerNav, site } from "@/content/site";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`wrap ${styles.inner}`}>
        <div className={styles.brand}>
          <Link href="/" className={styles.wordmark} aria-label={`${site.name} home`}>
            {site.name}
          </Link>
          <p>{site.descriptor}</p>
        </div>

        <nav aria-label="Footer" className={styles.columns}>
          {footerNav.map((group) => (
            <div key={group.title}>
              <h2>{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} prefetch={false}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className={styles.legal}>
          <p>
            © 2026 Kaulto. Market prices come from the data providers credited beside them and may be delayed.
            Stories and bylines on this page are sample content.
          </p>
          <div className={styles.legalLinks}>
            <Link href="/credits">Photo credits</Link>
            <ThemeToggle className={styles.theme} />
          </div>
        </div>
      </div>
    </footer>
  );
}
