"use client";

import type { MouseEvent, ReactNode } from "react";
import styles from "./MenuDialog.module.css";

export const MENU_ID = "site-menu";

/**
 * The full section list, in a native modal dialog: focus is trapped, Escape
 * closes it and the page behind is inert, all without script. Script only adds
 * the two things the platform leaves out: closing on a backdrop click and
 * closing when a link inside is followed.
 */
export function MenuDialog({ children }: { children: ReactNode }) {
  function onClick(event: MouseEvent<HTMLDialogElement>) {
    const dialog = event.currentTarget;
    const target = event.target as HTMLElement;
    if (target === dialog || target.closest("a")) dialog.close();
  }

  return (
    <dialog id={MENU_ID} className={styles.dialog} aria-label="Menu" onClick={onClick}>
      <div className={styles.panel}>
        <form method="dialog" className={styles.close}>
          <button type="submit" aria-label="Close menu">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </form>
        {children}
      </div>
    </dialog>
  );
}

interface MenuButtonProps {
  children: ReactNode;
  className?: string;
  /** Accessible name when the button shows only an icon. */
  label?: string;
  /** Selector of the control inside the menu to focus once it opens. */
  focus?: string;
}

/** Opens the menu. Any number of these can live anywhere on the page. */
export function MenuButton({ children, className, label, focus }: MenuButtonProps) {
  function open() {
    const dialog = document.getElementById(MENU_ID) as HTMLDialogElement | null;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    if (focus) dialog.querySelector<HTMLElement>(focus)?.focus();
  }

  return (
    <button type="button" className={className} aria-haspopup="dialog" aria-label={label} onClick={open}>
      {children}
    </button>
  );
}
