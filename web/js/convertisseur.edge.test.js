const assert = require("node:assert/strict");
const test = require("node:test");
const TDAAH = require("./convertisseur.js");

test("converts unit identity, scales and temperature origins through the production converter", () => {
  for (const [value, src, dst, expected] of [
    [2.5, "m", "m", 2.5], [1, "km", "m", 1000], [1, "bar", "Pa", 100000],
    [0, "C", "K", 273.15], [32, "F", "C", 0], [100, "C", "F", 212]
  ]) {
    const actual = TDAAH.convert(value, src, dst);
    assert.equal(actual.unit, dst);
    assert.ok(Math.abs(actual.value - expected) < 1e-10, `${value} ${src} -> ${dst}`);
  }
});

test("rejects dimension mismatches, unsupported units, non-finite inputs and overflow", () => {
  assert.throws(() => TDAAH.convert(1, "kg", "m"), TDAAH.UnitError);
  assert.throws(() => TDAAH.convert(1, "unsupported", "m"), TDAAH.UnitError);
  assert.throws(() => TDAAH.convert(Infinity, "m", "m"), TDAAH.UnitError);
  assert.throws(() => TDAAH.convert(1e308, "km", "m"), TDAAH.ZeroDivisionMeasurementError);
});

test("a small nonzero denominator is not treated as zero", () => {
  const ratio = TDAAH.calculate("1e-13 / 1e-13");
  assert.equal(ratio.value, 1);
  assert.equal(ratio.unit, "");
});
