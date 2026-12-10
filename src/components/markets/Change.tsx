import type { Direction } from "@/lib/markets/types";
import styles from "./Change.module.css";

interface ChangeProps {
  direction: Direction;
  /** The move as printed: "+0.42%", "−3 bp". */
  text: string;
  className?: string;
}

/**
 * A market move, triple-coded so it never relies on colour: a triangle, a sign
 * and a colour. Colour says direction only, never good or bad. The triangle is
 * drawn, not typed: the typeface has no such glyph.
 */
export function Change({ direction, text, className }: ChangeProps) {
  return (
    <span className={[styles.change, className].filter(Boolean).join(" ")} data-direction={direction}>
      <svg className={styles.mark} viewBox="0 0 8 6" width="8" height="6" aria-hidden="true" focusable="false">
        {direction === "up" ? (
          <path d="M4 0l4 6H0z" />
        ) : direction === "down" ? (
          <path d="M4 6L0 0h8z" />
        ) : (
          <path d="M0 2h8v2H0z" />
        )}
      </svg>
      {text}
    </span>
  );
}
