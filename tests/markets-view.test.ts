import assert from "node:assert/strict";
import { test } from "node:test";
import { shownInstruments } from "../src/lib/markets/instruments";
import type { DailyClose, InstrumentId, MarketDataProvider, Quote } from "../src/lib/markets/types";
import { buildChart, buildHistoryView, buildMarketsView, chartHistoryStart, chartPeriod, delayNote } from "../src/lib/markets/view";

/** Thursday 10 December 2026, 16:40 in London. */
const now = Date.UTC(2026, 11, 10, 16, 40);
const quote = (id: InstrumentId, last: number, previousClose: number, minutesAgo = 20): Quote => ({
  id,
  last,
  previousClose,
  time: now - minutesAgo * 60_000,
});

function vendor(key: string, ids: InstrumentId[], extra: Partial<MarketDataProvider> = {}): MarketDataProvider {
  return {
    key,
    source: { label: key },
    delay: {},
    supports: (id) => ids.includes(id),
    quotes: async () => [],
    history: async () => [],
    ...extra,
  };
}

const EIGHT: InstrumentId[] = ["spx", "ftse", "sxxp", "nky", "us10y", "eurusd", "brent", "gold"];
const feed = vendor("Example Data", EIGHT, { delay: { index: "delayed at least 15 minutes" } });
const shown = (ids: readonly InstrumentId[]) => shownInstruments((id) => ids.includes(id));
const pricedBy = (provider: MarketDataProvider, quotes: readonly Quote[]) => new Map(quotes.map((item) => [item.id, provider]));

function live(quotes: Quote[], provider = feed, extra: Partial<Parameters<typeof buildMarketsView>[0]> = {}) {
  return buildMarketsView({
    status: "live",
    shown: shown(EIGHT),
    quotes,
    priced: pricedBy(provider, quotes),
    fetchedAt: now,
    refreshSeconds: 60,
    ...extra,
  });
}

test("the page shows the instruments the connected vendors can price, and no others", () => {
  // Everything on offer: the table keeps eight rows and the ribbon six, one of each kind of market first.
  const everything = shownInstruments(() => true);
  assert.deepEqual(everything.table, ["spx", "ftse", "sxxp", "nky", "us10y", "eurusd", "brent", "gold"]);
  assert.deepEqual(everything.ribbon, ["spx", "ftse", "sxxp", "nky", "us10y", "eurusd"].length === 6 ? ["spx", "sxxp", "nky", "us10y", "eurusd", "brent"] : []);

  // The two official feeds alone: three Treasury yields and three euro rates, in table order.
  const official = shown(["us2y", "us10y", "us30y", "eurusd", "eurgbp", "eurjpy"]);
  assert.deepEqual(official.table, ["us2y", "us10y", "us30y", "eurusd", "eurgbp", "eurjpy"]);
  assert.deepEqual(official.ribbon, official.table);

  assert.deepEqual(shown([]).table, []);
});

test("a live view carries its rows in table order, the time of the newest price with its day, and the delay", () => {
  const view = live([quote("eurusd", 1.1642, 1.1628, 1), quote("spx", 6842.31, 6813.69, 20)]);

  assert.deepEqual(view.quotes.map((item) => item.id), EIGHT);
  assert.deepEqual(view.ribbon, ["spx", "sxxp", "nky", "us10y", "eurusd", "brent"]);
  assert.equal(view.status, "live");
  assert.equal(view.quotes[0].value, "6,842.31");
  assert.equal(view.quotes[1].value, "—");
  assert.equal(view.note, "As of 16:39 GMT, Thu 10 Dec. Share indices delayed at least 15 minutes.");
  assert.deepEqual(view.sources, [{ label: "Example Data" }]);
  assert.deepEqual(view.ribbonSources, [{ label: "Example Data" }]);
  assert.equal(view.pricedAt, now - 60_000);
  assert.equal(view.refreshSeconds, 60);
});

