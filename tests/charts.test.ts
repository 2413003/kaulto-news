import assert from "node:assert/strict";
import { test } from "node:test";
import { formatValue, niceTicks, tickLabels } from "../src/lib/charts";

test("formatValue prints a fixed count of decimals and the unit", () => {
  assert.equal(formatValue(4.9312, 2, "%"), "4.93%");
  assert.equal(formatValue(104.26), "104.3");
  assert.equal(formatValue(5, 2, "%"), "5.00%");
});

test("formatValue uses a true minus sign and never prints minus zero", () => {
  assert.equal(formatValue(-0.25, 2, "%"), "−0.25%");
  assert.equal(formatValue(-0.001, 2), "0.00");
});

test("tickLabels gives every tick the same decimals", () => {
  assert.deepEqual(tickLabels([3.5, 4, 4.5, 5]), ["3.5", "4.0", "4.5", "5.0"]);
  assert.deepEqual(tickLabels([90, 100, 110]), ["90", "100", "110"]);
  assert.deepEqual(tickLabels(niceTicks(4.18, 5.31, 4)), ["4.0", "4.5", "5.0", "5.5"]);
});
