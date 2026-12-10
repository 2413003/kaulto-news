import type { StaticImageData } from "next/image";
import type { Photo } from "@/content/types";

/**
 * Which file, and how many pixels of it, every image slot needs. Derived from the
 * grid: 12 columns, a 1280px content box (1440px on screens from 105em), margins
 * of 16/24/40px and gutters of 16/24/32px.
 *
 * Each entry is [media condition, box width, box aspect ratio]. Breakpoints are
 * in em, like the stylesheets', so they follow the reader's text size.
 *
 * Two things follow from the box's shape:
 *  - Where the box is square or taller, the photograph's 4:5 master is served
 *    instead of the full frame. A phone would otherwise download a wide
 *    photograph to show a third of it.
 *  - Pictures are cropped with object-fit: cover, so a wide photograph in a
 *    narrower box is drawn wider than the box; the width hint is scaled by that
 *    overflow so the browser still picks a candidate with enough pixels.
 */
type Rule = readonly [media: string | null, width: string, boxAspect: number];

const DESKTOP_XL = "(min-width: 105em)";
const DESKTOP_WIDE = "(min-width: 85em)";
const DESKTOP = "(min-width: 75em)";
const DESKTOP_NARROW = "(min-width: 64em)";
const TABLET = "(min-width: 48em)";
/** Under 20em the phone's two-up tiles stack into one square, full-width column. */
const STACKED = "(max-width: 19.99em)";

const SLOTS = {
  /**
   * Lead: 8 of 12 columns on desktop, where its height follows the window (the
   * aspect here is the tallest it gets); full width at 4:3 on tablets; full-bleed
   * 4:5 on phones.
   */
  lead: [
    [DESKTOP_XL, "950px", 1.08],
    [DESKTOP_WIDE, "843px", 1.11],
    [DESKTOP, "calc(66.7vw - 64px)", 1.11],
    [DESKTOP_NARROW, "calc(66.7vw - 40px)", 1.01],
    [TABLET, "calc(100vw - 48px)", 4 / 3],
    [null, "100vw", 4 / 5],
  ],
  /** Feature: 6 of 12 columns on desktop, full width below. Always 3:2. */
  feature: [
    [DESKTOP_XL, "704px", 3 / 2],
    [DESKTOP_WIDE, "624px", 3 / 2],
    [DESKTOP, "calc(50vw - 56px)", 3 / 2],
    [DESKTOP_NARROW, "calc(50vw - 36px)", 3 / 2],
    [TABLET, "calc(100vw - 48px)", 3 / 2],
    [null, "calc(100vw - 32px)", 3 / 2],
  ],
  /** The two stories beside the lead: 4 columns on desktop, two-up on tablets, a 4:5 tile on phones. */
  second: [
    [DESKTOP_XL, "459px", 1.37],
    [DESKTOP_WIDE, "405px", 3 / 2],
    [DESKTOP, "calc(33.4vw - 48px)", 3 / 2],
    [DESKTOP_NARROW, "calc(33.4vw - 32px)", 3 / 2],
    [TABLET, "calc(50vw - 36px)", 3 / 2],
    [STACKED, "calc(100vw - 32px)", 1],
    [null, "calc(50vw - 24px)", 4 / 5],
  ],
  /** Standard on 4 columns, three-up on tablets, full width on phones. */
  third: [
    [DESKTOP_XL, "459px", 3 / 2],
    [DESKTOP_WIDE, "405px", 3 / 2],
    [DESKTOP, "calc(33.4vw - 48px)", 3 / 2],
    [TABLET, "calc(33.4vw - 32px)", 3 / 2],
    [null, "calc(100vw - 32px)", 3 / 2],
  ],
  /** As `third`, but a half-width 4:5 tile on phones. */
  thirdTile: [
    [DESKTOP_XL, "459px", 3 / 2],
    [DESKTOP_WIDE, "405px", 3 / 2],
    [DESKTOP, "calc(33.4vw - 48px)", 3 / 2],
    [TABLET, "calc(33.4vw - 32px)", 3 / 2],
    [STACKED, "calc(100vw - 32px)", 1],
    [null, "calc(50vw - 24px)", 4 / 5],
  ],
  /** Standard on 3 columns, two-up on tablets, a half-width 4:5 tile on phones. */
  quarterTile: [
    [DESKTOP_XL, "336px", 3 / 2],
    [DESKTOP_WIDE, "296px", 3 / 2],
    [DESKTOP, "calc(25vw - 44px)", 3 / 2],
    [DESKTOP_NARROW, "calc(25vw - 30px)", 3 / 2],
    [TABLET, "calc(50vw - 36px)", 3 / 2],
    [STACKED, "calc(100vw - 32px)", 1],
    [null, "calc(50vw - 24px)", 4 / 5],
  ],
  /**
   * The tall cards beside a section's feature: 3 columns on desktop, as tall as
   * the feature's picture (about 5:7); square two-up on tablets; 4:5 tiles on phones.
   */
  portrait: [
    [DESKTOP_XL, "336px", 5 / 7],
    [DESKTOP_WIDE, "296px", 5 / 7],
    [DESKTOP, "calc(25vw - 44px)", 5 / 7],
    [DESKTOP_NARROW, "calc(25vw - 30px)", 5 / 7],
    [TABLET, "calc(50vw - 36px)", 1],
    [STACKED, "calc(100vw - 32px)", 1],
    [null, "calc(50vw - 24px)", 4 / 5],
  ],
  /** Opinion: square. Four across from tablets up, two across on phones. */
  opinion: [
    [DESKTOP_XL, "336px", 1],
    [DESKTOP_WIDE, "296px", 1],
    [DESKTOP, "calc(25vw - 44px)", 1],
    [TABLET, "calc(25vw - 30px)", 1],
    [STACKED, "calc(100vw - 32px)", 1],
    [null, "calc(50vw - 24px)", 1],
  ],
  /** The Dossier runs edge to edge: 21:9, then 3:2, then 4:5. */
  bleed: [
    [DESKTOP, "100vw", 21 / 9],
    [TABLET, "100vw", 3 / 2],
    [null, "100vw", 4 / 5],
  ],
} as const satisfies Record<string, readonly Rule[]>;

