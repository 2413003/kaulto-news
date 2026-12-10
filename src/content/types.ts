import type { StaticImageData } from "next/image";

export type SectionName =
  | "Markets"
  | "Economy"
  | "Companies"
  | "Technology"
  | "Climate"
  | "World"
  | "Wealth"
  | "Opinion"
  | "Insight"
  | "The Dossier";

export type StoryKind = "news" | "analysis" | "guide" | "visual" | "longread" | "opinion";

export interface PhotoCredit {
  /** Photographer or source, as it should be credited. */
  artist: string;
  licence: string;
  licenceUrl: string;
  /** Page the photograph was sourced from. */
  source: string;
  title: string;
  /** What was changed from the original. The Creative Commons licences ask for this to be said. */
  changes: string;
}

export interface Photo {
  id: string;
  image: StaticImageData;
  /** Describes the picture itself. Cards whose headline already names the subject render alt="". */
  alt: string;
  /** Focal point as percentages from the left and top; every crop is anchored here. */
  focal: readonly [x: number, y: number];
  /** Average colour, shown in the media box until the image has loaded. */
  color: string;
  credit: PhotoCredit;
}

export interface Author {
  name: string;
  role: string;
}

export interface Story {
  id: string;
  href: string;
  section: SectionName;
  /** One short topic label shown above the headline. */
  kicker: string;
  headline: string;
  /** The standfirst: one sentence. Only the lead, the long read and feature cards show it. */
  dek: string;
  kind: StoryKind;
  /** Reading time, in minutes. */
  minutes?: number;
  /** When it was published, London time ("16:48"). Printed by the lead, the lists and the ruled rows; picture cards go without. */
  time?: string;
  author?: Author;
  photo: Photo;
}

/** A text-only link printed under the lead: more on the same subject. */
export interface RelatedLink {
  headline: string;
  href: string;
}

export interface Instrument {
  id: string;
  name: string;
  /** Formatted last value, e.g. "6,842.31" or "4.18%". */
  value: string;
  changePct: number;
  /** Printed instead of the percentage where the convention differs, e.g. "−3 bp" for a yield. */
  changeText?: string;
  /** Intraday series, oldest first, for the sparkline. */
  series: readonly number[];
}

export interface ChartSeries {
  name: string;
  values: readonly number[];
}

export interface MarketsChart {
  title: string;
  /** The takeaway, stated as a headline. */
  headline: string;
  note: string;
  labels: readonly string[];
  series: readonly ChartSeries[];
  /** Name of the series the chart draws attention to. */
  highlight: string;
}
