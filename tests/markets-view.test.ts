import assert from "node:assert/strict";
import { test } from "node:test";
import type { DailyClose, InstrumentId, Quote } from "../src/lib/markets/types";
import { buildChart, buildHistoryView, buildMarketsView, chartHistoryStart, chartPeriod, delayNote } from "../src/lib/markets/view";

const now = Date.UTC(2026, 11, 10, 16, 40);
const quote = (id: InstrumentId, last: number, previousClose: number, minutesAgo = 20): Quote => ({
  id,
  last,
  previousClose,
  time: now - minutesAgo * 60_000,
});

test("a live view carries every instrument in table order, the time of the newest price and the delay", () => {
  const view = buildMarketsView({
    status: "live",
    quotes: [quote("eurusd", 1.1642, 1.1628, 1), quote("spx", 6842.31, 6813.69, 20)],
    delays: { spx: "delayed at least 15 minutes", eurusd: null },
    sources: [{ label: "Example Data" }],
    fetchedAt: now,
    refreshSeconds: 60,
  });
  assert.deepEqual(
    view.quotes.map((item) => item.id),
    ["spx", "ftse", "sxxp", "nky", "us10y", "eurusd", "brent", "gold"],
  );
  assert.equal(view.status, "live");
  assert.equal(view.quotes[0].value, "6,842.31");
  assert.equal(view.quotes[1].value, "—");
  assert.equal(view.note, "As of 16:39 GMT. Share indices delayed at least 15 minutes.");
  assert.deepEqual(view.sources, [{ label: "Example Data" }]);
  assert.equal(view.refreshSeconds, 60);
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
  const view = buildMarketsView({
    status: "live",
    quotes: [quote("spx", Number.NaN, 6800)],
    delays: {},
    sources: [{ label: "Example Data" }],
    fetchedAt: now,
    refreshSeconds: 60,
  });
  assert.equal(view.status, "unavailable");
  assert.equal(view.note, "Market data is unavailable at the moment.");
  assert.deepEqual(view.sources, []);
  assert.equal(view.refreshSeconds, 60);
  assert.ok(view.quotes.every((item) => item.value === "—"));
});

test("with no provider the page prints dashes, never figures, and never polls", () => {
  const view = buildMarketsView({
    status: "off",
    quotes: [quote("spx", 6842.31, 6813.69)],
    delays: {},
    sources: [],
    fetchedAt: now,
    refreshSeconds: 60,
  });
  assert.equal(view.note, "Market data is not connected yet.");
  assert.ok(view.quotes.every((item) => item.value === "—" && item.direction === null));
  assert.equal(view.refreshSeconds, 0);
});

test("sample figures are labelled as sample and never polled", () => {
  const view = buildMarketsView({
    status: "sample",
    quotes: [quote("spx", 6842.31, 6813.69)],
    delays: {},
    sources: [],
    fetchedAt: now,
    refreshSeconds: 60,
  });
  assert.equal(view.note, "Sample data, not real prices.");
  assert.equal(view.quotes[0].value, "6,842.31");
  assert.equal(view.refreshSeconds, 0);
});

