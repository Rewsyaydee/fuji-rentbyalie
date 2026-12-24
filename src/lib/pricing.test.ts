import { describe, expect, it } from "vitest";
import {
  daysInclusive,
  quoteForDays,
  quoteForRange,
  tierForDays,
} from "./pricing";

describe("daysInclusive", () => {
  it("counts a single day as 1", () => {
    expect(daysInclusive("2027-01-10", "2027-01-10")).toBe(1);
  });

  it("counts both start and end days", () => {
    expect(daysInclusive("2027-01-10", "2027-01-12")).toBe(3);
    expect(daysInclusive("2027-01-10", "2027-01-15")).toBe(6);
  });

  it("crosses month boundaries", () => {
    expect(daysInclusive("2027-02-27", "2027-03-02")).toBe(4);
  });

  it("returns 0 for an invalid or reversed range", () => {
    expect(daysInclusive("2027-01-12", "2027-01-10")).toBe(0);
    expect(daysInclusive("not-a-date", "2027-01-10")).toBe(0);
  });
});

describe("tierForDays", () => {
  it.each([
    [1, 65],
    [2, 65],
    [3, 60],
    [5, 60],
    [6, 55],
    [30, 55],
  ])("uses the right daily rate for %i days", (days, rate) => {
    expect(tierForDays(days).ratePerDay).toBe(rate);
  });

  it("throws for zero days", () => {
    expect(() => tierForDays(0)).toThrow(RangeError);
  });
});

describe("quoteForDays — the six required durations", () => {
  it.each([
    [1, 65, 65, 115],
    [2, 65, 130, 180],
    [3, 60, 180, 230],
    [5, 60, 300, 350],
    [6, 55, 330, 380],
    [10, 55, 550, 600],
  ])(
    "%i days → RM%i/day, subtotal RM%i, total RM%i",
    (days, rate, subtotal, total) => {
      const quote = quoteForDays(days);
      expect(quote.ratePerDay).toBe(rate);
      expect(quote.rentalSubtotal).toBe(subtotal);
      expect(quote.deposit).toBe(50);
      expect(quote.total).toBe(total);
    },
  );

  it("rejects non-integer or zero days", () => {
    expect(() => quoteForDays(0)).toThrow(RangeError);
    expect(() => quoteForDays(2.5)).toThrow(RangeError);
  });
});

describe("quoteForRange", () => {
  it("quotes an inclusive date range", () => {
    const quote = quoteForRange("2027-01-10", "2027-01-12");
    expect(quote?.days).toBe(3);
    expect(quote?.total).toBe(230);
  });

  it("returns null for a reversed range", () => {
    expect(quoteForRange("2027-01-12", "2027-01-10")).toBeNull();
  });
});
