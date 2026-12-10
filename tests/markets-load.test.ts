import assert from "node:assert/strict";
import { test } from "node:test";
import { chainFor, chainRefusals, loadHistories, loadQuotes, quoteProblem, sourcesOf } from "@/lib/markets/load";
import type { DailyClose, InstrumentId, MarketDataProvider, Quote } from "@/lib/markets/types";

const NOW = Date.UTC(2026, 11, 10, 16, 30);
const at = { now: NOW };

const PRICES: Record<InstrumentId, number> = {
  spx: 6800,
  ftse: 9200,
  sxxp: 570,
  nky: 46000,
  us2y: 3.5,
  us10y: 4.2,
  us30y: 4.8,
  eurusd: 1.16,
  eurgbp: 0.87,
  eurjpy: 176,
  brent: 68,
  gold: 3900,
};

function quoteOf(id: InstrumentId): Quote {
  return { id, last: PRICES[id], previousClose: PRICES[id] * 0.99, time: NOW };
}

interface FakeOptions {
  ids: InstrumentId[];
  names?: MarketDataProvider["names"];
  quotes?: MarketDataProvider["quotes"];
  history?: (id: InstrumentId, signal: AbortSignal) => Promise<DailyClose[]>;
}

function fake(key: string, { ids, names, quotes, history }: FakeOptions) {
  const calls: { quotes: InstrumentId[][]; history: InstrumentId[] } = { quotes: [], history: [] };
  const provider: MarketDataProvider = {
    key,
    source: { label: key.toUpperCase() },
    delay: {},
    names,
    supports: (id) => ids.includes(id),
    quotes: async (wanted, signal, explain) => {
      calls.quotes.push([...wanted]);
      return quotes ? quotes(wanted, signal, explain) : wanted.map(quoteOf);
    },
    history: async (id, _from, signal) => {
      calls.history.push(id);
      return history ? history(id, signal) : [{ date: "2026-12-09", close: PRICES[id] }];
    },
  };
  return { provider, calls };
}

/** A vendor that never answers: it ends only when whoever asked gives up. */
const hang = (signal: AbortSignal) =>
  new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true }));

/** The timers behind AbortSignal.timeout do not keep Node running by themselves; a server always is, a test must be kept so. */
async function awake<T>(work: () => Promise<T>): Promise<T> {
  const keep = setInterval(() => {}, 20);
  try {
    return await work();
  } finally {
    clearInterval(keep);
  }
}

const ALL: InstrumentId[] = ["spx", "ftse", "sxxp", "nky", "us10y", "eurusd", "brent", "gold"];

test("the first provider prices what it supports and the next is asked only for the rest", async () => {
  const a = fake("a", { ids: ["eurusd", "brent", "gold"] });
  const b = fake("b", { ids: ALL });
  const { quotes, priced } = await loadQuotes([a.provider, b.provider], ALL, undefined, at);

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
  const { quotes, priced } = await loadQuotes([a.provider, b.provider], ALL, (message) => messages.push(message), at);

  assert.deepEqual(quotes.map((quote) => quote.id), ["spx", "eurusd"]);
  assert.equal(priced.size, 2);
  assert.deepEqual(messages, ["a: quotes failed (spx, ftse, sxxp, nky, us10y, eurusd, brent, gold): HTTP 429"]);
});

test("whatever a provider leaves out goes to the next, and the log says why", async () => {
  const messages: string[] = [];
  const a = fake("a", {
    ids: ALL,
    quotes: async (ids, _signal, explain) => {
      explain?.("nky", "symbol not on this plan");
      return ids.filter((id) => id !== "nky" && id !== "gold").map(quoteOf);
    },
  });
  const b = fake("b", { ids: ["nky"] });
  const { priced } = await loadQuotes([a.provider, b.provider], ALL, (message) => messages.push(message), at);

  assert.deepEqual(b.calls.quotes, [["nky"]]);
  assert.equal(priced.get("nky"), b.provider);
  assert.equal(priced.has("gold"), false);
  assert.deepEqual(messages, ["a: no quote for nky: symbol not on this plan", "a: no quote for gold: not in the answer"]);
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
  const { quotes } = await loadQuotes([a.provider], ["us10y", "spx", "eurusd", "brent"], (message) => messages.push(message), at);

  assert.deepEqual(quotes.map((quote) => quote.id), ["brent"]);
  assert.deepEqual(messages, [
    "a: no quote for us10y: the one sent has a price of 98.4, outside 0.05 to 25",
    "a: no quote for spx: the one sent moves from 4100 to 6800 in a day",
    "a: no quote for eurusd: the one sent is incomplete",
  ]);
});

