import { cacheLife } from "next/cache";
import { instrument, marketsAsOf, marketsChart, stripInstruments } from "./markets";
import { stories } from "./stories";

const EDITION_ZONE = "Europe/London";
/** Sample times, kept together so the page's clock readings agree (prices 16:30, edition 17:00). */
const EDITION_UPDATED = "17:00 GMT";
const NEXT_EDITION = "07:00";

/**
 * Today's edition: which story runs where. The page is finite by design, so the
 * ranking is explicit here rather than derived from a feed.
 *
 * Cached for hours, like a real edition: the date is read once per revalidation,
 * which keeps the page a static prerender.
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
    timeZone: EDITION_ZONE,
  }).format(now);
  const isoDate = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: EDITION_ZONE,
  }).format(now);

  const edition = {
    front: {
      lead: stories.leadSkyline,
      /**
       * Set the lead's headline on its photograph (tablets up). Switch off for a
       * picture that is bright or busy in its lower third, or has a face there.
       */
      leadOnPicture: true,
      seconds: [stories.centralBank, stories.chips],
      more: [stories.grid, stories.lithium, stories.glacier],
    },
    /** Each section: one wide feature and two stories whose pictures work as tall crops. */
    companies: {
      feature: stories.airliner,
      beside: [stories.oil, stories.steel],
    },
    economy: {
      feature: stories.capitol,
      beside: [stories.housing, stories.wheat],
    },
    dossier: stories.bigRead,
    technology: [stories.dataCenter, stories.robots, stories.rocket],
    opinion: [stories.opStaircase, stories.opLighthouse, stories.opLibrary, stories.opClockwork],
    markets: {
      strip: stripInstruments,
      chart: marketsChart,
      /** Two figures worth a second look, each with the story that explains it. */
      pairs: [
        { instrument: instrument("nky"), story: stories.tokyo },
        { instrument: instrument("gold"), story: stories.gold },
      ],
      asOf: marketsAsOf,
    },
  } as const;

  const storyCount =
    1 +
    edition.front.seconds.length +
    edition.front.more.length +
    1 +
    edition.companies.beside.length +
    edition.markets.pairs.length +
    1 +
    edition.economy.beside.length +
    1 +
    edition.technology.length +
    edition.opinion.length;

  return {
    ...edition,
    dateLabel,
    isoDate,
    storyCount,
    updated: EDITION_UPDATED,
    nextEdition: NEXT_EDITION,
  };
}

export type Edition = Awaited<ReturnType<typeof getEdition>>;
