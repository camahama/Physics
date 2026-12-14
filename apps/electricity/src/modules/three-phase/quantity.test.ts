import assert from "node:assert/strict";
import test from "node:test";
import { currentScale, parseLoadPower } from "./quantity.js";

test("current limits use 5 A steps through 30 A and 10 A steps above", () => {
  assert.deepEqual([0, 4.9, 5, 5.01, 10, 10.1, 15, 15.1, 25, 25.1, 30, 30.1, 35, 40, 40.1, 1000].map(currentScale), [5, 5, 5, 10, 10, 15, 15, 20, 25, 30, 30, 40, 40, 40, 50, 1000]);
});

test("manual entries accept watts, decimal commas and resistance at each load voltage", () => {
  assert.equal(parseLoadPower("500", 230), 500);
  assert.equal(parseLoadPower(" 500 W ", 230), 500);
  assert.equal(parseLoadPower("1,5 kW", 230), 1500);
  assert.equal(parseLoadPower("500 ohm", 230), 105.8);
  assert.equal(parseLoadPower("0.5 kΩ", 230), 105.8);
  assert.ok(Math.abs(parseLoadPower("500 Ω", 230 * Math.sqrt(3))! - 317.4) < 1e-10);
});

test("invalid entries are rejected", () => {
  for (const text of ["", "hello", "-10", "0 ohm", "Infinity", "500 V"]) {
    assert.equal(parseLoadPower(text, 230), null, text);
  }
  assert.equal(parseLoadPower("0 W", 230), 0);
});

test("manual powers and resistance conversions can exceed the slider limits", () => {
  assert.equal(parseLoadPower("50 kW", 230), 50000);
  assert.equal(parseLoadPower("2001 W", 230), 2001);
  assert.equal(parseLoadPower("1 ohm", 230), 52900);
});
