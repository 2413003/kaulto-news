# Kaulto

The homepage for Kaulto, a financial news, analysis and insight site.

It is a newspaper front page in the manner of the best financial sites: a centred nameplate over
a ruled row of sections, a one-line markets ribbon, a lead picture with its headline beneath, a
ruled rail of the day's other stories, then sections that each open with an ink rule. It is set
in one typeface, Sora, on a faint warm paper. The page is finite (32 stories, every one with a
picture) and nothing on it moves unless the reader moves it.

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
| Masthead | Menu and search, the nameplate, sign in and subscribe; beneath it the section row with the date | `src/components/site/Header.tsx` |
| Markets ribbon | Six instruments on one line: name, last price, the day's move | `src/components/markets/MarketsStrip.tsx` |
| Top stories | The lead (picture, headline, standfirst, two related links) beside a ruled rail of four, then a row of four picture cards | `src/components/home/TopStories.tsx`, `Lead.tsx`, `CardRow.tsx` |
| Markets | Chart of the day beside the markets table, then two stories | `src/components/home/Markets.tsx`, `src/components/markets/MarketsTable.tsx` |
| Opinion | Four columnists on a deeper paper band, each with a black-and-white picture | `src/components/home/Opinion.tsx` |
| Companies, Economy | A picture feature beside a ruled list of three; Economy is mirrored | `src/components/home/SectionBlock.tsx` |
| The Dossier | The daily long read on an ink band: picture on the left, words on the right | `src/components/home/LongRead.tsx` |
| Technology | Three picture cards | `src/components/home/SectionBlock.tsx` |
| Latest, Most read | Two ruled lists side by side: one led by clock times, one by numerals | `src/components/home/Lists.tsx` |
| Sign-off | The newsletter form, then a line that says the page has ended | `src/components/home/SignOff.tsx` |
| Footer | The nameplate, four columns of links, the legal line and the theme switch, on an ink band | `src/components/site/Footer.tsx` |

The rail, the card rows, the Markets stories and the section blocks all use one card
(`src/components/story/StoryCard.tsx`) in one of five forms: a feature, the rail's picture
story, a picture card, a row with a thumbnail, and a compact row. The lead, the long read,
Opinion and the two lists have markup of their own, built the same way. Every story has a label
line (the kicker and, where it helps, the time), a headline and a picture, and its headline link
is stretched over the whole story, so a story is one tab stop and the picture is as clickable as
the words.

### The masthead

On phones and tablets the nameplate bar stays at the top of the window. On desktop it scrolls
away and the section row sticks instead; while it is stuck it gains a small nameplate, the menu
button and Subscribe (`src/components/site/StickyBar.tsx` watches for that with an
IntersectionObserver, not a scroll listener). The menu opens from a plain button with the
platform's `commandfor` invoker, so it works before the page's script has loaded and without it.
If enlarged or widely spaced text leaves the section list too little room, the list scrolls
rather than slide under the date or Subscribe.

### The first screen

On desktop the masthead, the ribbon, the lead picture and its headline fit one screen. The lead
picture is 16:9 unless the window is short, when it gives up just enough height (never width) to
keep the headline above the fold; the rail's picture is cropped in step with it, and the
allowance is in rem, so it holds when the reader's text is larger. The lead and the rail always
end level: if the rail is the taller, the lead's related links sit at the foot of the column;
if the lead is, the rail shares the difference out as equal space around its rules.

### Phones

One column. The lead picture runs edge to edge; after it each group opens with one full-width
picture story and continues as ruled rows with a thumbnail on the right. The ribbon scrolls
sideways. On the narrowest phones the time or numeral in the two lists moves above the headline,
and if the window is under 20em wide (a phone with much larger text) the markets table and the
lists stack so nothing runs off the screen.

### Design tokens

Colour, spacing, type scale and motion live in `src/app/globals.css`. Each colour is a
`light-dark()` pair, so the dark theme, the long-read band and the footer all come from the same
tokens: a subtree switches palette by setting `color-scheme`. The interface is ink on paper with
hairline rules. There is one accent, indigo, and it has three jobs only: columnists' names, the
highlighted series in the chart, and the focus ring. Green and red are reserved for market
moves. Photographs supply every other colour.

The type roles (`.t-xl` to `.t-meta`) are all Sora, self-hosted from `src/fonts`. Hierarchy is
size first, then colour, then weight: 700 for headlines from 20px up, 600 below that, 400 for
standfirsts, 800 for the nameplate alone. Everything is sentence case; Sora has no italic, so
there is none. Figures in the ribbon, the table and the lists are tabular.

Breakpoints are in em (48, 64, 75, 85 and 105em: 768, 1024, 1200, 1360 and 1680px at the
default text size), so a reader who sets larger text gets the layout that suits it. The grid has
12 columns in a 1280px content box (1440px on the widest screens).

### Pictures

Photographs are imported statically from `src/content/photos` and described in
`src/content/photos.ts` (alt text, focal point, average colour, credit). `next/image` serves
them as AVIF or WebP at the size each layout slot needs; the slots, and the `sizes` hints
derived from the grid, are in `src/components/story/sizes.ts`. Pictures are square-cornered,
cropped around their focal point, and never carry text. The Opinion pictures are square and
were converted to black and white in the files themselves, not with a filter.

### Charts and market figures

`src/components/charts` holds a small server-rendered line chart and a sparkline. The chart has
a read-out that follows the pointer, a tap or the arrow keys (to assistive technology it is a
slider over the months), and a data table. Both draw with the theme tokens, so they recolour in
the dark theme. A market move is always coded three ways: a triangle, a sign and a colour
(`src/components/markets/Change.tsx`). The markets table is a real table.

## Replacing the sample content

Everything a reader sees comes from `src/content`:

- `stories.ts`: the story pool (headline, standfirst, kicker, time, section, photograph).
- `photos.ts`: the photographs (file, alt text, focal point, average colour, credit).
- `edition.ts`: which story runs where, and the page's date and times. `getEdition()` is the one
  function the page calls; it is cached for an hour (`'use cache'`), which keeps the homepage a
  static prerender. Point it at a CMS or feed and the components need no changes.
- `markets.ts`: instruments, the ribbon and table line-ups, and the chart of the day.
- `site.ts`: name, navigation and footer links.

All stories, bylines, times and market figures in this repository are sample content, and "The
Dossier" is a working title for the long-read franchise. Only the homepage and the photo credits
page exist so far; other links lead to a not-found page that says so. The newsletter form posts
to `src/app/newsletters/sign-up/route.ts`, which stores nothing and sends the reader to a page
saying that sign-up is not open yet: connect it to a mailing list there.

## Accessibility and performance

- WCAG 2.2 AA is the target: a skip link, landmarks and a heading per module, one tab stop per
  story, visible focus everywhere, touch targets 44px tall on phones, and text that reflows at
  320px, at 400% zoom and at twice the default text size. Where a block is mirrored, the tab
  order follows what is on screen in browsers that support `reading-flow`, and the source order
  elsewhere. The menu is a native `<dialog>`.
- Nothing on the page moves unless the reader moves it: no tickers, carousels or autoplay.
  `prefers-reduced-motion` removes the little motion there is.
- Client JavaScript is limited to five small islands: the theme switch, the menu, the sticky
  section row, the chart's read-out and the scroll-into-view helper for the ribbon on phones.

## Credits

Photographs are from Wikimedia Commons, used under the Creative Commons and public-domain terms
listed, with the changes made to each, in [CREDITS.md](CREDITS.md) and on the site's `/credits`
page. The typeface is Sora, under the SIL Open Font License (`src/fonts/LICENSE.txt`).
