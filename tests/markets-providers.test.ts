import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { providerSetup } from "@/lib/markets/providers";
import { ecb, parseReferenceRates } from "@/lib/markets/providers/ecb";
import { fmp } from "@/lib/markets/providers/fmp";
import { shared } from "@/lib/markets/providers/http";
import { parseCurves, treasury } from "@/lib/markets/providers/treasury";
import { twelveData } from "@/lib/markets/providers/twelvedata";
import type { InstrumentId } from "@/lib/markets/types";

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
    // A string is sent as it is (the official feeds are XML); anything else as JSON.
    return typeof body === "string"
      ? new Response(body, { status, headers: { "Content-Type": "application/xml" } })
      : new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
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
  const reasons: string[] = [];
  const quotes = await twelveData("k-123").quotes(["eurusd", "brent", "gold"], signal(), (id, reason) => reasons.push(`${id}: ${reason}`));

  assert.equal(calls.length, 1);
  // What the vendor would not price is explained, for the log.
  assert.deepEqual(reasons, ["gold: symbol not found"]);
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
  // An answer that holds none of the symbols asked for is a failure, not three silent blanks.
  stubFetch(() => ({ body: { something: "else" } }));
  await assert.rejects(twelveData("k").quotes(["gold", "brent"], signal()), /none of the symbols asked for/);
});

test("Twelve Data: its oil and gold are spot prices and the rows say so; its credit is the one it asks for", () => {
  const provider = twelveData("k");
  assert.deepEqual(provider.names, { brent: "Brent spot", gold: "Gold spot" });
  assert.equal(provider.source.credit, "Data provided by Twelve Data");
});

test("a vendor's own error message never carries the key into the log", async () => {
  stubFetch(() => ({ body: { code: 401, message: "apikey secret-key-123 is incorrect", status: "error" } }));
  await assert.rejects(twelveData("secret-key-123").quotes(["gold"], signal()), (error: Error) => {
    assert.equal(error.message, "apikey [key] is incorrect");
    return true;
  });
  stubFetch(() => ({ body: { "Error Message": "Invalid API KEY secret-key-123." } }));
  await assert.rejects(fmp("secret-key-123").quotes(["spx"], signal()), (error: Error) => {
    assert.equal(error.message, "Invalid API KEY [key].");
    return true;
  });
});

