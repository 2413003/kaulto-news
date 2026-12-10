import { direction, formatSigned } from "@/lib/charts";
import styles from "./Change.module.css";

interface ChangeProps {
  /** Signed move; its sign picks the glyph and the colour. */
  value: number;
  /** Text to print instead of the percentage, e.g. "−3 bp" for a yield. */
  text?: string;
  className?: string;
}

/**
 * A market move, triple-coded so it never relies on colour: a triangle, a sign
 * and a colour. Colour says direction only, never good or bad.
 */
export function Change({ value, text, className }: ChangeProps) {
  const dir = direction(value);
  return (
    <span className={[styles.change, className].filter(Boolean).join(" ")} data-direction={dir}>
      <span className={styles.glyph} aria-hidden="true">
        {dir === "up" ? "▲" : dir === "down" ? "▼" : "■"}
      </span>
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