test("quoteProblem passes an ordinary quote", () => {
  for (const id of Object.keys(PRICES) as InstrumentId[]) assert.equal(quoteProblem(quoteOf(id), NOW), null);
});

test("a quote's time must be real: not in the future, not days old, and never invented", () => {
  const quote = (extra: Partial<Quote>): Quote => ({ id: "spx", last: 6800, previousClose: 6790, ...extra });
  const minute = 60_000;
  const day = 24 * 60 * minute;

  assert.equal(quoteProblem(quote({ time: NOW + 2 * minute }), NOW), null);
  assert.equal(quoteProblem(quote({ time: NOW + 10 * minute }), NOW), "is timed in the future");
  // Friday's close read on Tuesday after a long weekend is still the latest price; a month-old one is not.
  assert.equal(quoteProblem(quote({ time: NOW - 4 * day }), NOW), null);
  assert.equal(quoteProblem(quote({ time: NOW - 30 * day }), NOW), "is too old to print as current");
  assert.equal(quoteProblem(quote({}), NOW), "has no time");
  assert.equal(quoteProblem(quote({ time: Number.NaN }), NOW), "has no time");
  assert.equal(quoteProblem(quote({ time: 8.64e15 + 1 }), NOW), "is timed in the future");

  // A once-a-day figure has a day and no time.
  assert.equal(quoteProblem(quote({ day: "2026-12-10" }), NOW), null);
  assert.equal(quoteProblem(quote({ day: "2026-12-11" }), NOW), null);
  assert.equal(quoteProblem(quote({ day: "2026-12-12" }), NOW), "is dated 2026-12-12, which has not come yet");
  assert.equal(quoteProblem(quote({ day: "2026-11-20" }), NOW), "is dated 2026-11-20, which is too old to print as current");
  assert.equal(quoteProblem(quote({ day: "2026-02-30" }), NOW), "has no usable day");
  assert.equal(quoteProblem(quote({ day: "2026-12-10", time: NOW }), NOW), "has both a time and a day");
});

test("a yield is judged in percentage points, so a big day at a low yield is not thrown away", () => {
  const yields = (last: number, previousClose: number): Quote => ({ id: "us10y", last, previousClose, day: "2026-12-10" });
  // March 2020: the 10-year went from 0.54% to 0.76% in a day, and from 0.73% to 1.02% in another.
  assert.equal(quoteProblem(yields(0.76, 0.54), NOW), null);
  assert.equal(quoteProblem(yields(1.02, 0.73), NOW), null);
  assert.equal(quoteProblem(yields(5.6, 4.2), NOW), "moves from 4.2 to 5.6 in a day");
});

test("two vendors stand in for each other only if they price the same thing", async () => {
  const spot = fake("spot", { ids: ["brent", "gold", "eurusd"], names: { brent: "Brent spot", gold: "Gold spot" }, quotes: async () => [] });
  const futures = fake("futures", { ids: ["brent", "gold", "eurusd", "spx"], names: { brent: "Brent crude future", gold: "Gold future" } });
  const providers = [spot.provider, futures.provider];

  assert.deepEqual(chainFor("brent", providers), [spot.provider]);
  assert.deepEqual(chainFor("eurusd", providers), providers);
  assert.deepEqual(chainFor("spx", providers), [futures.provider]);
  assert.deepEqual(chainRefusals(["brent", "eurusd"], providers), [
    'futures: not used for brent: it prices "Brent crude future" and spot, asked first, prices "Brent spot"',
  ]);

  // The spot vendor answers nothing: the future is still not printed in its place.
  const { priced } = await loadQuotes(providers, ["brent", "gold", "eurusd", "spx"], undefined, at);
  assert.deepEqual([...priced.keys()].sort(), ["eurusd", "spx"]);
  assert.deepEqual(futures.calls.quotes, [["spx"], ["eurusd"]]);

  const { histories } = await loadHistories([fake("s", { ids: ["brent"], names: { brent: "Brent spot" }, history: async () => [] }).provider, futures.provider], [
    { id: "brent", from: "2026-11-01" },
  ]);
  assert.equal(histories.brent, undefined);
});