test("a market that last traded on an earlier day is named with its own time, not passed off under the newest", () => {
  // Monday 14 December, 07:00: currencies are trading, Tokyo has closed for the day, New York last traded on Friday.
  const monday = Date.UTC(2026, 11, 14, 7, 0);
  const friday = Date.UTC(2026, 11, 11, 21, 0);
  const quotes: Quote[] = [
    { id: "eurusd", last: 1.16, previousClose: 1.15, time: monday - 60_000 },
    { id: "nky", last: 46000, previousClose: 45900, time: Date.UTC(2026, 11, 14, 6, 0) },
    { id: "spx", last: 6800, previousClose: 6790, time: friday },
  ];
  const view = live(quotes, vendor("v", EIGHT), { fetchedAt: monday });
  assert.equal(view.note, "As of 06:59 GMT, Mon 14 Dec. S&P 500 as of 21:00 GMT, Fri 11 Dec.");

  // With every share index on the page still at Friday's close, they are named together.
  const weekend = live(
    [quotes[0], quotes[2], { id: "ftse", last: 9200, previousClose: 9180, time: Date.UTC(2026, 11, 11, 16, 35) }],
    vendor("v", EIGHT),
    { fetchedAt: monday },
  );
  assert.equal(weekend.note, "As of 06:59 GMT, Mon 14 Dec. Share indices as of 21:00 GMT, Fri 11 Dec.");
});

test("a figure published once a day says what it is and which day it is for, and is never given a time", () => {
  const treasury = vendor("treasury", ["us2y", "us10y", "us30y"], { daily: { yield: "Treasury daily par yields" } });
  const ecb = vendor("ecb", ["eurusd", "eurgbp", "eurjpy"], {
    daily: { fx: "ECB euro reference rates" },
    caveat: "Changes in the reference rates are calculated by this site.",
  });
  const quotes: Quote[] = [
    { id: "us2y", last: 4.78, previousClose: 4.78, day: "2026-12-09" },
    { id: "us10y", last: 4.93, previousClose: 4.92, day: "2026-12-09" },
    { id: "us30y", last: 5.3, previousClose: 5.31, day: "2026-12-09" },
    { id: "eurusd", last: 1.0855, previousClose: 1.088, day: "2026-12-10" },
    { id: "eurgbp", last: 0.83418, previousClose: 0.8339, day: "2026-12-10" },
    { id: "eurjpy", last: 174.98, previousClose: 175.38, day: "2026-12-10" },
  ];
  const priced = new Map<InstrumentId, MarketDataProvider>(quotes.map((item) => [item.id, item.id.startsWith("us") ? treasury : ecb]));
  const view = buildMarketsView({
    status: "live",
    shown: shown(quotes.map((item) => item.id)),
    quotes,
    priced,
    fetchedAt: now,
    refreshSeconds: 60,
  });

  assert.equal(
    view.note,
    "Bond yields: Treasury daily par yields for Wed 9 Dec. Currencies: ECB euro reference rates for Thu 10 Dec. Changes in the reference rates are calculated by this site.",
  );
  assert.deepEqual(view.sources.map((source) => source.label), ["treasury", "ecb"]);
  assert.equal(view.quotes[1].change, "+1 bp");
  assert.equal(view.quotes[3].value, "1.0855");
  assert.equal(view.pricedAt, Date.UTC(2026, 11, 10));
  // Figures that change once a day are not asked for every minute.
  assert.equal(view.refreshSeconds, 900);
});

test("daily figures beside live prices: one 'as of' for the prices, one sentence for the daily figure", () => {
  const market = vendor("market", ["eurusd", "gold"]);
  const treasury = vendor("treasury", ["us10y"], { daily: { yield: "Treasury daily par yields" } });
  const quotes: Quote[] = [quote("eurusd", 1.16, 1.15, 1), quote("gold", 3900, 3890, 2), { id: "us10y", last: 4.93, previousClose: 4.92, day: "2026-12-09" }];
  const view = buildMarketsView({
    status: "live",
    shown: shown(["us10y", "eurusd", "gold"]),
    quotes,
    priced: new Map<InstrumentId, MarketDataProvider>([
      ["eurusd", market],
      ["gold", market],
      ["us10y", treasury],
    ]),
    fetchedAt: now,
    refreshSeconds: 60,
  });
  assert.equal(view.note, "As of 16:39 GMT, Thu 10 Dec. US 10-year: Treasury daily par yields for Wed 9 Dec.");
  assert.equal(view.refreshSeconds, 60);
});

test("a vendor's clock running ahead never prints a time that has not come", () => {
  const view = live([{ id: "eurusd", last: 1.16, previousClose: 1.15, time: now + 3 * 60_000 }], vendor("v", EIGHT));
  assert.equal(view.note, "As of 16:40 GMT, Thu 10 Dec.");
  assert.equal(view.pricedAt, now);
});

