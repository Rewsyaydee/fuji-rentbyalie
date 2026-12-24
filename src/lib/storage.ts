import type { LogisticsId } from "@/data/site";

export interface BagItem {
  id: string;
  cameraId: string;
  cameraName: string;
  start: string;
  end: string;
  days: number;
  ratePerDay: number;
  rentalSubtotal: number;
  deposit: number;
  total: number;
  logistics: LogisticsId;
  logisticsLabel: string;
}

export interface BagTotals {
  rentalSubtotal: number;
  deposit: number;
  total: number;
}

export const BAG_STORAGE_KEY = "fuji.rentbyalie.bag.v1";

function isBagItem(value: unknown): value is BagItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.cameraId === "string" &&
    typeof item.cameraName === "string" &&
    typeof item.start === "string" &&
    typeof item.end === "string" &&
    typeof item.days === "number" &&
    typeof item.ratePerDay === "number" &&
    typeof item.rentalSubtotal === "number" &&
    typeof item.deposit === "number" &&
    typeof item.total === "number" &&
    (item.logistics === "pickup" || item.logistics === "lalamove") &&
    typeof item.logisticsLabel === "string"
  );
}

export function parseBag(raw: string | null): BagItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isBagItem);
  } catch {
    return [];
  }
}

export function serializeBag(items: BagItem[]): string {
  return JSON.stringify(items);
}

export function loadBag(): BagItem[] {
  if (typeof window === "undefined") return [];
  try {
    return parseBag(window.localStorage.getItem(BAG_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function saveBag(items: BagItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BAG_STORAGE_KEY, serializeBag(items));
  } catch {
    /* storage can be blocked in private modes — the bag still works in memory */
  }
}

export function bagTotals(items: BagItem[]): BagTotals {
  return items.reduce<BagTotals>(
    (totals, item) => ({
      rentalSubtotal: totals.rentalSubtotal + item.rentalSubtotal,
      deposit: totals.deposit + item.deposit,
      total: totals.total + item.total,
    }),
    { rentalSubtotal: 0, deposit: 0, total: 0 },
  );
}
