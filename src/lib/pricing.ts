import { rateCardFor } from "@/data/cameras";
import {
  STANDARD_RATE_CARD,
  type RateCard,
  type RateTier,
} from "@/data/site";

export interface Quote {
  days: number;
  tierIndex: string;
  tierLabel: string;
  ratePerDay: number;
  rentalSubtotal: number;
  deposit: number;
  total: number;
}

const DAY_MS = 86_400_000;

/** Inclusive rental days: a pickup on the 10th and return on the 12th is 3 days. */
export function daysInclusive(start: string, end: string): number {
  const s = Date.parse(`${start}T00:00:00Z`);
  const e = Date.parse(`${end}T00:00:00Z`);
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 0;
  return Math.round((e - s) / DAY_MS) + 1;
}

export function tierForDays(
  days: number,
  card: RateCard = STANDARD_RATE_CARD,
): RateTier {
  if (!Number.isFinite(days) || days < 1) {
    throw new RangeError(`No rate tier for ${days} days`);
  }
  const tier = card.tiers.find(
    (candidate) =>
      days >= candidate.minDays &&
      (candidate.maxDays === null || days <= candidate.maxDays),
  );
  if (!tier) throw new RangeError(`No rate tier for ${days} days`);
  return tier;
}

export function quoteForDays(
  days: number,
  card: RateCard = STANDARD_RATE_CARD,
): Quote {
  if (!Number.isInteger(days) || days < 1) {
    throw new RangeError("days must be a positive integer");
  }
  const tier = tierForDays(days, card);
  const rentalSubtotal = tier.ratePerDay * days;
  return {
    days,
    tierIndex: tier.index,
    tierLabel: tier.label,
    ratePerDay: tier.ratePerDay,
    rentalSubtotal,
    deposit: card.deposit,
    total: rentalSubtotal + card.deposit,
  };
}

export function quoteForRange(
  start: string,
  end: string,
  card: RateCard = STANDARD_RATE_CARD,
): Quote | null {
  const days = daysInclusive(start, end);
  if (days < 1) return null;
  return quoteForDays(days, card);
}

/** Per-camera variants — each rentable camera carries its own rate card. */
export function quoteForCameraDays(cameraId: string, days: number): Quote {
  return quoteForDays(days, rateCardFor(cameraId));
}

export function quoteForCameraRange(
  cameraId: string,
  start: string,
  end: string,
): Quote | null {
  return quoteForRange(start, end, rateCardFor(cameraId));
}