test("a price kept from an earlier round is named with its own time when others are fresh", () => {
  const spot = vendor("spot", EIGHT, { names: { brent: "Brent spot" } });
  const quotes = [quote("eurusd", 1.16, 1.15, 1), quote("brent", 68.4, 68.9, 181)];
  const held = live(quotes, spot, { held: new Set<InstrumentId>(["brent"]) });
  assert.equal(held.note, "As of 16:39 GMT, Thu 10 Dec. Brent spot as of 13:39 GMT, Thu 10 Dec.");
  assert.equal(held.quotes.find((item) => item.id === "brent")?.name, "Brent spot");

  // With every price kept, the newest time is simply the time of them all.
  const allHeld = live(quotes, spot, { held: new Set<InstrumentId>(["brent", "eurusd"]) });
  assert.equal(allHeld.note, "As of 16:39 GMT, Thu 10 Dec.");
});

test("the ribbon credits only the vendors whose figures are in it", () => {
  const a = vendor("a", ["eurusd"]);
  const b = vendor("b", ["gold"]);
  const quotes = [quote("eurusd", 1.16, 1.15), quote("gold", 3900, 3890)];
  const view = buildMarketsView({
    status: "live",
    shown: { table: ["eurusd", "gold"], ribbon: ["eurusd"] },
    quotes,
    priced: new Map<InstrumentId, MarketDataProvider>([
      ["eurusd", a],
      ["gold", b],
    ]),
    fetchedAt: now,
    refreshSeconds: 60,
  });
  assert.deepEqual(view.sources.map((source) => source.label), ["a", "b"]);
  assert.deepEqual(view.ribbonSources.map((source) => source.label), ["a"]);
});

test("one delay shared by everything is said once", () => {
  assert.equal(
    delayNote([
      { kind: "index", delay: "delayed at least 15 minutes" },
      { kind: "fx", delay: "delayed at least 15 minutes" },
    ]),
    "Prices delayed at least 15 minutes.",
  );
});

test("different delays each name what they cover; real time needs no sentence", () => {
  assert.equal(
    delayNote([
      { kind: "index", delay: "delayed at least 15 minutes" },
      { kind: "yield", delay: "as of the previous close" },
      { kind: "commodity", delay: "delayed at least 15 minutes" },
      { kind: "fx", delay: null },
    ]),
    "Share indices and commodities delayed at least 15 minutes. Bond yields as of the previous close.",
  );
  assert.equal(delayNote([{ kind: "fx", delay: null }]), "");
});

test("a provider that answers with nothing usable is reported as unavailable, and asked again", () => {
  const view = live([quote("spx", Number.NaN, 6800)]);
  assert.equal(view.status, "unavailable");
  assert.equal(view.note, "Market data is unavailable at the moment.");
  assert.deepEqual(view.sources, []);
  assert.deepEqual(view.ribbonSources, []);
  assert.equal(view.refreshSeconds, 60);
  assert.equal(view.pricedAt, 0);
  assert.equal(view.quotes.length, 8);
  assert.ok(view.quotes.every((item) => item.value === "—"));
});

test("with no provider the page prints nothing at all, and looks again now and then", () => {
  const view = buildMarketsView({
    status: "off",
    shown: { table: [], ribbon: [] },
    quotes: [quote("spx", 6842.31, 6813.69)],
    priced: new Map(),
    fetchedAt: now,
    refreshSeconds: 60,
  });
  assert.equal(view.note, "Market data is not connected yet.");
  assert.deepEqual(view.quotes, []);
  assert.deepEqual(view.ribbon, []);
  assert.equal(view.refreshSeconds, 300);
});

test("sample figures are labelled as sample and never polled", () => {
  const view = buildMarketsView({
    status: "sample",
    shown: shown(EIGHT),
    quotes: [quote("spx", 6842.31, 6813.69)],
    priced: new Map(),
    fetchedAt: now,
    refreshSeconds: 60,
  });
  assert.equal(view.note, "Sample data, not real prices.");
  assert.equal(view.quotes[0].value, "6,842.31");
  assert.deepEqual(view.sources, []);
  assert.equal(view.refreshSeconds, 0);
});

