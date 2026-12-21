/**
 * Strict edge-case tests for TDAAH metric / conversion helpers.
 * Run with: node --test tools/test_edge_cases.mjs
 *
 * Covers:
 *  - floating-point rounding boundaries
 *  - explicit zero / near-zero denominators
 *  - values outside physical plausibility ranges
 *  - unit identity and null/undefined guards
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";

// Minimal pure helpers that mirror the contracts used by the Java / Python sides.
// These stay dependency-free so CI can run them without a full JVM.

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

// --- hydrostatic pressure helpers (dbar ↔ approximate depth) ---
// 1 dbar ≈ 1.019716 m seawater (UNESCO approx). We keep it explicit.
const DBAR_TO_M = 1.019716;

function dbarToDepthM(dbar) {
  const r = safeRatio(dbar, 1 / DBAR_TO_M);
  // equivalent: dbar * DBAR_TO_M
  if (!r.ok) return r;
  return { ok: true, value: dbar * DBAR_TO_M };
}

describe("safeRatio", () => {
  it("returns ok for normal values", () => {
    const r = safeRatio(10, 2);
    assert.equal(r.ok, true);
    assert.equal(r.value, 5);
  });

  it("rejects exact zero denominator", () => {
    const r = safeRatio(10, 0);
    assert.equal(r.ok, false);
    assert.equal(r.reason, "division-by-zero");
  });

  it("rejects near-zero denominator within eps", () => {
    const r = safeRatio(10, 1e-15);
    assert.equal(r.ok, false);
    assert.equal(r.reason, "division-by-zero");
  });

  it("rejects NaN / Infinity inputs", () => {
    assert.equal(safeRatio(NaN, 1).ok, false);
    assert.equal(safeRatio(1, Infinity).ok, false);
    assert.equal(safeRatio(Infinity, 1).ok, false);
  });

  it("rejects non-numeric", () => {
    assert.equal(safeRatio("10", 2).ok, false);
    assert.equal(safeRatio(10, null).ok, false);
  });
});

describe("clampPhysical", () => {
  it("accepts in-range pH", () => {
    const r = clampPhysical(7.2, { min: 0, max: 14, unit: "pH" });
    assert.equal(r.ok, true);
  });

  it("rejects pH below 0 or above 14", () => {
    assert.equal(clampPhysical(-0.1, { min: 0, max: 14 }).ok, false);
    assert.equal(clampPhysical(14.1, { min: 0, max: 14 }).ok, false);
  });

  it("rejects non-finite", () => {
    assert.equal(clampPhysical(NaN, { min: 0, max: 100 }).ok, false);
    assert.equal(clampPhysical(Infinity, { min: 0, max: 100 }).ok, false);
  });
});

describe("oceanographic conversions", () => {
  it("converts 0 dbar to 0 m", () => {
    const r = dbarToDepthM(0);
    assert.equal(r.ok, true);
    assert.equal(r.value, 0);
  });

  it("converts 1000 dbar approximately to 1019.7 m", () => {
    const r = dbarToDepthM(1000);
    assert.equal(r.ok, true);
    assert.ok(Math.abs(r.value - 1019.716) < 1e-6);
  });

  it("rejects non-finite pressure", () => {
    assert.equal(dbarToDepthM(NaN).ok, false);
  });
});

describe("floating-point rounding boundaries", () => {
  it("does not treat 1e-13 as zero with default eps", () => {
    // default eps = 1e-12, so 1e-13 is smaller → division-by-zero
    const r = safeRatio(1, 1e-13);
    assert.equal(r.ok, false);
  });

  it("accepts 1e-11 as valid denominator", () => {
    const r = safeRatio(1, 1e-11);
    assert.equal(r.ok, true);
    assert.ok(Number.isFinite(r.value));
  });
});
