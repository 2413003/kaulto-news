# Kaulto

The homepage for Kaulto, a financial news, analysis and insight site.

It is a newspaper front page in the manner of the best financial sites: a centred nameplate over
a ruled row of sections, a markets ribbon, a lead picture with its headline beneath, a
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
npm test         # unit tests for the market-data layer (Node's own test runner; needs Node 22.18+)
```

Requires Node 20.9 or newer. The stack is Next.js 16 (App Router, Cache Components), React 19,
TypeScript and plain CSS Modules. There are no runtime dependencies beyond Next and React.

## How the page is put together

In page order:

| Module | What it is | Where |
| --- | --- | --- |
| Masthead | Menu and search, the nameplate, sign in and subscribe; beneath it the section row with the date | `src/components/site/Header.tsx` |
| Markets ribbon | Up to six instruments: the name over its latest figure and the day's move, and whose figures they are. Real figures, refreshed in place | `src/components/markets/MarketsStrip.tsx` |
| Top stories | The lead (picture, headline, standfirst, two related links) beside a ruled rail of four, then a row of four picture cards | `src/components/home/TopStories.tsx`, `Lead.tsx`, `CardRow.tsx` |
| Markets | The year so far (share indices, or Treasury yields where no index vendor is connected) beside the markets table, then two stories | `src/components/home/Markets.tsx`, `src/components/markets/MarketsTable.tsx` |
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
a read-out that follows the pointer, a tap or the keyboard (arrow keys move a day, Page Up and
Page Down about a month; to assistive technology it is a slider over the days), and a data table
of month-end values. It draws either kind of series the page has: share indices rebased to 100,
or yields in per cent. Both draw with the theme tokens, so they recolour in the dark theme. A
market move is always coded three ways: a triangle, a sign and a colour
(`src/components/markets/Change.tsx`). The markets table is a real table.

## Market data

The figures in the ribbon and the table, the sparklines and the chart are not written anywhere
in this repository. They are fetched on the server from the sources named in
`MARKET_DATA_PROVIDERS`, and **the page never prints a figure it was not given**: with nothing
connected there is no ribbon and the Markets section shows its stories only. Which instruments
appear follows from what is connected: an instrument no connected source can price is not on the
page at all.

### Sources

| Name | What it supplies | Key | Hosts the server must reach |
| --- | --- | --- | --- |
| `treasury` | US 2-, 10- and 30-year yields: the U.S. Treasury's daily par yield curve rates, from its own feed. One figure a day, published in the New York afternoon | none | `home.treasury.gov` |
| `ecb` | EUR/USD, EUR/GBP and EUR/JPY: the European Central Bank's euro reference rates, from its own files. One fixing a day, published about 16:00 Central European Time | none | `www.ecb.europa.eu` |
| `twelvedata` | EUR/USD, EUR/GBP, EUR/JPY, Brent and gold (both spot), through the day | `TWELVE_DATA_API_KEY` | `api.twelvedata.com` |
| `fmp` | S&P 500, FTSE 100, Stoxx 600, Nikkei 225, the same Treasury yields, the three euro pairs, Brent and gold futures | `FMP_API_KEY` | `financialmodelingprep.com` |

The two official feeds are free, need no key and may be republished with the source named, so
`MARKET_DATA_PROVIDERS=treasury,ecb` puts real figures on the page today: six rows, a ribbon and
a year-to-date chart of Treasury yields. They are end-of-day figures and the page says so: each
is printed with the day it is for, never with a time of day, and the ECB's rates are labelled as
reference rates, not market prices. The day's changes in them are this site's own arithmetic,
which the note under the table states.

The two commercial adapters were written from the vendors' documentation and have not yet been
run against a live key: treat the first run with a key as a test, and read the `[markets]` lines
in the server log. Everything said about Financial Modeling Prep in particular (symbols, which
plan includes which index, its terms) is unconfirmed.

### Settings

Set these where the site is hosted, **for the build as well as for the running server** (and in
`.env.local` for development; `.env.example` lists them). A site built without them serves a
page with no figures until its first refresh a few minutes later.

| Variable | What it does |
| --- | --- |
| `MARKET_DATA_PROVIDERS` | Sources to use, in order of preference, for example `twelvedata,treasury,ecb`. Each instrument comes from the first source that prices it; a later one stands in only when an earlier one fails, and only if it prices the same thing (spot Brent is never swapped for a Brent future). Unset: no figures. |
| `TWELVE_DATA_API_KEY`, `FMP_API_KEY` | The vendors' keys. Read on the server only, sent in a request header, never in an address and never to the browser. |
| `MARKET_DATA_REFRESH_SECONDS` | How often prices are fetched again. Default 60; between 15 and 3600. |

What a refresh costs: Twelve Data, one request carrying five symbols (five credits) per refresh,
and five more requests when the daily closes are refreshed, hourly; Financial Modeling Prep, one
request per instrument (up to eight) per refresh and as many again hourly. Neither vendor's free
plan sustains the default 60 seconds for a day: raise `MARKET_DATA_REFRESH_SECONDS` or take a
plan whose allowance covers it. The official feeds are read at most once every ten minutes
however short the interval.

`MARKET_DATA_PROVIDERS=sample` on its own prints made-up figures under a line that says so, with
the chart labelled as a sample, for working on the layout. Sample figures are never mixed with
real ones.

### Licensing: read before going live

Showing prices to the public is a licensed use. For share indices the index owners (S&P Dow
Jones Indices, FTSE Russell, STOXX, Nikkei) require a licence whether the figures are live or
delayed, which is why the financial press shows index levels at least 15 minutes delayed, from
an enterprise vendor, with the time and the source printed. No self-serve plan we could find
states that it covers public display of those index levels. Before the four index rows go live,
get these answers from the vendor in writing:

1. Are the levels the official index values, and how delayed are they?
2. Does the plan permit display on a public website, with server-side caching?
3. Which index owners' agreements does it include, and which must we sign ourselves?
4. What credit and what delay wording must be printed?
5. What is the price and the term?

Twelve Data's pricing page includes public display in its business plans for the data it has
(currencies and commodities), though its terms of use read more narrowly: confirm that in
writing too. Its credit, "Data provided by Twelve Data", is printed under the table when it is
the only source, and its name at the end of the ribbon. Financial Modeling Prep's self-serve
plans are for personal use; public display needs its enterprise agreement.

### How it works

- `src/lib/markets/providers` holds one adapter per source. An adapter turns the source's API
  into two calls: latest quotes and daily closes. To add one, write an adapter and add it to the
  list in `providers/index.ts`; nothing else changes.
- `src/lib/markets/load.ts` asks the sources and never throws. A figure that cannot be the
  instrument it is labelled as is dropped and logged, not printed: one outside the instrument's
  plausible range, a day's move of more than 35 per cent (a full percentage point for a yield),
  a time in the future, or a figure more than ten days old.
- `src/lib/markets/view.ts` and `format.ts` turn the numbers into exactly what is printed: the
  value, the move (per cent; basis points for a yield) and the note under the table. Prices
  struck during the day share one "as of", the newest, in London time with its day; a market
  that last traded on an earlier day is named with its own time; a once-a-day figure says what
  it is and which day it is for. The chart compares the share indices, each rebased to 100 at
  its last close before the period (the end of last year; in January and February, twelve months
  back), or, with no index vendor connected, shows Treasury yields in per cent. Its caption says
  which day it runs to and credits only the sources it draws from. Formatting happens once, on
  the server, so the page and a later refresh can never disagree.
- `src/lib/markets/index.ts` has the two cached entry points. `getMarketsView()` is fetched once
  per refresh interval however many people are reading; `getMarketsHistory()` (daily closes)
  hourly once every instrument's closes are in hand, and every five minutes until then. Both use
  `'use cache: remote'`, so a host with a shared cache asks each source once, not once per
  server instance. The homepage stays a static prerender: while it has readers it is rebuilt in
  the background as prices change; after an hour with none, the next reader's page waits for the
  sources, a few seconds at most.
- In the browser, `src/components/markets/MarketsLive.tsx` asks `/api/markets` for the same
  cached view about once per interval while the tab is visible, with one follow-up a few seconds
  later, and swaps the text in place. Nothing flashes or ticks. Without JavaScript the page
  keeps the figures it was served with.

If a source fails, the next that prices the same thing is asked. An instrument whose source
missed a round keeps its last good figure for up to twelve hours, named in the note with its own
time; with nothing at all to show, the ribbon and the table each give way to one line saying the
data is unavailable (an open page keeps the prices it has for twenty minutes first). That memory
lives in the server process: a long-running server has it, a serverless host that starts afresh
for each request does not, and there the page simply shows what the sources answered this time.
Problems are logged on the server with the prefix `[markets]`, each at most once an hour.

## Replacing the sample content

The stories and pictures come from `src/content`:

- `stories.ts`: the story pool (headline, standfirst, kicker, time, section, photograph).
- `photos.ts`: the photographs (file, alt text, focal point, average colour, credit).
- `edition.ts`: which story runs where, and the page's date and times. `getEdition()` is the
  function the page calls for its stories; it is cached for an hour (`'use cache'`). Point it at
  a CMS or feed and the components need no changes.
- `site.ts`: name, navigation and footer links.

All stories, bylines and story times in this repository are sample content (market figures are
not: see [Market data](#market-data)), and "The Dossier" is a working title for the long-read
franchise. Only the homepage and the photo credits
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
- Client JavaScript is limited to a few small islands: the theme switch, the menu, the sticky
  section row, the chart's read-out, and the ribbon and markets table, which re-print
  themselves when newer figures arrive.

## Credits

Photographs are from Wikimedia Commons, used under the Creative Commons and public-domain terms
listed, with the changes made to each, in [CREDITS.md](CREDITS.md) and on the site's `/credits`
page. The typeface is Sora, under the SIL Open Font License (`src/fonts/LICENSE.txt`).