test("the chart is year to date from March, and the past twelve months before", () => {
  assert.deepEqual(chartPeriod("2026-12-10"), { kind: "year", year: 2026 });
  assert.deepEqual(chartPeriod("2026-03-01"), { kind: "year", year: 2026 });
  assert.deepEqual(chartPeriod("2026-02-27"), { kind: "trailing", from: "2025-02-27" });
  assert.equal(chartHistoryStart({ kind: "year", year: 2026 }), "2025-12-15");
  // Room before the period for the close each line is measured from.
  assert.equal(chartHistoryStart({ kind: "trailing", from: "2025-02-27" }), "2025-02-11");
});

test("a trailing year from 29 February starts on the 28th", () => {
  assert.deepEqual(chartPeriod("2028-02-29"), { kind: "trailing", from: "2027-02-28" });
  assert.deepEqual(chartPeriod("2027-01-15"), { kind: "trailing", from: "2026-01-15" });
  assert.deepEqual(chartPeriod("2026-12-10"), { kind: "year", year: 2026 });
});

/** Weekday closes from `start`, rising or falling by `step` a session. */
function sessions(start: string, count: number, first: number, step: number, skip: readonly string[] = []): DailyClose[] {
  const out: DailyClose[] = [];
  const day = new Date(`${start}T00:00:00Z`);
  let close = first;
  while (out.length < count) {
    const date = day.toISOString().slice(0, 10);
    const weekday = day.getUTCDay();
    if (weekday !== 0 && weekday !== 6 && !skip.includes(date)) {
      out.push({ date, close });
      close += step;
    }
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return out;
}

const year2026 = { kind: "year", year: 2026 } as const;
const none = new Map<InstrumentId, MarketDataProvider>();

function chartOf(histories: Partial<Record<InstrumentId, DailyClose[]>>, extra: Partial<Parameters<typeof buildChart>[0]> = {}) {
  return buildChart({ histories, suppliers: none, period: year2026, shown: [], ...extra });
}

const fourUp = {
  spx: sessions("2025-12-29", 60, 5000, 10),
  ftse: sessions("2025-12-29", 60, 9000, 5),
  sxxp: sessions("2025-12-29", 60, 500, 0.2),
  nky: sessions("2025-12-29", 60, 40000, 30),
};

test("each index is rebased to 100 at its own last close of the old year", () => {
  const chart = chartOf({
    spx: sessions("2025-12-29", 60, 5000, 10),
    // Tokyo does not trade on 31 December or 1 to 3 January.
    nky: sessions("2025-12-29", 60, 40000, -100, ["2025-12-31", "2026-01-01", "2026-01-02"]),
  });
  assert.ok(chart);
  assert.equal(chart.title, "Share indices, year to date");
  assert.equal(chart.digits, 1);
  assert.equal(chart.suffix, "");
  assert.deepEqual(chart.series.map((line) => line.name), ["S&P 500", "Nikkei 225"]);
  // The first point is the base: both at 100, dated the later of the two base closes and labelled with its year.
  assert.equal(chart.labels[0], "31 Dec 2025");
  assert.deepEqual(chart.series.map((line) => line.values[0]), [100, 100]);
  // New York trades on 1 and 2 January in this fixture; Tokyo carries 100 forward until it opens.
  assert.equal(chart.labels[1], "1 Jan");
  assert.equal(chart.series[0].values[1], 100.2);
  assert.equal(chart.series[1].values[1], 100);
  assert.equal(chart.series[1].values[2], 100);
  assert.ok(chart.series[1].values[3] < 100);
  assert.equal(chart.ticks[0].label, "Jan");
  assert.equal(chart.ticks[0].at, 1);
  assert.ok(chart.series.every((line) => line.values.length === chart.labels.length));
});

test("the headline says what the figures say, and matches them", () => {
  const up = chartOf(fourUp);
  assert.ok(up);
  const spx = up.series[0].values;
  assert.equal(up.headline, `S&P 500 leads the big share indices this year, up ${(spx[spx.length - 1] - 100).toFixed(1)}%`);
  assert.equal(up.highlight, "S&P 500");

  const mixed = chartOf({ ...fourUp, ftse: sessions("2025-12-29", 60, 9000, -5) });
  assert.ok(mixed);
  assert.match(mixed.headline, /^S&P 500 is up \d+\.\d% this year; FTSE 100 is down \d+\.\d%$/);

  const down = chartOf({
    spx: sessions("2025-12-29", 60, 5000, -10),
    ftse: sessions("2025-12-29", 60, 9000, -5),
    sxxp: sessions("2025-12-29", 60, 500, -0.2),
    nky: sessions("2025-12-29", 60, 40000, -30),
  });
  assert.ok(down);
  assert.match(down.headline, /^S&P 500 has fallen furthest among the big share indices this year, down \d+\.\d%$/);
  assert.equal(down.highlight, "S&P 500");
});

test("with an index missing, the headline makes no claim about all of them", () => {
  const three = chartOf({ spx: fourUp.spx, ftse: fourUp.ftse, sxxp: fourUp.sxxp });
  assert.ok(three);
  assert.match(three.headline, /^S&P 500 is up \d+\.\d% this year; Stoxx 600 is up \d+\.\d%$/);
  assert.doesNotMatch(three.headline, /leads|furthest/);
});

test("the chart says which day it runs to, and credits only the vendors whose closes it draws", () => {
  const a = vendor("Index Vendor", ["spx", "ftse"]);
  const b = vendor("Currency Vendor", ["eurusd"]);
  const view = buildHistoryView({
    histories: { spx: fourUp.spx, ftse: fourUp.ftse, eurusd: sessions("2026-01-05", 40, 1.1, 0.001) },
    suppliers: new Map<InstrumentId, MarketDataProvider>([
      ["spx", a],
      ["ftse", a],
      ["eurusd", b],
    ]),
    period: year2026,
    shown: ["spx", "ftse", "eurusd"],
  });
  assert.ok(view.chart);
  assert.equal(view.chart.note, "Daily closes to 20 Mar, in local currency, rebased to 100 at the end of 2025. Source: Index Vendor.");
  assert.equal(view.trends.eurusd?.length, 22);
});

test("made-up figures are labelled on the chart itself", () => {
  const chart = chartOf(fourUp, { sample: true });
  assert.ok(chart);
  assert.equal(chart.title, "Share indices, year to date: sample data");
  assert.equal(chart.headline, "A sample chart: these index levels are made up");
  assert.equal(chart.note, "Sample data, not real prices. Rebased to 100 at the end of 2025.");
});

test("a line that stopped weeks ago is left out, not drawn flat to today", () => {
  const messages: string[] = [];
  const chart = chartOf({ ...fourUp, nky: sessions("2025-12-29", 40, 40000, 30) }, { report: (message) => messages.push(message) });
  assert.ok(chart);
  assert.deepEqual(chart.series.map((line) => line.name), ["S&P 500", "FTSE 100", "Stoxx 600"]);
  assert.deepEqual(messages, ["chart: nky left out: its last close is 2026-02-20, 20 sessions behind"]);

  // A market shut for a few days' holiday is only carried forward.
  const holiday = chartOf({ ...fourUp, nky: sessions("2025-12-29", 57, 40000, 30) });
  assert.equal(holiday?.series.length, 4);
});

test("a line with no close from before the period is left out: it could not be measured from the same day", () => {
  const messages: string[] = [];
  const chart = chartOf({ ...fourUp, nky: sessions("2026-01-12", 50, 40000, 30) }, { report: (message) => messages.push(message) });
  assert.ok(chart);
  assert.deepEqual(chart.series.map((line) => line.name), ["S&P 500", "FTSE 100", "Stoxx 600"]);
  assert.match(messages[0], /^chart: nky left out: no close from before the period/);
});

test("over the past twelve months each index is measured from its last close before the period, holidays or not", () => {
  const period = { kind: "trailing", from: "2026-01-19" } as const;
  const chart = chartOf(
    {
      // New York is shut on Monday 19 January (a holiday) and London is not.
      spx: sessions("2026-01-05", 200, 5000, 10, ["2026-01-19"]),
      ftse: sessions("2026-01-05", 200, 9000, 5),
    },
    { period },
  );
  assert.ok(chart);
  assert.equal(chart.title, "Share indices, past 12 months");
  // Both start at 100 on Friday 16 January, the last close before the period for each.
  assert.equal(chart.labels[0], "16 Jan 2026");
  assert.deepEqual(chart.series.map((line) => line.values[0]), [100, 100]);
  assert.equal(chart.labels[1], "19 Jan 2026");
  assert.equal(chart.series[0].values[1], 100);
  assert.ok(chart.series[1].values[1] > 100);
  assert.match(chart.note, /rebased to 100 on 16 Jan 2026\./);
  // "Jan" has only two weeks of the axis: there is room for it here, but never for two names on top of each other.
  const gaps = chart.ticks.slice(1).map((tick, index) => (tick.at - chart.ticks[index].at) / (chart.labels.length - 1));
  assert.ok(gaps.every((gap) => gap >= 0.06));
});

test("a month with only a few sessions at the start of the period gives up its name", () => {
  const chart = chartOf(
    { spx: sessions("2026-01-05", 260, 5000, 10), ftse: sessions("2026-01-05", 260, 9000, 5) },
    { period: { kind: "trailing", from: "2026-01-26" } },
  );
  assert.ok(chart);
  // One week of January is under a sixteenth of the axis: February is the first name.
  assert.equal(chart.ticks[0].label, "Feb");
});

test("the data table has one row for each month end and finishes on the latest close", () => {
  const chart = chartOf({ spx: fourUp.spx, ftse: fourUp.ftse });
  assert.ok(chart);
  assert.deepEqual(chart.table.map((row) => row.label).slice(0, 2), ["30 Jan", "27 Feb"]);
  const last = chart.table[chart.table.length - 1];
  assert.equal(last.label, chart.labels[chart.labels.length - 1]);
  assert.deepEqual(last.values, chart.series.map((line) => line.values[line.values.length - 1]));
});

test("there is no index chart without two indices and a few weeks of closes", () => {
  assert.equal(chartOf({ spx: fourUp.spx }), null);
  assert.equal(chartOf({ spx: sessions("2025-12-29", 8, 5000, 10), ftse: sessions("2025-12-29", 8, 9000, 5) }), null);
});

test("without share indices the chart is Treasury yields, in per cent and not rebased", () => {
  const treasury = vendor("U.S. Department of the Treasury", ["us2y", "us10y", "us30y"], { daily: { yield: "Treasury daily par yields" } });
  const histories = {
    us2y: sessions("2025-12-29", 60, 3.47, 0.01),
    us10y: sessions("2025-12-29", 60, 4.18, 0.0125),
    us30y: sessions("2025-12-29", 60, 4.84, 0.005),
  };
  const chart = chartOf(histories, { suppliers: new Map(Object.keys(histories).map((id) => [id as InstrumentId, treasury])) });
  assert.ok(chart);
  assert.equal(chart.title, "US Treasury yields, year to date");
  assert.equal(chart.digits, 2);
  assert.equal(chart.suffix, "%");
  assert.equal(chart.highlight, "US 10-year");
  assert.deepEqual(chart.series.map((line) => line.name), ["US 2-year", "US 10-year", "US 30-year"]);
  // The first point is the last close of the old year, as published: nothing is rebased.
  assert.equal(chart.labels[0], "31 Dec 2025");
  assert.deepEqual(chart.series.map((line) => line.values[0]), [3.49, 4.21, 4.85]);
  const ten = chart.series[1].values;
  const rise = (ten[ten.length - 1] - ten[0]).toFixed(2);
  assert.equal(chart.headline, `The US 10-year Treasury yield has risen ${rise} percentage points this year, to ${ten[ten.length - 1].toFixed(2)}%`);
  assert.equal(chart.note, "Treasury daily par yields to 20 Mar, in per cent. Source: U.S. Department of the Treasury.");

  const flat = chartOf({ us10y: sessions("2025-12-29", 60, 4.18, 0) });
  assert.equal(flat?.headline, "The US 10-year Treasury yield is where it began the year, at 4.18%");
  const fallen = chartOf({ us10y: sessions("2025-12-29", 60, 4.18, -0.01) });
  assert.match(fallen?.headline ?? "", /^The US 10-year Treasury yield has fallen 0\.\d\d percentage points this year, to 3\.\d\d%$/);
});

test("bad rows from a provider are dropped, not drawn; only rows on the page get a sparkline", () => {
  const history = [...sessions("2025-12-29", 60, 5000, 10), { date: "not a date", close: 1 }, { date: "2026-02-02", close: Number.NaN }];
  const view = buildHistoryView({
    histories: { spx: history, eurusd: sessions("2026-01-05", 40, 1.1, 0.001), gold: sessions("2026-01-05", 40, 3900, 1) },
    suppliers: none,
    period: year2026,
    shown: ["spx", "eurusd", "brent"],
  });
  assert.equal(view.chart, null);
  assert.equal(view.trends.spx?.length, 22);
  assert.equal(view.trends.eurusd?.length, 22);
  assert.equal(view.trends.brent, undefined);
  assert.equal(view.trends.gold, undefined);
});
