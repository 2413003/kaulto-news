import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { providerSetup } from "@/lib/markets/providers";
import { fmp } from "@/lib/markets/providers/fmp";
import { twelveData } from "@/lib/markets/providers/twelvedata";

type Call = { url: URL; headers: Record<string, string> };

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.MARKET_DATA_PROVIDERS;
  delete process.env.TWELVE_DATA_API_KEY;
  delete process.env.FMP_API_KEY;
});

/** Answer every request from `reply`, and keep what was asked. */
function stubFetch(reply: (url: URL) => { status?: number; body: unknown }): Call[] {
  const calls: Call[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    calls.push({ url, headers: { ...(init?.headers as Record<string, string>) } });
    const { status = 200, body } = reply(url);
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
  return calls;
}

const signal = () => AbortSignal.timeout(1000);

// The shape of Twelve Data's documented /quote example, cut to the fields that matter.
const tdQuote = (close: string, previous: string) => ({
  symbol: "X",
  datetime: "2026-12-10",
  timestamp: 1796860800,
  last_quote_at: 1796920200,
  close,
  previous_close: previous,
  is_market_open: true,
});

test("Twelve Data: one request for all symbols, key in the header, quotes read from strings", async () => {
  const calls = stubFetch(() => ({
    body: {
      "EUR/USD": tdQuote("1.16420", "1.16280"),
      "XBR/USD": tdQuote("68.40000", "68.98000"),
      "XAU/USD": { code: 404, message: "symbol not found", status: "error" },
    },
  }));
  const quotes = await twelveData("k-123").quotes(["eurusd", "brent", "gold"], signal());

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.origin + calls[0].url.pathname, "https://api.twelvedata.com/quote");
  assert.equal(calls[0].url.searchParams.get("symbol"), "EUR/USD,XBR/USD,XAU/USD");
  assert.equal(calls[0].headers.Authorization, "apikey k-123");
  assert.ok(!calls[0].url.href.includes("k-123"), "the key never travels in the address");
  assert.deepEqual(quotes, [
    { id: "eurusd", last: 1.1642, previousClose: 1.1628, time: 1796920200000 },
    { id: "brent", last: 68.4, previousClose: 68.98, time: 1796920200000 },
  ]);
});

test("Twelve Data: a single symbol comes back as the quote itself", async () => {
  stubFetch(() => ({ body: tdQuote("3912.50", "3888.01") }));
  const quotes = await twelveData("k").quotes(["gold"], signal());
  assert.deepEqual(quotes, [{ id: "gold", last: 3912.5, previousClose: 3888.01, time: 1796920200000 }]);
});

test("Twelve Data: an error body with HTTP 200 is a failure, as is a bad status", async () => {
  stubFetch(() => ({ body: { code: 401, message: "apikey is incorrect", status: "error" } }));
  await assert.rejects(twelveData("k").quotes(["gold", "brent"], signal()), /apikey is incorrect/);
  stubFetch(() => ({ status: 429, body: {} }));
  await assert.rejects(twelveData("k").quotes(["gold"], signal()), /^Error: HTTP 429$/);
});

test("Twelve Data: daily history asks from the start date, oldest first", async () => {
  const calls = stubFetch(() => ({
    body: {
      meta: { symbol: "EUR/USD", interval: "1day" },
      values: [
        { datetime: "2026-12-08", close: "1.16100" },
        { datetime: "2026-12-09", close: "1.16280" },
      ],
      status: "ok",
    },
  }));
  const closes = await twelveData("k").history("eurusd", "2026-11-01", signal());

  assert.equal(calls[0].url.pathname, "/time_series");
  assert.equal(calls[0].url.searchParams.get("interval"), "1day");
  assert.equal(calls[0].url.searchParams.get("start_date"), "2026-11-01");
  assert.equal(calls[0].url.searchParams.get("order"), "asc");
  assert.deepEqual(closes, [
    { date: "2026-12-08", close: 1.161 },
    { date: "2026-12-09", close: 1.1628 },
  ]);
});

test("Twelve Data prices no share index", () => {
  const provider = twelveData("k");
  assert.deepEqual(
    (["spx", "ftse", "sxxp", "nky", "us10y", "eurusd", "brent", "gold"] as const).filter((id) => provider.supports(id)),
    ["eurusd", "brent", "gold"],
  );
});

const fmpQuote = (symbol: string, name: string, price: number, previousClose: number) => [
  { symbol, name, price, changePercentage: 0.42, change: 28.62, previousClose, timestamp: 1796920200 },
];

