import { describe, expect, it } from "vitest";
import {
  CAMERAS,
  RENTABLE_CAMERAS,
  getCamera,
  rateCardFor,
} from "@/data/cameras";
import type { RateCard } from "@/data/site";
import {
  daysInclusive,
  quoteForCameraDays,
  quoteForCameraRange,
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

describe("per-camera rate cards", () => {
  it("rents exactly the X-M5 and X-T30 II; AURA-X1 stays preview-only", () => {
    expect(RENTABLE_CAMERAS.map((camera) => camera.id)).toEqual([
      "xm5",
      "xt30",
    ]);
    expect(getCamera("aura-x1")?.rentable).toBe(false);
    expect(getCamera("aura-x1")?.rateCard).toBeNull();
    expect(CAMERAS.filter((camera) => camera.rentable)).toHaveLength(2);
  });

  it("quotes both rentable kits against the same standard card", () => {
    for (const camera of RENTABLE_CAMERAS) {
      expect(quoteForCameraDays(camera.id, 1).total).toBe(115);
      expect(quoteForCameraDays(camera.id, 3).total).toBe(230);
      expect(quoteForCameraDays(camera.id, 6).total).toBe(380);
      expect(
        quoteForCameraRange(camera.id, "2027-01-10", "2027-01-12")?.total,
      ).toBe(230);
    }
  });

  it("gives each kit its own rate-card object and falls back for preview rigs", () => {
    const xm5 = getCamera("xm5")!;
    const xt30 = getCamera("xt30")!;
    expect(xm5.rateCard).not.toBe(xt30.rateCard);
    expect(rateCardFor("mt-unknown")).toBe(xm5.rateCard);
    // Preview-only ids never receive a made-up rate card of their own.
    expect(rateCardFor("aura-x1")).toBe(xm5.rateCard);
  });

  it("honours a custom rate card for future per-camera divergence", () => {
    const custom: RateCard = {
      deposit: 100,
      tiers: [
        { id: "flat", index: "01", label: "Flat", minDays: 1, maxDays: null, ratePerDay: 70 },
      ],
    };
    const quote = quoteForDays(4, custom);
    expect(quote.ratePerDay).toBe(70);
    expect(quote.rentalSubtotal).toBe(280);
    expect(quote.deposit).toBe(100);
    expect(quote.total).toBe(380);
    expect(tierForDays(4, custom).index).toBe("01");
  });
});
