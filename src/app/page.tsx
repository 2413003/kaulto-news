import { Dossier } from "@/components/home/Dossier";
import { EndOfEdition } from "@/components/home/EndOfEdition";
import { Front } from "@/components/home/Front";
import { MarketsBand } from "@/components/home/MarketsBand";
import { OpinionBand } from "@/components/home/OpinionBand";
import { SectionModule } from "@/components/home/SectionModule";
import { Trio } from "@/components/home/Trio";
import { MarketsStrip } from "@/components/markets/MarketsStrip";
import { getEdition } from "@/content/edition";
import styles from "./page.module.css";

/**
 * The homepage is one finite edition: a lead, some twenty stories, every one a
 * picture, and an explicit end.
 *
 * The order is paced by picture size. The two photographs that carry their
 * headline (the lead and the long read) are several screens apart, and the three
 * bands (ink, a photograph, soft) are never adjacent, so the scroll alternates
 * between the page ground and something that interrupts it.
 */
export default async function Home() {
  const edition = await getEdition();

  return (
    <>
      <MarketsStrip instruments={edition.markets.strip} edition={edition} />
      <main id="main" className={styles.main}>
        <h1 className="sr-only">Kaulto: today’s edition</h1>
        <Front front={edition.front} />
        <SectionModule
          id="companies"
          title="Companies"
          href="/companies"
          feature={edition.companies.feature}
          beside={edition.companies.beside}
        />
        <MarketsBand markets={edition.markets} />
        <SectionModule
          id="economy"
          title="Economy"
          href="/economy"
          feature={edition.economy.feature}
          beside={edition.economy.beside}
          mirror
        />
        <Dossier story={edition.dossier} />
        <Trio id="technology" title="Technology" href="/technology" stories={edition.technology} />
        <OpinionBand stories={edition.opinion} />
        <EndOfEdition
          storyCount={edition.storyCount}
          dateLabel={edition.dateLabel}
          isoDate={edition.isoDate}
          updated={edition.updated}
          nextEdition={edition.nextEdition}
        />
      </main>
    </>
  );
}
