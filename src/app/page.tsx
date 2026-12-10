import { Lists } from "@/components/home/Lists";
import { LongRead } from "@/components/home/LongRead";
import { Markets } from "@/components/home/Markets";
import { Opinion } from "@/components/home/Opinion";
import { SectionBlock } from "@/components/home/SectionBlock";
import { SignOff } from "@/components/home/SignOff";
import { TopStories } from "@/components/home/TopStories";
import { MarketsStrip } from "@/components/markets/MarketsStrip";
import { getEdition } from "@/content/edition";
import styles from "./page.module.css";

/**
 * The front page, laid out the way a financial newspaper lays out its own:
 * a ruled top block (lead, rail, a row of four), the markets, opinion on its
 * tinted band, three section blocks with the long read between them, and the
 * two standing lists. Thirty-two stories, every one with a picture, and an end.
 *
 * The three section blocks deliberately take three forms (feature left,
 * feature right, a row of cards) and the two bands (paper, ink) are never
 * adjacent, so the scroll does not repeat one shape.
 */
export default async function Home() {
  const edition = await getEdition();

  return (
    <>
      <MarketsStrip instruments={edition.markets.strip} />
      <main id="main" className={styles.main}>
        <h1 className="sr-only">Kaulto: today’s front page</h1>
        <TopStories top={edition.top} />
        <Markets markets={edition.markets} />
        <Opinion stories={edition.opinion} />
        <SectionBlock
          id="companies"
          title="Companies"
          href="/companies"
          feature={edition.companies.feature}
          stories={edition.companies.list}
        />
        <SectionBlock
          id="economy"
          title="Economy"
          href="/economy"
          feature={edition.economy.feature}
          stories={edition.economy.list}
          mirror
        />
        <LongRead story={edition.longRead} />
        <SectionBlock id="technology" title="Technology" href="/technology" stories={edition.technology} />
        <Lists latest={edition.latest} mostRead={edition.mostRead} />
        <SignOff storyCount={edition.storyCount} updated={edition.updated} />
      </main>
    </>
  );
}