export type ImageSlot = keyof typeof SLOTS;

export interface PictureSource {
  /** Media condition for a `<source>`; null for the fallback `<img>`. */
  media: string | null;
  image: StaticImageData;
  sizes: string;
}

function scale(width: string, factor: number): string {
  if (factor <= 1.04) return width;
  const simple = /^([\d.]+)(px|vw)$/.exec(width);
  if (simple) return `${Math.ceil(Number(simple[1]) * factor)}${simple[2]}`;
  return `calc(${width.replace(/^calc/, "")} * ${factor.toFixed(2)})`;
}

/** The 4:5 master where the box is square or taller and the photograph has one; the full frame otherwise. */
function masterFor(photo: Photo, boxAspect: number): StaticImageData {
  return boxAspect <= 1 && photo.portrait ? photo.portrait : photo.image;
}

/**
 * The sources a slot needs, widest screens first. Consecutive breakpoints that
 * use the same file are merged, so most slots come back as a single entry (a
 * plain `<img>`) and the rest as one `<source>` plus the phone fallback.
 */
export function sourcesFor(slot: ImageSlot, photo: Photo): PictureSource[] {
  const rules: readonly Rule[] = SLOTS[slot];
  const sources: { media: string | null; image: StaticImageData; hints: string[] }[] = [];

  for (const [media, width, boxAspect] of rules) {
    const image = masterFor(photo, boxAspect);
    const hint = scale(width, image.width / image.height / boxAspect);
    const last = sources[sources.length - 1];
    if (last && last.image === image) {
      // The previous rule is no longer this group's narrowest: give it back its condition.
      last.hints[last.hints.length - 1] = `${last.media} ${last.hints[last.hints.length - 1]}`;
      last.hints.push(hint);
      last.media = media;
    } else {
      sources.push({ media, image, hints: [hint] });
    }
  }

  return sources.map(({ media, image, hints }) => ({ media, image, sizes: hints.join(", ") }));
}
