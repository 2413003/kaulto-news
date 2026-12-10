import assert from "node:assert/strict";
import { test } from "node:test";
import { formatAsOf, formatSigned, quoteView } from "../src/lib/markets/format";
import { spec } from "../src/lib/markets/instruments";

const at = Date.UTC(2026, 11, 10, 16, 32);

test("an index prints its level, the move in points and the move in per cent", () => {
  const view = quoteView(spec("spx"), { id: "spx", last: 6842.31, previousClose: 6813.69, time: at });
  assert.equal(view.value, "6,842.31");
  assert.equal(view.net, "+28.62");
  assert.equal(view.change, "+0.42%");
  assert.equal(view.direction, "up");
  assert.equal(view.spoken, "S&P 500, 6,842.31, up 0.42 per cent");
});

test("a fall uses a real minus sign", () => {
  const view = quoteView(spec("ftse"), { id: "ftse", last: 9214.05, previousClose: 9230.67, time: at });
  assert.equal(view.net, "−16.62");
  assert.equal(view.change, "−0.18%");
  assert.equal(view.direction, "down");
});

test("a yield moves in basis points, not per cent", () => {
  const view = quoteView(spec("us10y"), { id: "us10y", last: 4.18, previousClose: 4.21, time: at });
  assert.equal(view.value, "4.18%");
  assert.equal(view.net, "−0.03");
  assert.equal(view.change, "−3 bp");
  assert.equal(view.spoken, "US 10-year, 4.18%, down 3 basis points");
});

test("one basis point is singular when spoken", () => {
  const view = quoteView(spec("us10y"), { id: "us10y", last: 4.19, previousClose: 4.18, time: at });
  assert.equal(view.change, "+1 bp");
  assert.equal(view.spoken, "US 10-year, 4.19%, up 1 basis point");
});

test("a currency prints four decimal places; a commodity its dollar sign", () => {
  assert.equal(quoteView(spec("eurusd"), { id: "eurusd", last: 1.16424, previousClose: 1.1628, time: at }).value, "1.1642");
  assert.equal(quoteView(spec("brent"), { id: "brent", last: 68.4, previousClose: 68.98, time: at }).value, "$68.40");
  assert.equal(quoteView(spec("gold"), { id: "gold", last: 3912.5, previousClose: 3888, time: at }).value, "$3,912.50");
});

test("a move that rounds to nothing is flat, with no sign, and the triangle agrees", () => {
  const view = quoteView(spec("spx"), { id: "spx", last: 6842.31, previousClose: 6842.3, time: at });
  assert.equal(view.change, "0.00%");
  assert.equal(view.direction, "flat");
  assert.equal(view.spoken, "S&P 500, 6,842.31, unchanged");
});

test("no quote, or a quote that makes no sense, prints a dash and no move", () => {
  for (const quote of [
    undefined,
    { id: "spx" as const, last: Number.NaN, previousClose: 6800, time: at },
    { id: "spx" as const, last: 6800, previousClose: 0, time: at },
    { id: "spx" as const, last: -1, previousClose: 6800, time: at },
  ]) {
    const view = quoteView(spec("spx"), quote);
    assert.equal(view.value, "—");
    assert.equal(view.net, "");
    assert.equal(view.change, "");
    assert.equal(view.direction, null);
    assert.equal(view.spoken, "S&P 500, no price available");
  }
});

test("signed numbers never print a negative zero", () => {
  assert.equal(formatSigned(-0.001, 2), "0.00");
  assert.equal(formatSigned(0.005, 2), "+0.01");
  assert.equal(formatSigned(-1234.5, 2), "−1,234.50");
});

test("the time is London's, with its zone, in winter and in summer", () => {
  assert.equal(formatAsOf(Date.UTC(2026, 11, 10, 16, 32), Date.UTC(2026, 11, 10, 16, 40)), "16:32 GMT");
  assert.equal(formatAsOf(Date.UTC(2026, 6, 10, 15, 32), Date.UTC(2026, 6, 10, 15, 40)), "16:32 BST");
});

test("a time from an earlier day says which day", () => {
  // Friday's New York close, read on Sunday.
  assert.equal(formatAsOf(Date.UTC(2026, 11, 4, 21, 0), Date.UTC(2026, 11, 6, 9, 0)), "21:00 GMT, Fri 4 Dec");
});