test("a request that cannot be made says so in fixed words, never the runtime's own", async () => {
  globalThis.fetch = (async () => {
    throw Object.assign(new TypeError('Headers.append: "apikey secret\n" is an invalid header value.'), { cause: { code: "ERR_INVALID_CHAR" } });
  }) as typeof fetch;
  await assert.rejects(twelveData("secret").quotes(["gold"], signal()), /^Error: request failed \(ERR_INVALID_CHAR\)$/);

  globalThis.fetch = (async () => {
    throw new DOMException("The operation timed out", "TimeoutError");
  }) as typeof fetch;
  await assert.rejects(twelveData("secret").quotes(["gold"], signal()), (error: Error) => error.name === "TimeoutError");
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
    (["spx", "ftse", "sxxp", "nky", "us2y", "us10y", "us30y", "eurusd", "eurgbp", "eurjpy", "brent", "gold"] as const).filter((id) =>
      provider.supports(id),
    ),
    ["eurusd", "eurgbp", "eurjpy", "brent", "gold"],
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
  const reasons: string[] = [];
  const quotes = await fmp("k-456").quotes(["spx", "sxxp", "nky", "eurusd"], signal(), (id, reason) => reasons.push(`${id}: ${reason}`));

  assert.equal(calls.length, 4);
  assert.deepEqual(reasons, ['sxxp: ^STOXX is named "EURO STOXX 50", which is not the instrument expected', "nky: no quote for ^N225"]);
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

test("FMP: a yield is the latest daily Treasury rate against the one before, with its day and no invented time", async () => {
  const calls = stubFetch(() => ({
    body: [
      { date: "2026-12-09", year2: 3.9, year10: 4.18, year30: 4.8 },
      { date: "2026-12-08", year2: 3.92, year10: 4.21, year30: 4.82 },
      { date: "2026-12-07", year2: 3.95, year10: 4.25, year30: 4.85 },
    ],
  }));
  const provider = fmp("k");
  const quotes = await provider.quotes(["us2y", "us10y", "us30y"], signal());

  assert.equal(calls[0].url.pathname, "/stable/treasury-rates");
  assert.deepEqual(quotes, [
    { id: "us2y", last: 3.9, previousClose: 3.92, day: "2026-12-09" },
    { id: "us10y", last: 4.18, previousClose: 4.21, day: "2026-12-09" },
    { id: "us30y", last: 4.8, previousClose: 4.82, day: "2026-12-09" },
  ]);
  assert.equal(provider.daily?.yield, "Treasury daily par yields");
  assert.deepEqual(provider.names, { brent: "Brent crude future", gold: "Gold future" });
});

test("FMP: when every request fails the first reason is given", async () => {
  stubFetch(() => ({ status: 401, body: {} }));
  await assert.rejects(fmp("k").quotes(["spx", "gold"], signal()), /^Error: HTTP 401$/);
});

test("FMP: daily history is read only for a symbol that has answered to its name", async () => {
  const light = [
    { symbol: "^GSPC", date: "2026-12-09", price: 6813.69, volume: 1 },
    { symbol: "^GSPC", date: "2026-12-08", price: 6790.02, volume: 1 },
  ];
  const calls = stubFetch((url) => {
    if (url.pathname.endsWith("/quote")) {
      const symbol = url.searchParams.get("symbol");
      return { body: symbol === "^GSPC" ? fmpQuote("^GSPC", "S&P 500", 6842.31, 6813.69) : fmpQuote("^STOXX", "EURO STOXX 50", 5900.1, 5880.2) };
    }
    return { body: light };
  });
  const provider = fmp("k");
  const closes = await provider.history("spx", "2025-12-15", signal());

  // The closes carry no name, so the symbol is first checked as a quote: once.
  assert.deepEqual(calls.map((call) => call.url.pathname), ["/stable/quote", "/stable/historical-price-eod/light"]);
  assert.equal(calls[1].url.searchParams.get("symbol"), "^GSPC");
  assert.equal(calls[1].url.searchParams.get("from"), "2025-12-15");
  assert.deepEqual(closes, [
    { date: "2026-12-09", close: 6813.69 },
    { date: "2026-12-08", close: 6790.02 },
  ]);
  await provider.history("spx", "2025-12-15", signal());
  assert.equal(calls.filter((call) => call.url.pathname === "/stable/quote").length, 1);

  // A symbol that turns out to be another index has no history here either, however often it is asked.
  await assert.rejects(provider.history("sxxp", "2025-12-15", signal()), /not the instrument expected/);
  await assert.rejects(provider.history("sxxp", "2025-12-15", signal()), /did not come back under the name expected/);
  assert.equal(calls.filter((call) => call.url.pathname.endsWith("/light")).length, 2);
});

const entry = (date: string, rates: Record<string, string>) => `<entry>
<id>https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml-item?data=daily_treasury_yield_curve&amp;id=1</id>
<updated>${date}T20:47:48Z</updated>
<content type="application/xml">
<m:properties>
<d:NEW_DATE m:type="Edm.DateTime">${date}T00:00:00</d:NEW_DATE>
${Object.entries(rates)
  .map(([field, rate]) => `<d:${field} m:type="Edm.Double">${rate}</d:${field}>`)
  .join("\n")}
</m:properties>
</content>
</entry>`;
const curveFeed = (...entries: string[]) =>
  `<?xml version="1.0" encoding="utf-8" standalone="yes" ?>\n<feed xmlns="http://www.w3.org/2005/Atom">\n<title type="text">DailyTreasuryYieldCurveRateData</title>\n${entries.join("\n")}\n</feed>`;

test("Treasury: the feed's days are read in date order; a maturity that is missing is left out, not guessed", () => {
  const curves = parseCurves(
    curveFeed(
      entry("2026-12-10", { BC_2YEAR: "4.78", BC_10YEAR: "4.93", BC_30YEAR: "5.30", BC_30YEARDISPLAY: "5.30" }),
      entry("2026-12-09", { BC_2YEAR: "4.78", BC_10YEAR: "4.92" }),
    ),
  );
  assert.deepEqual(curves, [
    { date: "2026-12-09", rates: { us2y: 4.78, us10y: 4.92 } },
    { date: "2026-12-10", rates: { us2y: 4.78, us10y: 4.93, us30y: 5.3 } },
  ]);
  assert.throws(() => parseCurves("<!doctype html><title>404 Page not found</title>"), /unexpected response/);
});

test("Treasury: a yield is the latest day's rate against the one before, dated and without a time", async () => {
  const calls = stubFetch(() => ({
    body: curveFeed(
      entry("2026-12-08", { BC_2YEAR: "4.74", BC_10YEAR: "5.01", BC_30YEAR: "5.36" }),
      entry("2026-12-09", { BC_2YEAR: "4.78", BC_10YEAR: "4.92", BC_30YEAR: "5.31" }),
      entry("2026-12-10", { BC_2YEAR: "4.78", BC_10YEAR: "4.93", BC_30YEAR: "5.30" }),
    ),
  }));
  const provider = treasury();
  const quotes = await provider.quotes(["us2y", "us10y", "us30y"], signal());

  assert.deepEqual(quotes, [
    { id: "us2y", last: 4.78, previousClose: 4.78, day: "2026-12-10" },
    { id: "us10y", last: 4.93, previousClose: 4.92, day: "2026-12-10" },
    { id: "us30y", last: 5.3, previousClose: 5.31, day: "2026-12-10" },
  ]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.origin + calls[0].url.pathname, "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml");
  assert.equal(calls[0].url.searchParams.get("data"), "daily_treasury_yield_curve");
  assert.match(calls[0].url.searchParams.get("field_tdr_date_value_month") ?? "", /^\d{6}$/);

  // The feed is public and changes once a day: asked again within minutes, it is not downloaded again.
  await provider.quotes(["us10y"], signal());
  assert.equal(calls.length, 1);
  assert.deepEqual(
    (["spx", "us2y", "us10y", "us30y", "eurusd"] as const).filter((id) => provider.supports(id)),
    ["us2y", "us10y", "us30y"],
  );
});

test("Treasury: in a month's first days the month before supplies the day to compare with", async () => {
  const months: string[] = [];
  stubFetch((url) => {
    const month = url.searchParams.get("field_tdr_date_value_month") ?? "";
    months.push(month);
    // The newest month has one curve so far; an even newer one would be "not found".
    return months.length === 1
      ? { body: curveFeed(entry("2026-12-01", { BC_10YEAR: "4.95" })) }
      : { body: curveFeed(entry("2026-11-27", { BC_10YEAR: "4.94" }), entry("2026-11-30", { BC_10YEAR: "4.93" })) };
  });
  const reasons: string[] = [];
  const quotes = await treasury().quotes(["us10y", "us2y"], signal(), (id, reason) => reasons.push(`${id}: ${reason}`));

  assert.equal(months.length, 2);
  assert.ok(months[1] < months[0] || months[0].endsWith("01"));
  assert.deepEqual(quotes, [{ id: "us10y", last: 4.95, previousClose: 4.93, day: "2026-12-01" }]);
  assert.deepEqual(reasons, ["us2y: fewer than two days of rates in the feed"]);
});

test("Treasury: a month with nothing published yet is 'not found', which only means none so far", async () => {
  let asked = 0;
  stubFetch(() => {
    asked += 1;
    return asked === 1
      ? { status: 404, body: "<!doctype html>" }
      : { body: curveFeed(entry("2026-11-27", { BC_10YEAR: "4.94" }), entry("2026-11-30", { BC_10YEAR: "4.93" })) };
  });
  assert.deepEqual(await treasury().quotes(["us10y"], signal()), [{ id: "us10y", last: 4.93, previousClose: 4.94, day: "2026-11-30" }]);
});

test("Treasury: history reads each year's file from the start date on", async () => {
  const thisYear = new Date().getUTCFullYear();
  const calls = stubFetch((url) => {
    const year = url.searchParams.get("field_tdr_date_value");
    return { body: curveFeed(entry(`${year}-01-05`, { BC_10YEAR: "4.17" }), entry(`${year}-12-31`, { BC_10YEAR: "4.18" })) };
  });
  const closes = await treasury().history("us10y", `${thisYear - 1}-12-15`, signal());

  assert.deepEqual(calls.map((call) => call.url.searchParams.get("field_tdr_date_value")), [String(thisYear - 1), String(thisYear)]);
  assert.deepEqual(closes, [
    { date: `${thisYear - 1}-12-31`, close: 4.18 },
    { date: `${thisYear}-01-05`, close: 4.17 },
    { date: `${thisYear}-12-31`, close: 4.18 },
  ]);
});

const DAILY_FILE = `<?xml version="1.0" encoding="UTF-8"?>
<gesmes:Envelope xmlns:gesmes="http://www.gesmes.org/xml/2002-08-01" xmlns="http://www.ecb.int/vocabulary/2002-08-01/eurofxref">
	<gesmes:subject>Reference rates</gesmes:subject>
	<Cube>
		<Cube time='2026-12-10'>
			<Cube currency='USD' rate='1.0855'/>
			<Cube currency='JPY' rate='174.98'/>
			<Cube currency='GBP' rate='0.83418'/>
		</Cube>
	</Cube>
</gesmes:Envelope>`;
const HISTORY_FILE =
  '<?xml version="1.0" encoding="UTF-8"?><gesmes:Envelope><Cube>' +
  '<Cube time="2026-12-10"><Cube currency="USD" rate="1.0855"/><Cube currency="JPY" rate="174.98"/><Cube currency="GBP" rate="0.83418"/></Cube>' +
  '<Cube time="2026-12-09"><Cube currency="USD" rate="1.088"/><Cube currency="JPY" rate="175.38"/><Cube currency="GBP" rate="0.8339"/></Cube>' +
  '<Cube time="2026-12-08"><Cube currency="USD" rate="1.0846"/><Cube currency="JPY" rate="174.25"/></Cube>' +
  "</Cube></gesmes:Envelope>";

test("ECB: both of its files are read, single-quoted or double, oldest day first", () => {
  assert.deepEqual(parseReferenceRates(DAILY_FILE), [{ date: "2026-12-10", rates: { USD: 1.0855, JPY: 174.98, GBP: 0.83418 } }]);
  const days = parseReferenceRates(HISTORY_FILE);
  assert.deepEqual(days.map((day) => day.date), ["2026-12-08", "2026-12-09", "2026-12-10"]);
  assert.deepEqual(days[0].rates, { USD: 1.0846, JPY: 174.25 });
  assert.throws(() => parseReferenceRates("<html>Service unavailable</html>"), /unexpected response/);
});

test("ECB: a rate is the latest fixing against the one before, dated and without a time; changes are owned up to", async () => {
  const calls = stubFetch(() => ({ body: HISTORY_FILE }));
  const provider = ecb();
  const quotes = await provider.quotes(["eurusd", "eurgbp", "eurjpy"], signal());

  assert.equal(calls[0].url.href, "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml");
  assert.deepEqual(quotes, [
    { id: "eurusd", last: 1.0855, previousClose: 1.088, day: "2026-12-10" },
    { id: "eurgbp", last: 0.83418, previousClose: 0.8339, day: "2026-12-10" },
    { id: "eurjpy", last: 174.98, previousClose: 175.38, day: "2026-12-10" },
  ]);
  assert.equal(provider.daily?.fx, "ECB euro reference rates");
  assert.match(provider.caveat ?? "", /calculated by this site/);

  // Recent history comes from the same short file, already in hand; older history from the full one.
  const recent = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await provider.history("eurusd", recent, signal());
  assert.equal(calls.length, 1);
  const closes = await provider.history("eurgbp", "2020-01-01", signal());
  assert.equal(calls[1].url.href, "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.xml");
  // A day the currency has no rate for is absent, not carried over.
  assert.deepEqual(closes, [
    { date: "2026-12-09", close: 0.8339 },
    { date: "2026-12-10", close: 0.83418 },
  ]);
});

test("a shared download is fetched once for everyone who asks, survives one caller giving up, and forgets a failure", async () => {
  let loads = 0;
  let fail = false;
  const get = shared(60_000, 1000, async (key) => {
    loads += 1;
    await new Promise((resolve) => setTimeout(resolve, 30));
    if (fail) throw new Error("HTTP 503");
    return `${key}#${loads}`;
  });

  const impatient = AbortSignal.timeout(5);
  const [first, second] = await Promise.allSettled([get("a", impatient), get("a", signal())]);
  assert.equal(first.status, "rejected");
  assert.deepEqual(second, { status: "fulfilled", value: "a#1" });
  assert.equal(await get("a", signal()), "a#1");
  assert.equal(loads, 1);

  fail = true;
  await assert.rejects(get("b", signal()), /HTTP 503/);
  fail = false;
  assert.equal(await get("b", signal()), "b#3");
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
  assert.equal(setup.problems[0], "twelvedata: TWELVE_DATA_API_KEY is not set");
  assert.match(setup.problems[1], /^acme: not a vendor this site knows \(known: treasury, ecb, twelvedata, fmp\)/);

  delete process.env.FMP_API_KEY;
  assert.equal(providerSetup().mode, "off");
});

test("the official feeds need no key, and each vendor keeps one adapter for the life of the server", () => {
  process.env.MARKET_DATA_PROVIDERS = "twelvedata, treasury, ecb, treasury";
  process.env.TWELVE_DATA_API_KEY = "  k-1  ";
  const first = providerSetup();
  assert.deepEqual(first.providers.map((provider) => provider.key), ["twelvedata", "treasury", "ecb"]);
  assert.deepEqual(first.problems, []);

  const again = providerSetup();
  assert.ok(again.providers.every((provider, index) => provider === first.providers[index]));

  const shown = new Set<InstrumentId>();
  for (const id of ["us2y", "us10y", "us30y", "eurusd", "eurgbp", "eurjpy", "brent", "gold", "spx"] as const) {
    if (first.providers.some((provider) => provider.supports(id))) shown.add(id);
  }
  assert.deepEqual([...shown], ["us2y", "us10y", "us30y", "eurusd", "eurgbp", "eurjpy", "brent", "gold"]);
});

test("something that is not a key is never used, and never written to the log", () => {
  process.env.MARKET_DATA_PROVIDERS = "fmp";
  process.env.FMP_API_KEY = "abc123\nMARKET_DATA_REFRESH_SECONDS=60";
  const setup = providerSetup();

  assert.equal(setup.mode, "off");
  assert.equal(setup.problems.length, 1);
  assert.match(setup.problems[0], /^fmp: FMP_API_KEY holds something that is not an API key/);
  assert.ok(!setup.problems[0].includes("abc123"));
});
