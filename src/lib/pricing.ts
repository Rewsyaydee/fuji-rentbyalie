import { DEPOSIT_RM, RATE_TIERS, type RateTier } from "@/data/site";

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

export function tierForDays(days: number): RateTier {
  if (!Number.isFinite(days) || days < 1) {
    throw new RangeError(`No rate tier for ${days} days`);
  }
  const tier = RATE_TIERS.find(
    (candidate) =>
      days >= candidate.minDays &&
      (candidate.maxDays === null || days <= candidate.maxDays),
  );
  if (!tier) throw new RangeError(`No rate tier for ${days} days`);
  return tier;
}

export function quoteForDays(days: number): Quote {
  if (!Number.isInteger(days) || days < 1) {
    throw new RangeError("days must be a positive integer");
  }
  const tier = tierForDays(days);
  const rentalSubtotal = tier.ratePerDay * days;
  return {
    days,
    tierIndex: tier.index,
    tierLabel: tier.label,
    ratePerDay: tier.ratePerDay,
    rentalSubtotal,
    deposit: DEPOSIT_RM,
    total: rentalSubtotal + DEPOSIT_RM,
  };
}

export function quoteForRange(start: string, end: string): Quote | null {
  const days = daysInclusive(start, end);
  if (days < 1) return null;
  return quoteForDays(days);
}
