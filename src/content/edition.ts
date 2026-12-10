import { cacheLife } from "next/cache";
import { stories } from "./stories";
import type { RelatedLink } from "./types";

const EDITION_ZONE = "Europe/London";
/** A sample time: when this sample edition was last updated. */
const EDITION_UPDATED = "17:00 GMT";

/** More on the lead's subject. Text only: the lead's photograph speaks for all three. */
const leadRelated: readonly RelatedLink[] = [
  { headline: "Why the yen still sets the price of risk", href: "/markets/why-the-yen-still-sets-the-price-of-risk" },
  { headline: "In charts: where the money went, and where it is going", href: "/markets/in-charts-where-the-money-went-and-where-it-is-going" },
];

/**
 * Today's front page: which story runs where. The ranking is explicit here
 * rather than derived from a feed, the way an editor lays out a front.
 *
 * Cached for hours: the date is read once per revalidation, which keeps the
 * page a static prerender.
 */
export async function getEdition() {
  "use cache";
  cacheLife("hours");

  // The label and the machine-readable date are both London's, so they never disagree.
  const now = new Date();
  const dateLabel = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: EDITION_ZONE,
  }).format(now);
  const isoDate = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: EDITION_ZONE,
  }).format(now);

  const edition = {
    top: {
      lead: stories.leadSkyline,
      related: leadRelated,
      /** The column beside the lead: the first story runs with a large picture, the rest as a list. */
      rail: [stories.centralBank, stories.chips, stories.oil, stories.mumbai],
      /** The row under the lead. */
      row: [stories.grid, stories.lithium, stories.glacier, stories.wind],
    },
    markets: {
      /** The stories behind the day's moves. The figures beside them come from src/lib/markets, not from here. */
      stories: [stories.tokyo, stories.gold],
    },
    opinion: [stories.opStaircase, stories.opLighthouse, stories.opLibrary, stories.opClockwork],
    companies: {
      feature: stories.airliner,
      list: [stories.steel, stories.containerShip, stories.ev],
    },
    economy: {
      feature: stories.capitol,
      list: [stories.housing, stories.wheat, stories.marketProduce],
    },
    longRead: stories.dossier,
    technology: [stories.dataCenter, stories.robots, stories.rocket],
    /** Newest first. Each carries the time it was published. */
    latest: [stories.port, stories.exchange, stories.singapore, stories.cash, stories.copperMine],
    /** What readers are opening most. These already appear above. */
    mostRead: [stories.leadSkyline, stories.dossier, stories.chips, stories.housing, stories.opStaircase],
  } as const;

  const storyCount =
    1 +
    edition.top.rail.length +
    edition.top.row.length +
    edition.markets.stories.length +
    edition.opinion.length +
    1 +
    edition.companies.list.length +
    1 +
    edition.economy.list.length +
    1 +
    edition.technology.length +
    edition.latest.length;

  return {
    ...edition,
    dateLabel,
    isoDate,
    storyCount,
    updated: EDITION_UPDATED,
  };
}

export type Edition = Awaited<ReturnType<typeof getEdition>>;