test("the chart is year to date from March, and the past twelve months before", () => {
  assert.deepEqual(chartPeriod("2026-12-10"), { kind: "year", year: 2026 });
  assert.deepEqual(chartPeriod("2026-03-01"), { kind: "year", year: 2026 });
  assert.deepEqual(chartPeriod("2026-02-27"), { kind: "trailing", from: "2025-02-27" });
  assert.equal(chartHistoryStart({ kind: "year", year: 2026 }), "2025-12-15");
  assert.equal(chartHistoryStart({ kind: "trailing", from: "2025-02-27" }), "2025-02-27");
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

test("each index is rebased to 100 at its own last close of the old year", () => {
  const chart = buildChart({
    histories: {
      spx: sessions("2025-12-29", 60, 5000, 10),
      // Tokyo does not trade on 31 December or 1 to 3 January.
      nky: sessions("2025-12-29", 60, 40000, -100, ["2025-12-31", "2026-01-01", "2026-01-02"]),
    },
    period: { kind: "year", year: 2026 },
    sources: [{ label: "Example Data" }],
  });
  assert.ok(chart);
  assert.equal(chart.title, "Share indices, year to date");
  assert.deepEqual(chart.series.map((line) => line.name), ["S&P 500", "Nikkei 225"]);
  // The first point is the base: both at 100, dated the later of the two base closes.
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

test("the headline says what the figures say", () => {
  const up = buildChart({
    histories: { spx: sessions("2025-12-29", 60, 5000, 10), ftse: sessions("2025-12-29", 60, 9000, 5) },
    period: { kind: "year", year: 2026 },
    sources: [],
  });
  assert.ok(up);
  assert.match(up.headline, /^S&P 500 leads the big share indices this year, up \d+\.\d%$/);
  assert.equal(up.highlight, "S&P 500");

  const mixed = buildChart({
    histories: { spx: sessions("2025-12-29", 60, 5000, 10), ftse: sessions("2025-12-29", 60, 9000, -5) },
    period: { kind: "year", year: 2026 },
    sources: [],
  });
  assert.ok(mixed);
  assert.match(mixed.headline, /^S&P 500 is up \d+\.\d% this year; FTSE 100 is down \d+\.\d%$/);

  const down = buildChart({
    histories: { spx: sessions("2025-12-29", 60, 5000, -10), ftse: sessions("2025-12-29", 60, 9000, -5) },
    period: { kind: "year", year: 2026 },
    sources: [],
  });
  assert.ok(down);
  assert.match(down.headline, /^S&P 500 has fallen furthest among the big share indices this year, down \d+\.\d%$/);
  assert.equal(down.highlight, "S&P 500");
});

test("the data table has one row for each month end and finishes on the latest close", () => {
  const chart = buildChart({
    histories: { spx: sessions("2025-12-29", 60, 5000, 10), ftse: sessions("2025-12-29", 60, 9000, 5) },
    period: { kind: "year", year: 2026 },
    sources: [],
  });
  assert.ok(chart);
  assert.deepEqual(chart.table.map((row) => row.label).slice(0, 2), ["30 Jan", "27 Feb"]);
  const last = chart.table[chart.table.length - 1];
  assert.equal(last.label, chart.labels[chart.labels.length - 1]);
  assert.deepEqual(last.values, chart.series.map((line) => line.values[line.values.length - 1]));
});

test("there is no chart without two indices and a few weeks of closes", () => {
  assert.equal(buildChart({ histories: { spx: sessions("2025-12-29", 60, 5000, 10) }, period: { kind: "year", year: 2026 }, sources: [] }), null);
  assert.equal(
    buildChart({
      histories: { spx: sessions("2025-12-29", 8, 5000, 10), ftse: sessions("2025-12-29", 8, 9000, 5) },
      period: { kind: "year", year: 2026 },
      sources: [],
    }),
    null,
  );
});

test("bad rows from a provider are dropped, not drawn", () => {
  const history = [...sessions("2025-12-29", 60, 5000, 10), { date: "not a date", close: 1 }, { date: "2026-02-02", close: Number.NaN }];
  const view = buildHistoryView({ histories: { spx: history, eurusd: sessions("2026-01-05", 40, 1.1, 0.001) }, period: { kind: "year", year: 2026 }, sources: [] });
  assert.equal(view.chart, null);
  assert.equal(view.trends.spx?.length, 22);
  assert.equal(view.trends.eurusd?.length, 22);
  assert.equal(view.trends.gold, undefined);
});

test("the base close before the year starts is labelled with its year", () => {
  const chart = buildChart({
    histories: { spx: sessions("2025-12-29", 60, 5000, 10), ftse: sessions("2025-12-29", 60, 9000, 5) },
    period: { kind: "year", year: 2026 },
    sources: [],
  });
  assert.ok(chart);
  assert.equal(chart.labels[0], "31 Dec 2025");
  assert.equal(chart.labels[1], "1 Jan");
});

test("a trailing year from 29 February starts on the 28th", () => {
  assert.deepEqual(chartPeriod("2028-02-29"), { kind: "trailing", from: "2027-02-28" });
  assert.deepEqual(chartPeriod("2027-01-15"), { kind: "trailing", from: "2026-01-15" });
  assert.deepEqual(chartPeriod("2026-12-10"), { kind: "year", year: 2026 });
});
