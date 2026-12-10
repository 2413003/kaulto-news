import assert from "node:assert/strict";
import { test } from "node:test";
import { loadHistories, loadQuotes, quoteProblem, sourcesOf } from "@/lib/markets/load";
import type { DailyClose, InstrumentId, MarketDataProvider, Quote } from "@/lib/markets/types";

const NOW = Date.UTC(2026, 11, 10, 16, 30);

const PRICES: Record<InstrumentId, number> = {
  spx: 6800,
  ftse: 9200,
  sxxp: 570,
  nky: 46000,
  us10y: 4.2,
  eurusd: 1.16,
  brent: 68,
  gold: 3900,
};

function quoteOf(id: InstrumentId): Quote {
  return { id, last: PRICES[id], previousClose: PRICES[id] * 0.99, time: NOW };
}

interface FakeOptions {
  ids: InstrumentId[];
  quotes?: (ids: readonly InstrumentId[]) => Promise<Quote[]>;
  history?: (id: InstrumentId) => Promise<DailyClose[]>;
}

function fake(key: string, { ids, quotes, history }: FakeOptions) {
  const calls: { quotes: InstrumentId[][]; history: InstrumentId[] } = { quotes: [], history: [] };
  const provider: MarketDataProvider = {
    key,
    source: { label: key.toUpperCase() },
    delay: {},
    supports: (id) => ids.includes(id),
    quotes: async (wanted) => {
      calls.quotes.push([...wanted]);
      return quotes ? quotes(wanted) : wanted.map(quoteOf);
    },
    history: async (id) => {
      calls.history.push(id);
      return history ? history(id) : [{ date: "2026-12-09", close: PRICES[id] }];
    },
  };
  return { provider, calls };
}

const ALL: InstrumentId[] = ["spx", "ftse", "sxxp", "nky", "us10y", "eurusd", "brent", "gold"];

test("the first provider prices what it supports and the next is asked only for the rest", async () => {
  const a = fake("a", { ids: ["eurusd", "brent", "gold"] });
  const b = fake("b", { ids: ALL });
  const { quotes, priced } = await loadQuotes([a.provider, b.provider], ALL);

  assert.deepEqual(a.calls.quotes, [["eurusd", "brent", "gold"]]);
  assert.deepEqual(b.calls.quotes, [["spx", "ftse", "sxxp", "nky", "us10y"]]);
  assert.equal(quotes.length, 8);
  assert.equal(priced.get("gold"), a.provider);
  assert.equal(priced.get("spx"), b.provider);
  assert.deepEqual(sourcesOf(priced.values()).map((source) => source.label).sort(), ["A", "B"]);
});

test("a provider that fails leaves its instruments to the next, and nothing throws", async () => {
  const messages: string[] = [];
  const a = fake("a", { ids: ALL, quotes: async () => Promise.reject(new Error("HTTP 429")) });
  const b = fake("b", { ids: ["spx", "eurusd"] });
  const { quotes, priced } = await loadQuotes([a.provider, b.provider], ALL, (message) => messages.push(message));

  assert.deepEqual(quotes.map((quote) => quote.id), ["spx", "eurusd"]);
  assert.equal(priced.size, 2);
  assert.deepEqual(messages, ["a: quotes failed: HTTP 429"]);
});

test("a provider that prices only some of what it was asked leaves the rest to the next", async () => {
  const a = fake("a", { ids: ALL, quotes: async (ids) => ids.filter((id) => id !== "nky").map(quoteOf) });
  const b = fake("b", { ids: ALL });
  const { priced } = await loadQuotes([a.provider, b.provider], ALL);

  assert.deepEqual(b.calls.quotes, [["nky"]]);
  assert.equal(priced.get("nky"), b.provider);
});

test("a figure that cannot be this instrument is dropped and reported, never printed", async () => {
  const messages: string[] = [];
  const wrong: Quote[] = [
    // A bond's price under the yield's symbol.
    { id: "us10y", last: 98.4, previousClose: 98.2, time: NOW },
    // A previous close from some other instrument.
    { id: "spx", last: 6800, previousClose: 4100, time: NOW },
    { id: "eurusd", last: Number.NaN, previousClose: 1.16, time: NOW },
    // Not asked for.
    { id: "gold", last: 3900, previousClose: 3890, time: NOW },
    quoteOf("brent"),
  ];
  const a = fake("a", { ids: ["us10y", "spx", "eurusd", "brent"], quotes: async () => wrong });
  const { quotes } = await loadQuotes([a.provider], ["us10y", "spx", "eurusd", "brent"], (message) => messages.push(message));

  assert.deepEqual(quotes.map((quote) => quote.id), ["brent"]);
  assert.equal(messages.length, 3);
  assert.match(messages[0], /^a: quote for us10y price 98\.4 is outside/);
  assert.match(messages[1], /^a: quote for spx moves from 4100 to 6800 in a day/);
  assert.match(messages[2], /^a: quote for eurusd is incomplete/);
});

test("quoteProblem passes an ordinary quote", () => {
  for (const id of ALL) assert.equal(quoteProblem(quoteOf(id)), null);
});

test("history comes from the first provider that has it and falls to the next on failure", async () => {
  const messages: string[] = [];
  const a = fake("a", {
    ids: ["spx", "ftse"],
    history: async (id) => (id === "ftse" ? Promise.reject(new Error("HTTP 500")) : [{ date: "2026-12-09", close: 6800 }]),
  });
  const b = fake("b", { ids: ["ftse", "nky"] });
  const { histories, used } = await loadHistories(
    [a.provider, b.provider],
    [
      { id: "spx", from: "2025-12-15" },
      { id: "ftse", from: "2025-12-15" },
      { id: "nky", from: "2025-12-15" },
      { id: "gold", from: "2026-11-01" },
    ],
    (message) => messages.push(message),
  );

  assert.deepEqual(Object.keys(histories).sort(), ["ftse", "nky", "spx"]);
  assert.deepEqual(a.calls.history, ["spx", "ftse"]);
  assert.deepEqual(b.calls.history.sort(), ["ftse", "nky"]);
  assert.deepEqual(used, [a.provider, b.provider]);
  assert.deepEqual(messages, ["a: history for ftse failed: HTTP 500"]);
});

test("closes that cannot be this instrument are left out; with none left the instrument is absent", async () => {
  const a = fake("a", {
    ids: ["sxxp", "nky"],
    history: async (id) =>
      id === "sxxp"
        ? [
            { date: "2026-12-08", close: 5900 },
            { date: "2026-12-09", close: 571 },
          ]
        : [{ date: "2026-12-09", close: 12 }],
  });
  const { histories } = await loadHistories([a.provider], [
    { id: "sxxp", from: "2026-11-01" },
    { id: "nky", from: "2026-11-01" },
  ]);

  assert.deepEqual(histories.sxxp, [{ date: "2026-12-09", close: 571 }]);
  assert.equal(histories.nky, undefined);
});
