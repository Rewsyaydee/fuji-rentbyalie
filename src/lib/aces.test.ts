import { describe, expect, it } from "vitest";
import {
  acesFilmic,
  CREAM_HEX,
  CREAM_PRECOMP,
  hexToLinear,
  inverseAcesFilmic,
  linearToSrgb,
  precompensateLinear,
  type RGB,
} from "./aces";

const close = (a: RGB, b: RGB, eps = 1e-4) => {
  for (let i = 0; i < 3; i++) expect(Math.abs(a[i] - b[i])).toBeLessThan(eps);
};

describe("aces", () => {
  it("round-trips mid-tones through the inverse", () => {
    for (const c of [
      [0.18, 0.18, 0.18],
      [0.9, 0.55, 0.2],
      [0.05, 0.2, 0.4],
    ] as RGB[]) {
      close(acesFilmic(inverseAcesFilmic(c)), c, 1e-3);
    }
  });

  it("pre-compensates the cream backdrop back to #F5F0E6 after ACES", () => {
    const out = acesFilmic(CREAM_PRECOMP);
    const expected = hexToLinear(CREAM_HEX);
    for (let i = 0; i < 3; i++) {
      expect(Math.abs(out[i] - expected[i])).toBeLessThan(1e-3);
    }
  });

  it("keeps the LCD pre-compensation below the bloom threshold", () => {
    const hot = precompensateLinear([1, 1, 1]);
    expect(Math.max(...hot)).toBeLessThanOrEqual(0.99);
    // and comes back out at ~sRGB 228 rather than blowing out
    const out = linearToSrgb(acesFilmic(hot)[0]);
    expect(Math.round(out * 255)).toBeGreaterThan(220);
    expect(Math.round(out * 255)).toBeLessThan(232);
  });
});
