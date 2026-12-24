"use client";

import { useState } from "react";
import { ArrowUpRight, Minus, Plus } from "lucide-react";
import { RATE_TIERS } from "@/data/site";
import { quoteForDays } from "@/lib/pricing";
import { scrollToId } from "@/lib/scroll";

const PRESETS = [1, 2, 3, 5, 6, 10] as const;
const MAX_DAYS = 30;

function tierSubLabel(tier: { minDays: number; maxDays: number | null }) {
  const min = tier.minDays;
  const max = tier.maxDays;
  if (max === null) return `${min}+ days`;
  if (min === max) return `${min} day`;
  return `${min}–${max} days`;
}

export default function RatesSection() {
  const [days, setDays] = useState(3);
  const quote = quoteForDays(days);

  const setClamped = (value: number) =>
    setDays(Math.min(MAX_DAYS, Math.max(1, value)));

  return (
    <section
      id="rates"
      className="relative scroll-mt-24 border-y border-ink/10 bg-cream-deep/60 py-24 md:py-32"
      aria-label="Rental rates and pricing calculator"
    >
      <div className="shell">
        <div className="flex flex-col gap-6 border-b border-ink/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-ink/55">05 — Rates</p>
            <h2 className="mt-4 max-w-xl font-display text-[clamp(2.6rem,5.4vw,4.8rem)] leading-[0.95] tracking-[-0.01em]">
              Honest daily rates.
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-ink/70">
            Rental days are inclusive — pick up the night before, return before
            10:00 PM on your last day. The RM50 deposit comes back to you.
          </p>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_0.92fr] lg:gap-14">
          {/* Tiers */}
          <div>
            <div className="flex items-center justify-between border-b border-ink/15 pb-3">
              <span className="eyebrow text-ink/55">Duration</span>
              <span className="eyebrow text-ink/55">Per day</span>
            </div>

            {RATE_TIERS.map((tier) => {
              const active = quote.tierIndex === tier.index;
              return (
                <div
                  key={tier.id}
                  className={`flex items-center justify-between gap-4 border-b border-ink/15 px-3 py-5 transition-colors duration-300 ${
                    active ? "bg-mustard/25" : ""
                  }`}
                >
                  <div className="flex items-baseline gap-4">
                    <span className="font-mono text-[11px] tracking-[0.14em] text-ink/50">
                      {tier.index}
                    </span>
                    <div>
                      <p className="font-display text-[1.9rem] leading-none">
                        {tier.label}
                      </p>
                      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink/50">
                        {tierSubLabel(tier)}
                      </p>
                    </div>
                  </div>
                  <p className="font-display text-[1.9rem] leading-none">
                    RM{tier.ratePerDay}
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink/50">
                      /day
                    </span>
                  </p>
                </div>
              );
            })}

            <div className="mt-5 space-y-1.5 text-sm text-ink/65">
              <p>RM50 refundable deposit on every rental — paid to lock dates.</p>
              <p>Full rental fee is paid at pickup. Pickup area: Bandar Bukit Puchong 2.</p>
              <p>Lalamove delivery is arranged and paid for by you.</p>
            </div>
          </div>

          {/* Calculator */}
          <div className="rounded-[28px] border border-ink/15 bg-cream p-6 shadow-[0_28px_60px_-45px_rgba(74,56,44,0.6)] md:p-8">
            <p className="eyebrow text-ink/55">Pricing calculator</p>

            <div className="mt-5 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setClamped(days - 1)}
                aria-label="One day fewer"
                disabled={days <= 1}
                className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-ink/25 transition-colors hover:bg-mustard disabled:opacity-30"
              >
                <Minus size={17} />
              </button>

              <div className="text-center">
                <p className="font-display text-[4rem] leading-none tabular-nums">
                  {days}
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/55">
                  {days === 1 ? "day" : "days"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setClamped(days + 1)}
                aria-label="One more day"
                disabled={days >= MAX_DAYS}
                className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-ink/25 transition-colors hover:bg-mustard disabled:opacity-30"
              >
                <Plus size={17} />
              </button>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setClamped(preset)}
                  aria-pressed={days === preset}
                  className={`h-9 min-w-11 rounded-full border px-3 font-mono text-[11px] tracking-[0.06em] transition-colors ${
                    days === preset
                      ? "border-ink bg-ink text-cream"
                      : "border-ink/20 text-ink/70 hover:bg-mustard"
                  }`}
                >
                  {preset}d
                </button>
              ))}
            </div>

            <dl className="mt-7 space-y-2 rounded-2xl border border-ink/10 bg-cream-deep/60 p-4 text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-ink/70">
                  RM{quote.ratePerDay}/day × {days}{" "}
                  {days === 1 ? "day" : "days"}
                </dt>
                <dd className="font-mono tabular-nums">RM{quote.rentalSubtotal}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-ink/70">Refundable deposit</dt>
                <dd className="font-mono tabular-nums">RM{quote.deposit}</dd>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-ink/15 pt-3">
                <dt className="font-display text-[1.6rem] leading-none">Total</dt>
                <dd className="font-display text-[1.9rem] leading-none tabular-nums">
                  RM{quote.total}
                </dd>
              </div>
            </dl>

            <p className="mt-3 text-xs leading-relaxed text-ink/60">
              RM{quote.deposit} via DuitNow QR to lock the dates · RM
              {quote.rentalSubtotal} at pickup. Deposit is refunded after
              inspection on return.
            </p>

            <button
              type="button"
              onClick={() => scrollToId("availability")}
              className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink px-6 font-mono text-[11px] uppercase tracking-[0.14em] text-cream transition-colors hover:bg-ink-soft"
            >
              Check these dates
              <ArrowUpRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
