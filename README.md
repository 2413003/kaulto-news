# Kaulto

The homepage for Kaulto, a financial news, analysis and insight site.

It is built as a finite, image-led daily edition: one lead, 22 stories, every story a picture,
and an explicit end. The structure borrows from the best financial front pages (an editor-ranked
hierarchy, a serif voice with sans-serif furniture, a markets strip, semantic colour for market
moves); the look is Kaulto's own.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build; the homepage is a static prerender
npm run start
npm run lint
```

Requires Node 20.9 or newer. The stack is Next.js 16 (App Router, Cache Components), React 19,
TypeScript and plain CSS Modules. There are no runtime dependencies beyond Next and React.

## How the page is put together

In page order:

| Module | What it is | Where |
| --- | --- | --- |
| Header | One constant-height sticky bar: menu, wordmark, six sections, search, theme, subscribe | `src/components/site/Header.tsx` |
| Markets strip | Five instruments as small pictures (value, move, trend); on wide screens, the date and story count | `src/components/markets/MarketsStrip.tsx` |
| Front | The lead with two stories beside it, then three more | `src/components/home/Front.tsx` |
| Companies, Economy | A wide feature and two tall cards at one picture height; the second module is mirrored | `src/components/home/SectionModule.tsx` |
| Markets today | Chart of the day and two figures, each above the story that explains it, on an ink band | `src/components/home/MarketsBand.tsx` |
| The Dossier | The daily long read, edge to edge, mid-page | `src/components/home/Dossier.tsx` |
| Technology | Three stories of equal weight | `src/components/home/Trio.tsx` |
| Opinion | Four columnists on a soft band: black-and-white pictures, italic headlines | `src/components/home/OpinionBand.tsx` |
| End of edition | "You're up to date.", a way back to the top and the newsletter sign-up | `src/components/home/EndOfEdition.tsx` |
| Footer | Sections, company links, the legal line | `src/components/site/Footer.tsx` |

Every story on the page is the same card (`src/components/story/StoryCard.tsx`): picture, one
kicker, headline. The headline link is stretched over the card, so each story is one tab stop
and the picture is as clickable as the words.

### The first screen

From 1024px up, the header, the markets strip and the first row of the front make exactly one
screen: the row is sized to the window (within a floor and a ceiling), and the pictures are the
part that flexes, so the fold never cuts a card.

The lead's headline is set on its photograph from tablets up. Two things switch that off and
put the words beneath the picture instead: `leadOnPicture: false` in `src/content/edition.ts`
(for a photograph that is bright or busy in its lower third), or a headline longer than 60
characters. On phones the words are always beneath.

### Phones

The lead is a full-bleed 4:5 picture. Secondary stories pair up as 4:5 picture tiles, so two
pictures share each screen; each module's main story keeps the full width. If the window is
under 20em wide (a phone with much larger text, or zoomed in), the tiles stack in one column.

### Design tokens

Colour, spacing, type scale and motion live in `src/app/globals.css`. Each colour is a
`light-dark()` pair, so the dark theme, the ink Markets band and the footer all come from the
same tokens: a subtree switches palette by setting `color-scheme`. The interface uses ink, two
greys and one accent (indigo); photographs, charts and market moves supply every other colour.

The type roles (`.t-xl` to `.t-meta`) step at two breakpoints. Headlines are Newsreader,
everything else is Public Sans; both are self-hosted from `src/fonts`.

Breakpoints are in em (48, 64, 75, 85 and 105em: 768, 1024, 1200, 1360 and 1680px at the
default text size), so a reader who sets larger text gets the layout that suits it. The grid has
12 columns in a 1280px content box (1440px on the widest screens).

### Pictures

Photographs are imported statically from `src/content/photos` and described in
`src/content/photos.ts` (alt text, focal point, average colour, credit). `next/image` serves
them as AVIF or WebP at the size each layout slot needs; the slots, and the `sizes` hints
derived from the grid, are in `src/components/story/sizes.ts`.

Most photographs have two masters: the full frame and a 4:5 crop around the focal point
(`*.portrait.jpg`). Wherever a slot is square or taller (phone tiles, the tall cards beside a
feature), the 4:5 crop is served, so no screen downloads a wide photograph to show a slice of
it. The Opinion pictures are square and were converted to black and white in the files
themselves, not with a filter.

### Charts

`src/components/charts` holds a small server-rendered line chart and a sparkline. The chart has
a read-out that follows the pointer, a tap or the arrow keys (to assistive technology it is a
slider over the months), and a data table. Both draw with the theme tokens, so they recolour in
the dark theme and inside the ink band. Market moves are always triple-coded: a triangle, a sign
and a colour.

## Replacing the sample content

Everything a reader sees comes from `src/content`:

- `stories.ts`: the story pool (headline, standfirst, kicker, section, photograph).
- `edition.ts`: which story runs where, and the edition's date and times. `getEdition()` is the
  one function the page calls; it is cached for an hour (`'use cache'`), which keeps the
  homepage a static prerender. Point it at a CMS or feed and the components need no changes.
- `markets.ts`: instruments and the chart of the day.
- `site.ts`: name, navigation and footer links.

All stories, bylines and market figures in this repository are sample content, and "The
Dossier" is a working title for the long-read franchise. Only the homepage and the photo
credits page exist so far; other links lead to a not-found page that says so. The newsletter
form posts to `src/app/newsletters/sign-up/route.ts`, which stores nothing and sends the reader
to a page saying that sign-up is not open yet: connect it to a mailing list there.

## Accessibility and performance

- WCAG 2.2 AA is the target: a skip link, landmarks and a heading per module, one tab stop per
  story, visible focus on every surface, 44px targets, and text that reflows at 320px, at 400%
  zoom and at twice the default text size. Where a module is mirrored, the tab order follows
  the pictures. The menu is a native `<dialog>`.
- Nothing on the page moves unless the reader moves it: no tickers, carousels or autoplay.
  `prefers-reduced-motion` removes the little motion there is.
- Client JavaScript is limited to four small islands: the theme toggle, the menu, the chart's
  read-out and the scroll-into-view helper for the markets strip on phones.

## Credits

Photographs are from Wikimedia Commons, used under the Creative Commons and public-domain
terms listed, with the changes made to each, in [CREDITS.md](CREDITS.md) and on the site's
`/credits` page. Fonts are Newsreader and Public Sans, both under the SIL Open Font License
(`src/fonts/LICENSE.txt`).