test("FMP: one request a symbol, key in the header, and the name must be the instrument's", async () => {
  const calls = stubFetch((url) => {
    const symbol = url.searchParams.get("symbol");
    if (symbol === "^GSPC") return { body: fmpQuote("^GSPC", "S&P 500", 6842.31, 6813.69) };
    // The symbol exists but is a different index: it must not be printed as the Stoxx 600.
    if (symbol === "^STOXX") return { body: fmpQuote("^STOXX", "EURO STOXX 50", 5900.1, 5880.2) };
    if (symbol === "EURUSD") return { body: [{ symbol: "EURUSD", price: 1.1642, previousClose: 1.1628, timestamp: 1796920200 }] };
    return { body: [] };
  });
  const quotes = await fmp("k-456").quotes(["spx", "sxxp", "nky", "eurusd"], signal());

  assert.equal(calls.length, 4);
  assert.ok(calls.every((call) => call.headers.apikey === "k-456" && !call.url.href.includes("k-456")));
  assert.equal(calls[0].url.href, "https://financialmodelingprep.com/stable/quote?symbol=%5EGSPC");
  assert.deepEqual(quotes, [
    { id: "spx", last: 6842.31, previousClose: 6813.69, time: 1796920200000 },
    { id: "eurusd", last: 1.1642, previousClose: 1.1628, time: 1796920200000 },
  ]);
});

test("FMP: an index that comes back without a name is not trusted", async () => {
  stubFetch(() => ({ body: [{ symbol: "^N225", price: 46380.12, previousClose: 45902.73, timestamp: 1796920200 }] }));
  await assert.rejects(fmp("k").quotes(["nky"], signal()), /not the instrument expected/);
});

test("FMP: the 10-year yield is the latest daily Treasury rate against the one before", async () => {
  const calls = stubFetch(() => ({
    body: [
      { date: "2026-12-09", year2: 3.9, year10: 4.18 },
      { date: "2026-12-08", year2: 3.92, year10: 4.21 },
      { date: "2026-12-07", year2: 3.95, year10: 4.25 },
    ],
  }));
  const quotes = await fmp("k").quotes(["us10y"], signal());

  assert.equal(calls[0].url.pathname, "/stable/treasury-rates");
  assert.deepEqual(quotes, [{ id: "us10y", last: 4.18, previousClose: 4.21, time: Date.parse("2026-12-09T21:00:00Z") }]);
});

test("FMP: when every request fails the first reason is given", async () => {
  stubFetch(() => ({ status: 401, body: {} }));
  await assert.rejects(fmp("k").quotes(["spx", "gold"], signal()), /^Error: HTTP 401$/);
});

test("FMP: daily history reads the light series, whichever way round it arrives", async () => {
  const calls = stubFetch(() => ({
    body: [
      { symbol: "^GSPC", date: "2026-12-09", price: 6813.69, volume: 1 },
      { symbol: "^GSPC", date: "2026-12-08", price: 6790.02, volume: 1 },
    ],
  }));
  const closes = await fmp("k").history("spx", "2025-12-15", signal());

  assert.equal(calls[0].url.pathname, "/stable/historical-price-eod/light");
  assert.equal(calls[0].url.searchParams.get("symbol"), "^GSPC");
  assert.equal(calls[0].url.searchParams.get("from"), "2025-12-15");
  assert.deepEqual(closes, [
    { date: "2026-12-09", close: 6813.69 },
    { date: "2026-12-08", close: 6790.02 },
  ]);
});

test("no setting means no provider and no figures", () => {
  assert.deepEqual(providerSetup(), { mode: "off", providers: [], problems: [] });
});

test("sample figures are used only when asked for alone", () => {
  process.env.MARKET_DATA_PROVIDERS = "sample";
  assert.equal(providerSetup().mode, "sample");

  process.env.MARKET_DATA_PROVIDERS = "sample, twelvedata";
  process.env.TWELVE_DATA_API_KEY = "k";
  const mixed = providerSetup();
  assert.equal(mixed.mode, "live");
  assert.deepEqual(mixed.providers.map((provider) => provider.key), ["twelvedata"]);
  assert.match(mixed.problems[0], /^sample: ignored/);
});

test("vendors are taken in the order given; one without a key, or unknown, is reported and skipped", () => {
  process.env.MARKET_DATA_PROVIDERS = "FMP, twelvedata, acme";
  process.env.FMP_API_KEY = "k";
  const setup = providerSetup();

  assert.equal(setup.mode, "live");
  assert.deepEqual(setup.providers.map((provider) => provider.key), ["fmp"]);
  assert.equal(setup.problems.length, 2);
  assert.match(setup.problems[0], /^twelvedata: its API key is not set/);
  assert.match(setup.problems[1], /^acme: not a vendor this site knows \(known: twelvedata, fmp\)/);

  delete process.env.FMP_API_KEY;
  assert.equal(providerSetup().mode, "off");
});
