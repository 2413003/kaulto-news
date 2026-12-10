import { direction, formatSigned } from "@/lib/charts";
import styles from "./Change.module.css";

interface ChangeProps {
  /** Signed move; its sign picks the mark and the colour. */
  value: number;
  /** Text to print instead of the percentage, e.g. "−3 bp" for a yield. */
  text?: string;
  className?: string;
}

/**
 * A market move, triple-coded so it never relies on colour: a triangle, a sign
 * and a colour. Colour says direction only, never good or bad. The triangle is
 * drawn, not typed: the typeface has no such glyph.
 */
export function Change({ value, text, className }: ChangeProps) {
  const dir = direction(value);
  return (
    <span className={[styles.change, className].filter(Boolean).join(" ")} data-direction={dir}>
      <svg className={styles.mark} viewBox="0 0 8 6" width="8" height="6" aria-hidden="true" focusable="false">
        {dir === "up" ? (
          <path d="M4 0l4 6H0z" />
        ) : dir === "down" ? (
          <path d="M4 6L0 0h8z" />
        ) : (
          <path d="M0 2h8v2H0z" />
        )}
      </svg>
      {text ?? formatSigned(value)}
    </span>
  );
}

/** The same move as a phrase for screen readers: "up 0.42 per cent". */
export function changeInWords(value: number, text?: string): string {
  const dir = direction(value);
  const amount = text ? text.replace(/^[+−-]/, "").replace(/\bbp\b/, "basis points") : `${Math.abs(value).toFixed(2)} per cent`;
  return dir === "flat" ? "unchanged" : `${dir} ${amount}`;
}
