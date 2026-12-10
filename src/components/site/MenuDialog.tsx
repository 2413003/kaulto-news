"use client";

import type { MouseEvent, ReactNode } from "react";
import styles from "./MenuDialog.module.css";

export const MENU_ID = "site-menu";

/**
 * The full section list, in a native modal dialog: focus is trapped, Escape
 * closes it and the page behind is inert, all without script. Script adds the
 * two things the platform leaves out: closing on a backdrop click and closing
 * when a link inside is followed.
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

/**
 * The platform's own way to open a dialog from a button, so the menu works
 * before the page's script has loaded, and without it. Written in lowercase
 * and spread: React's types do not know these attributes yet.
 */
const invoker = { commandfor: MENU_ID, command: "show-modal" };

/** Opens the menu. Any number of these can live anywhere on the page. */
export function MenuButton({ children, className, label, focus }: MenuButtonProps) {
  // Script opens it first where it can, to put focus where the button asked; the invoker then finds it open.
  function open() {
    const dialog = document.getElementById(MENU_ID) as HTMLDialogElement | null;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    if (focus) dialog.querySelector<HTMLElement>(focus)?.focus();
  }

  return (
    <button type="button" className={className} aria-haspopup="dialog" aria-label={label} onClick={open} {...invoker}>
      {children}
    </button>
  );
}
