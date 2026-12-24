import { describe, expect, it } from "vitest";
import {
  bagTotals,
  parseBag,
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