test("history comes from the first provider that has it and falls to the next on failure", async () => {
  const messages: string[] = [];
  const a = fake("a", {
    ids: ["spx", "ftse"],
    history: async (id) => (id === "ftse" ? Promise.reject(new Error("HTTP 500")) : [{ date: "2026-12-09", close: 6800 }]),
  });
  const b = fake("b", { ids: ["ftse", "nky"] });
  const { histories, suppliers, refused } = await loadHistories(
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
  assert.equal(suppliers.get("spx"), a.provider);
  assert.equal(suppliers.get("ftse"), b.provider);
  assert.equal(suppliers.get("nky"), b.provider);
  assert.equal(refused.size, 0);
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

test("what every vendor flatly refuses is marked as refused; a busy or broken vendor is not", async () => {
  const fail = (status: number) => async () => Promise.reject(new Error(`HTTP ${status}`));
  const a = fake("a", { ids: ["spx", "ftse", "nky"], history: async (id) => fail(id === "nky" ? 429 : 403)() });
  const b = fake("b", { ids: ["ftse"], history: fail(500) });
  const { refused, histories } = await loadHistories([a.provider, b.provider], [
    { id: "spx", from: "2025-12-15" },
    { id: "ftse", from: "2025-12-15" },
    { id: "nky", from: "2025-12-15" },
  ]);

  assert.deepEqual(histories, {});
  // spx: refused by its only vendor. ftse: the second vendor broke, so it may yet arrive. nky: rate-limited.
  assert.deepEqual([...refused], ["spx"]);
});

test("a vendor that hangs is waited for once; what another vendor can supply goes straight there", async () => {
  const messages: string[] = [];
  const slow = fake("slow", { ids: ["spx", "ftse", "sxxp", "nky"], history: async (_id, signal) => hang(signal) });
  const quick = fake("quick", { ids: ["spx", "ftse", "sxxp", "nky"] });
  const started = Date.now();
  const { histories, suppliers } = await awake(() =>
    loadHistories(
      [slow.provider, quick.provider],
      (["spx", "ftse", "sxxp", "nky"] as const).map((id) => ({ id, from: "2025-12-15" })),
      (message) => messages.push(message),
      { timeoutMs: 60, deadlineMs: 2000 },
    ),
  );
  const took = Date.now() - started;

  assert.deepEqual(Object.keys(histories).sort(), ["ftse", "nky", "spx", "sxxp"]);
  assert.ok([...suppliers.values()].every((provider) => provider === quick.provider));
  // One timeout was paid, not four.
  assert.deepEqual(slow.calls.history, ["spx"]);
  assert.ok(took < 400, `took ${took} ms`);
  assert.deepEqual(messages, ["slow: history for spx failed: timed out"]);
});

test("when the time allowed runs out, what was not fetched is said once, without blaming a vendor for each", async () => {
  const messages: string[] = [];
  const slow = fake("slow", { ids: ["spx", "ftse", "nky"], history: async (_id, signal) => hang(signal) });
  const { histories } = await awake(() =>
    loadHistories(
      [slow.provider],
      (["spx", "ftse", "nky"] as const).map((id) => ({ id, from: "2025-12-15" })),
      (message) => messages.push(message),
      { timeoutMs: 80, deadlineMs: 120 },
    ),
  );

  assert.deepEqual(histories, {});
  assert.equal(messages[0], "slow: history for spx failed: timed out");
  assert.equal(messages[messages.length - 1], "history not fetched in time for ftse, nky: the time allowed ran out");
  assert.equal(messages.length, 2);
});

test("quotes: a vendor that hangs is given up on, and the next is asked", async () => {
  const messages: string[] = [];
  const slow = fake("slow", { ids: ["spx", "eurusd"], quotes: async (_ids, signal) => hang(signal) });
  const quick = fake("quick", { ids: ["eurusd"] });
  const { priced } = await awake(() =>
    loadQuotes([slow.provider, quick.provider], ["spx", "eurusd"], (message) => messages.push(message), {
      now: NOW,
      limits: { timeoutMs: 50, deadlineMs: 1000 },
    }),
  );

  assert.deepEqual([...priced.keys()], ["eurusd"]);
  assert.deepEqual(messages, ["slow: quotes failed (spx, eurusd): timed out"]);
});
