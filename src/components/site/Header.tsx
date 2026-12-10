import Link from "next/link";
import { getEdition } from "@/content/edition";
import { moreNav, primaryNav, site } from "@/content/site";
import { MenuButton, MenuDialog } from "./MenuDialog";
import { StickyBar } from "./StickyBar";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./Header.module.css";

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path d="M3 7h18M3 12h18M3 17h18" />
    </svg>
  );
}

function SearchIcon({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L21 21" />
    </svg>
  );
}

/**
 * The masthead, as on a newspaper's front: the nameplate centred between the
 * menu and the account links, then a ruled row of sections with the date.
 *
 * Phones and tablets keep the nameplate row at the top of the window. On
 * desktop it scrolls away and the section row sticks instead, gaining a small
 * nameplate and the Subscribe button while it is stuck.
 */
export async function Header() {
  const { dateLabel, isoDate } = await getEdition();

  return (
    <>
      <header className={styles.masthead}>
        <div className={`wrap ${styles.top}`}>
          <div className={styles.tools}>
            <MenuButton className={styles.tool} label="Menu">
              <MenuIcon />
              <span className={styles.toolLabel} aria-hidden="true">
                Menu
              </span>
            </MenuButton>
            <MenuButton className={`${styles.tool} ${styles.search}`} label="Search" focus="input[type=search]">
              <SearchIcon />
              <span className={styles.toolLabel} aria-hidden="true">
                Search
              </span>
            </MenuButton>
          </div>

          <Link href="/" className={styles.wordmark} aria-label={`${site.name} home`}>
            {site.name}
          </Link>

          <div className={styles.account}>
            <Link href="/sign-in" prefetch={false} className={styles.signIn}>
              Sign in
            </Link>
            <Link href="/subscribe" prefetch={false} className={styles.subscribe}>
              Subscribe
            </Link>
          </div>
        </div>
      </header>

      <StickyBar className={styles.navBar} label="Sections">
        <div className={`wrap ${styles.navInner}`}>
          {/* Shown only while the row is stuck: what the nameplate row offered, in small. */}
          <div className={styles.stuckStart}>
            <div>
              <MenuButton className={styles.tool} label="Menu">
                <MenuIcon />
              </MenuButton>
              <Link href="/" className={styles.navMark} aria-label={`${site.name} home`}>
                {site.name}
              </Link>
            </div>
          </div>

          <div className={styles.nav}>
            <ul>
              {primaryNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} prefetch={false}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <p className={styles.date}>
            <time dateTime={isoDate}>{dateLabel}</time>
          </p>
          <Link href="/subscribe" prefetch={false} className={`${styles.subscribe} ${styles.stuckEnd}`}>
            Subscribe
          </Link>
        </div>
      </StickyBar>

      <MenuDialog>
        <form action="/search" role="search" className={styles.menuSearch}>
          <label htmlFor="menu-search" className="sr-only">
            Search Kaulto
          </label>
          <input id="menu-search" type="search" name="q" placeholder="Search" autoComplete="off" />
          <button type="submit" aria-label="Search">
            <SearchIcon size={20} />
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
