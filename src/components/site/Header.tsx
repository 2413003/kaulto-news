import Link from "next/link";
import { moreNav, primaryNav, site } from "@/content/site";
import { MenuButton, MenuDialog } from "./MenuDialog";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./Header.module.css";

/**
 * One constant-height sticky bar: menu, wordmark, six destinations, and the two
 * actions. It never condenses, hides or blurs, so it needs no scroll listener.
 */
export function Header() {
  return (
    <>
      <header className={styles.header}>
        <div className={`wrap ${styles.bar}`}>
          <MenuButton className={styles.icon} label="Menu">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d="M3 7h18M3 12h18M3 17h18" />
            </svg>
          </MenuButton>

          <Link href="/" className={styles.wordmark} aria-label={`${site.name} home`}>
            {site.name}
          </Link>

          <nav aria-label="Primary" className={styles.nav}>
            <ul>
              {primaryNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} prefetch={false}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.actions}>
            <MenuButton className={styles.icon} label="Search" focus="input[type=search]">
              <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="M15.5 15.5L21 21" />
              </svg>
            </MenuButton>
            <ThemeToggle className={styles.theme} />
            <Link href="/sign-in" prefetch={false} className={styles.signIn}>
              Sign in
            </Link>
            <Link href="/subscribe" prefetch={false} className={styles.subscribe}>
              Subscribe
            </Link>
          </div>
        </div>
      </header>

      <MenuDialog>
        <form action="/search" role="search" className={styles.search}>
          <label htmlFor="menu-search" className="sr-only">
            Search Kaulto
          </label>
          <input id="menu-search" type="search" name="q" placeholder="Search" autoComplete="off" />
          <button type="submit" aria-label="Search">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="M15.5 15.5L21 21" />
            </svg>
          </button>
        </form>

        <nav aria-label="All sections" className={styles.menuNav}>
          <ul className={styles.menuPrimary}>
            {primaryNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} prefetch={false}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className={styles.menuMore}>
            {moreNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} prefetch={false}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.menuFoot}>
          <Link href="/subscribe" prefetch={false} className={styles.subscribe}>
            Subscribe
          </Link>
          <Link href="/sign-in" prefetch={false} className={styles.menuSignIn}>
            Sign in
          </Link>
          <ThemeToggle className={styles.menuTheme} />
        </div>
      </MenuDialog>
    </>
  );
}
