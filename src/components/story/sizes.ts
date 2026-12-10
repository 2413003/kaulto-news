import type { Photo } from "@/content/types";

/**
 * How many pixels of a photograph every image slot needs. Derived from the
 * grid: 12 columns in a 1280px box (1440px on screens from 105em), margins of
 * 16/24/40px and gutters of 16/24/32px.
 *
 * Each entry is [media condition, box width, box aspect ratio]. Breakpoints are
 * in em, like the stylesheets', so they follow the reader's text size.
 *
 * Pictures are cropped with object-fit: cover, so a wide photograph in a
 * squarer box is drawn wider than the box; the width hint is scaled by that
 * overflow so the browser still picks a candidate with enough pixels.
 */
type Rule = readonly [media: string | null, width: string, boxAspect: number];

const DESKTOP_XL = "(min-width: 105em)";
const DESKTOP_WIDE = "(min-width: 85em)";
const DESKTOP = "(min-width: 75em)";
const DESKTOP_NARROW = "(min-width: 64em)";
const TABLET = "(min-width: 48em)";

const SLOTS = {
  /** The lead: 8 of 12 columns on desktop, full width on tablets, edge to edge on phones. 16:9, cropped shorter on desktop when the window is short. */
  lead: [
    [DESKTOP_XL, "950px", 16 / 9],
    [DESKTOP_WIDE, "843px", 16 / 9],
    [DESKTOP, "calc(66.7vw - 64px)", 16 / 9],
    [DESKTOP_NARROW, "calc(66.7vw - 40px)", 16 / 9],
    [TABLET, "calc(100vw - 48px)", 16 / 9],
    [null, "100vw", 16 / 9],
  ],
  /** The long read: the same box as the lead, but 4:3 on phones. */
  longRead: [
    [DESKTOP_XL, "950px", 16 / 9],
    [DESKTOP_WIDE, "843px", 16 / 9],
    [DESKTOP, "calc(66.7vw - 64px)", 16 / 9],
    [DESKTOP_NARROW, "calc(66.7vw - 40px)", 16 / 9],
    [TABLET, "100vw", 16 / 9],
    [null, "100vw", 4 / 3],
  ],
  /** A section's feature: 6 columns on desktop, full width below. 16:9. */
  feature: [
    [DESKTOP_XL, "704px", 16 / 9],
    [DESKTOP_WIDE, "624px", 16 / 9],
    [DESKTOP, "calc(50vw - 56px)", 16 / 9],
    [DESKTOP_NARROW, "calc(50vw - 36px)", 16 / 9],
    [TABLET, "calc(100vw - 48px)", 16 / 9],
    [null, "calc(100vw - 32px)", 16 / 9],
  ],
  /** The picture story at the head of the rail: 4 columns on desktop, half the page on tablets. 16:9. */
  top: [
    [DESKTOP_XL, "459px", 16 / 9],
    [DESKTOP_WIDE, "406px", 16 / 9],
    [DESKTOP, "calc(33.4vw - 48px)", 16 / 9],
    [DESKTOP_NARROW, "calc(33.4vw - 32px)", 16 / 9],
    [TABLET, "calc(50vw - 36px)", 16 / 9],
    [null, "calc(100vw - 32px)", 16 / 9],
  ],
  /** A card in a row of four: 3 columns on desktop, two across on tablets; a square thumbnail on phones. */
  card: [
    [DESKTOP_XL, "336px", 3 / 2],
    [DESKTOP_WIDE, "296px", 3 / 2],
    [DESKTOP, "calc(25vw - 44px)", 3 / 2],
    [DESKTOP_NARROW, "calc(25vw - 30px)", 3 / 2],
    [TABLET, "calc(50vw - 36px)", 3 / 2],
    [null, "80px", 1],
  ],
  /** As `card`, but the one in each row that stays a full-width picture on phones. */
  cardWide: [
    [DESKTOP_XL, "336px", 3 / 2],
    [DESKTOP_WIDE, "296px", 3 / 2],
    [DESKTOP, "calc(25vw - 44px)", 3 / 2],
    [DESKTOP_NARROW, "calc(25vw - 30px)", 3 / 2],
    [TABLET, "calc(50vw - 36px)", 3 / 2],
    [null, "calc(100vw - 32px)", 16 / 9],
  ],
  /** A card in a row of three: 4 columns on desktop, three across on tablets; a square thumbnail on phones. */
  third: [
    [DESKTOP_XL, "459px", 3 / 2],
    [DESKTOP_WIDE, "406px", 3 / 2],
    [DESKTOP, "calc(33.4vw - 48px)", 3 / 2],
    [TABLET, "calc(33.4vw - 32px)", 3 / 2],
    [null, "80px", 1],
  ],
  /** As `third`, but the one that stays a full-width picture on phones. */
  thirdWide: [
    [DESKTOP_XL, "459px", 3 / 2],
    [DESKTOP_WIDE, "406px", 3 / 2],
    [DESKTOP, "calc(33.4vw - 48px)", 3 / 2],
    [TABLET, "calc(33.4vw - 32px)", 3 / 2],
    [null, "calc(100vw - 32px)", 16 / 9],
  ],
  /** The thumbnail in a section's list: 3:2 beside the headline on desktop, a square below that. */
  row: [
    [DESKTOP, "176px", 3 / 2],
    [DESKTOP_NARROW, "144px", 3 / 2],
    [TABLET, "88px", 1],
    [null, "80px", 1],
  ],
  /** The square thumbnail in compact lists: the rail and the markets stories. */
  thumb: [
    [TABLET, "88px", 1],
    [null, "80px", 1],
  ],
  /** The small squares: beside a columnist's headline, and in Latest and Most read. */
  small: [[null, "72px", 1]],
} as const satisfies Record<string, readonly Rule[]>;

export type ImageSlot = keyof typeof SLOTS;

function scale(width: string, factor: number): string {
  if (factor <= 1.04) return width;
  const simple = /^([\d.]+)(px|vw)$/.exec(width);
  if (simple) return `${Math.ceil(Number(simple[1]) * factor)}${simple[2]}`;
  return `calc(${width.replace(/^calc/, "")} * ${factor.toFixed(2)})`;
}

/** The `sizes` attribute for a photograph in a slot, widest screens first. */
export function sizesFor(slot: ImageSlot, photo: Photo): string {
  const rules: readonly Rule[] = SLOTS[slot];
  const photoAspect = photo.image.width / photo.image.height;
  return rules
    .map(([media, width, boxAspect]) => {
      const hint = scale(width, photoAspect / boxAspect);
      return media ? `${media} ${hint}` : hint;
    })
    .join(", ");
}
