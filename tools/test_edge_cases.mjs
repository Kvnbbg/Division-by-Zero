/**
 * Strict edge-case tests for TDAAH metric / conversion helpers.
 * Run with: node --test tools/test_edge_cases.mjs
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";

function safeRatio(numerator, denominator, { eps = 1e-12 } = {}) {
  if (typeof numerator !== "number" || typeof denominator !== "number") {
    return { ok: false, reason: "non-numeric" };
  }
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator)) {
    return { ok: false, reason: "non-finite" };
  }
  if (Math.abs(denominator) < eps) {
    return { ok: false, reason: "division-by-zero" };
  }
  const value = numerator / denominator;
  if (!Number.isFinite(value)) {
    return { ok: false, reason: "overflow" };
  }
  return { ok: true, value };
}

function clampPhysical(value, { min, max, unit = "" } = {}) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return { ok: false, reason: "non-finite", unit };
  }
  if (min != null && value < min) {
    return { ok: false, reason: "below-min", unit, min, value };
  }
  if (max != null && value > max) {
    return { ok: false, reason: "above-max", unit, max, value };
  }
  return { ok: true, value, unit };
}

const DBAR_TO_M = 1.019716;

function dbarToDepthM(dbar) {
  if (typeof dbar !== "number" || !Number.isFinite(dbar)) {
    return { ok: false, reason: "non-finite" };
  }
  return { ok: true, value: dbar * DBAR_TO_M };
}

describe("safeRatio", () => {
  it("returns ok for normal values", () => {
    const r = safeRatio(10, 2);
    assert.equal(r.ok, true);
    assert.equal(r.value, 5);
  });
  it("rejects exact zero denominator", () => {
    assert.equal(safeRatio(10, 0).reason, "division-by-zero");
  });
  it("rejects near-zero denominator within eps", () => {
    assert.equal(safeRatio(10, 1e-15).reason, "division-by-zero");
  });
  it("rejects NaN / Infinity", () => {
    assert.equal(safeRatio(NaN, 1).ok, false);
    assert.equal(safeRatio(1, Infinity).ok, false);
  });
});

describe("clampPhysical", () => {
  it("accepts in-range pH", () => {
    assert.equal(clampPhysical(7.2, { min: 0, max: 14, unit: "pH" }).ok, true);
  });
  it("rejects pH out of range", () => {
    assert.equal(clampPhysical(-0.1, { min: 0, max: 14 }).ok, false);
    assert.equal(clampPhysical(14.1, { min: 0, max: 14 }).ok, false);
  });
});

describe("oceanographic", () => {
  it("0 dbar -> 0 m", () => {
    assert.equal(dbarToDepthM(0).value, 0);
  });
  it("1000 dbar ≈ 1019.716 m", () => {
    const r = dbarToDepthM(1000);
    assert.ok(Math.abs(r.value - 1019.716) < 1e-6);
  });
});

describe("float boundaries", () => {
  it("1e-13 is treated as zero with default eps", () => {
    assert.equal(safeRatio(1, 1e-13).ok, false);
  });
  it("1e-11 is accepted", () => {
    assert.equal(safeRatio(1, 1e-11).ok, true);
  });
});
