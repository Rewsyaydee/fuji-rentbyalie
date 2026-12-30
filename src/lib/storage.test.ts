import { describe, expect, it } from "vitest";
import {
  bagItemId,
  bagTotals,
  findBagOverlap,
  parseBag,
  rangesOverlap,
  serializeBag,
  type BagItem,
} from "./storage";

const item: BagItem = {
  id: "xm5-2027-01-10",
  cameraId: "xm5",
  cameraName: "Fujifilm X-M5 Kit",
  start: "2027-01-10",
  end: "2027-01-12",
  days: 3,
  ratePerDay: 60,
  rentalSubtotal: 180,
  deposit: 50,
  total: 230,
  logistics: "pickup",
  logisticsLabel: "Self-Pickup (Bandar Bukit Puchong 2)",
};

describe("parseBag / serializeBag", () => {
  it("round-trips a bag item", () => {
    expect(parseBag(serializeBag([item]))).toEqual([item]);
  });

  it("returns an empty bag for null, bad JSON or a non-array", () => {
    expect(parseBag(null)).toEqual([]);
    expect(parseBag("not json")).toEqual([]);
    expect(parseBag(JSON.stringify({ items: [] }))).toEqual([]);
  });

  it("drops malformed entries", () => {
    const raw = JSON.stringify([item, { ...item, days: "3" }, null, 42]);
    expect(parseBag(raw)).toEqual([item]);
  });
});

describe("bagTotals", () => {
  it("adds subtotal, deposit and total", () => {
    expect(bagTotals([item, { ...item, id: "second" }])).toEqual({
      rentalSubtotal: 360,
      deposit: 100,
      total: 460,
    });
  });

  it("returns zeros for an empty bag", () => {
    expect(bagTotals([])).toEqual({ rentalSubtotal: 0, deposit: 0, total: 0 });
  });
});

describe("bagItemId", () => {
  it("builds a stable id from camera and inclusive dates", () => {
    expect(bagItemId("xm5", "2027-01-10", "2027-01-12")).toBe(
      "xm5-2027-01-10-2027-01-12",
    );
    expect(bagItemId("xt30", "2027-01-10", "2027-01-12")).not.toBe(
      bagItemId("xm5", "2027-01-10", "2027-01-12"),
    );
  });
});

describe("rangesOverlap", () => {
  it("treats inclusive endpoints as overlapping", () => {
    expect(
      rangesOverlap(
        { start: "2027-01-10", end: "2027-01-12" },
        { start: "2027-01-12", end: "2027-01-14" },
      ),
    ).toBe(true);
  });

  it("detects containment and partial overlap in both directions", () => {
    expect(
      rangesOverlap(
        { start: "2027-01-10", end: "2027-01-20" },
        { start: "2027-01-12", end: "2027-01-14" },
      ),
    ).toBe(true);
    expect(
      rangesOverlap(
        { start: "2027-01-12", end: "2027-01-14" },
        { start: "2027-01-10", end: "2027-01-20" },
      ),
    ).toBe(true);
  });

  it("returns false for adjacent or disjoint ranges", () => {
    expect(
      rangesOverlap(
        { start: "2027-01-10", end: "2027-01-12" },
        { start: "2027-01-13", end: "2027-01-14" },
      ),
    ).toBe(false);
    expect(
      rangesOverlap(
        { start: "2027-01-10", end: "2027-01-12" },
        { start: "2027-01-20", end: "2027-01-22" },
      ),
    ).toBe(false);
  });
});

describe("findBagOverlap", () => {
  const xt30: BagItem = {
    ...item,
    id: bagItemId("xt30", "2027-01-11", "2027-01-13"),
    cameraId: "xt30",
    cameraName: "Fujifilm X-T30 II Kit",
    start: "2027-01-11",
    end: "2027-01-13",
  };

  it("blocks overlapping dates across different camera kits", () => {
    const clash = findBagOverlap([item], {
      id: bagItemId("xt30", "2027-01-11", "2027-01-13"),
      start: "2027-01-11",
      end: "2027-01-13",
    });
    expect(clash).toBe(item);
  });

  it("allows non-overlapping dates for a second kit", () => {
    const clash = findBagOverlap([item], {
      id: bagItemId("xt30", "2027-01-13", "2027-01-15"),
      start: "2027-01-13",
      end: "2027-01-15",
    });
    expect(clash).toBeNull();
  });

  it("skips the item with the same id so re-adding replaces it", () => {
    const clash = findBagOverlap([item], {
      id: item.id,
      start: "2027-01-10",
      end: "2027-01-12",
    });
    expect(clash).toBeNull();
  });

  it("still finds a different item clashing with the candidate", () => {
    const second: BagItem = {
      ...xt30,
      id: bagItemId("xt30", "2027-01-12", "2027-01-14"),
      start: "2027-01-12",
      end: "2027-01-14",
    };
    const clash = findBagOverlap([item, second], {
      id: item.id,
      start: "2027-01-10",
      end: "2027-01-12",
    });
    expect(clash).toBe(second);
  });
});
