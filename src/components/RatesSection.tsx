"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowUpRight,
  Check,
  Eye,
  Minus,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { gsap } from "gsap";
import {
  CAMERAS,
  RENTABLE_CAMERAS,
  getCamera,
  type Camera,
} from "@/data/cameras";
import type { RateCard, RateTier } from "@/data/site";
import { quoteForDays } from "@/lib/pricing";
import { scrollToId } from "@/lib/scroll";
import { requestCamera } from "@/lib/events";
import Reveal from "./Reveal";

/** Obsidian boot card shown while the 3D studio chunk streams in. */
function StudioBoot() {
  return (
    <div className="relative grid h-full w-full place-items-center overflow-hidden bg-[#07090d] text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_30%,rgba(232,207,105,0.14),transparent_60%),radial-gradient(70%_60%_at_80%_90%,rgba(56,189,248,0.1),transparent_65%)]"
      />
      <div className="relative flex flex-col items-center gap-3" role="status">
        <span
          aria-hidden
          className="h-12 w-12 animate-pulse rounded-full border border-mustard/40 bg-white/[0.04]"
        />
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
          Warming the studio lights…
        </p>
      </div>
    </div>
  );
}

const StudioViewer = dynamic(() => import("./camera-studio/StudioViewer"), {
  ssr: false,
  loading: () => <StudioBoot />,
});

const PRESETS = [1, 2, 3, 5, 6, 10] as const;
const MAX_DAYS = 30;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function tierSubLabel(tier: { minDays: number; maxDays: number | null }) {
  const min = tier.minDays;
  const max = tier.maxDays;
  if (max === null) return `${min}+ days`;
  if (min === max) return `${min} day`;
  return `${min}–${max} days`;
}

/**
 * GSAP-tweened integer readout. SSR/no-JS renders the final value; after a
 * value change the visible number rolls to the new figure (skipped when the
 * visitor prefers reduced motion).
 */
function TweenNumber({
  value,
  prefix = "",
  suffix = "",
}: {
  value: number;
  prefix?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const current = useRef(value);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      current.current = value;
      el.textContent = `${prefix}${Math.round(value)}${suffix}`;
      return;
    }
    const proxy = { v: current.current };
    const tween = gsap.to(proxy, {
      v: value,
      duration: 0.45,
      ease: "power2.out",
      onUpdate: () => {
        current.current = proxy.v;
        el.textContent = `${prefix}${Math.round(proxy.v)}${suffix}`;
      },
      onComplete: () => {
        current.current = value;
        el.textContent = `${prefix}${Math.round(value)}${suffix}`;
      },
    });
    return () => {
      tween.kill();
    };
  }, [value, prefix, suffix]);

  return (
    <span ref={ref} className="tabular-nums">
      {`${prefix}${Math.round(value)}${suffix}`}
    </span>
  );
}

/** Obsidian placeholder while the 3D bundle loads or the panel is offscreen. */
function ViewerSkeleton({
  camera,
  loading,
}: {
  camera: Camera;
  loading: boolean;
}) {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#07090d] p-5 text-white md:p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_30%,rgba(232,207,105,0.14),transparent_60%),radial-gradient(70%_60%_at_80%_90%,rgba(56,189,248,0.1),transparent_65%)]"
      />
      <div className="relative">
        <p className="eyebrow text-white/40">Live 3D studio</p>
        <h3 className="mt-2 font-display text-[clamp(1.55rem,2.3vw,2.15rem)] leading-none tracking-[-0.01em] text-white">
          {camera.name}
        </h3>
        <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white/50">
          {camera.rentable ? camera.blurb : "50mm f/1.4 • Concept rig"}
        </p>
      </div>
      <div className="relative grid place-items-center">
        <div className="relative grid h-24 w-24 place-items-center">
          <span className="absolute inset-0 animate-ping rounded-full border border-mustard/30" />
          <span className="grid h-16 w-16 place-items-center rounded-full border border-white/15 bg-white/[0.04] font-mono text-[10px] uppercase tracking-[0.18em] text-white/55">
            {loading ? "3D" : "…"}
          </span>
        </div>
      </div>
      <p className="relative font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">
        {loading
          ? "Warming the studio lights…"
          : "The interactive studio mounts as you scroll here."}
      </p>
    </div>
  );
}

export default function RatesSection() {
  const [cameraId, setCameraId] = useState<string>(RENTABLE_CAMERAS[0].id);
  const lastRentableRef = useRef<string>(RENTABLE_CAMERAS[0].id);

  const camera = getCamera(cameraId) ?? RENTABLE_CAMERAS[0];
  const isPreview = !camera.rentable;
  const fallbackCard = RENTABLE_CAMERAS[0].rateCard as RateCard;
  const activeCard: RateCard = camera.rateCard ?? fallbackCard;

  const [days, setDays] = useState(3);
  const quote = useMemo(() => quoteForDays(days, activeCard), [days, activeCard]);

  const setClamped = (value: number) =>
    setDays(Math.min(MAX_DAYS, Math.max(1, value)));

  const selectCamera = (id: string) => {
    const next = getCamera(id);
    if (!next) return;
    if (next.rentable) {
      lastRentableRef.current = id;
      requestCamera(id);
    }
    setCameraId(id);
  };

  /* Mount the WebGL studio only while the viewer panel is near the viewport. */
  const viewerRef = useRef<HTMLDivElement>(null);
  const [viewerActive, setViewerActive] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    const el = viewerRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") return;
    let hideTimer: number | null = null;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false;
        if (visible) {
          if (hideTimer !== null) {
            window.clearTimeout(hideTimer);
            hideTimer = null;
          }
          setViewerActive(true);
        } else if (hideTimer === null) {
          // Small grace period so quick scroll-throughs don't thrash the GPU.
          hideTimer = window.setTimeout(() => {
            hideTimer = null;
            setViewerActive(false);
          }, 900);
        }
      },
      { rootMargin: "240px 0px" },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (hideTimer !== null) window.clearTimeout(hideTimer);
    };
  }, []);

  /* Content swap polish: the right-hand panel settles in when the model changes. */
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = panelRef.current;
    if (!el || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      el,
      { y: 14, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.45,
        ease: "power3.out",
        clearProps: "transform,opacity",
      },
    );
    return () => {
      tween.kill();
    };
  }, [cameraId]);

  /* Day counter pop. */
  const dayNumRef = useRef<HTMLParagraphElement>(null);
  const daysMounted = useRef(false);
  useEffect(() => {
    if (!daysMounted.current) {
      daysMounted.current = true;
      return;
    }
    const el = dayNumRef.current;
    if (!el || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      el,
      { yPercent: -16, opacity: 0.35 },
      { yPercent: 0, opacity: 1, duration: 0.28, ease: "power2.out" },
    );
    return () => {
      tween.kill();
    };
  }, [days]);

  const previewRigKey = camera.rigKey;

  return (
    <section
      id="rates"
      className="relative scroll-mt-24 border-y border-ink/10 bg-cream-deep/60 py-24 md:py-32"
      aria-label="Rental rates, 3D camera studio and pricing calculator"
    >
      <div className="shell">
        <Reveal className="flex flex-col gap-6 border-b border-ink/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-ink/55">05 — Rates</p>
            <h2 className="mt-4 max-w-xl font-display text-[clamp(2.6rem,5.4vw,4.8rem)] leading-[0.95] tracking-[-0.01em]">
              Honest daily rates.
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-ink/70">
            Rental days are inclusive — pick up the night before, return before
            10:00 PM on your last day. The RM50 deposit comes back to you. Both
            rentable kits share the same rate card.
          </p>
        </Reveal>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:items-start lg:gap-8 xl:gap-10">
          {/* ------------------------------------------------ 3D studio panel */}
          <div className="lg:sticky lg:top-24">
            <div
              ref={viewerRef}
              className="relative h-[580px] overflow-hidden rounded-[30px] border border-ink/20 bg-[#07090d] shadow-[0_40px_90px_-50px_rgba(20,14,9,0.85)] sm:h-[640px] lg:h-[min(82vh,780px)] lg:min-h-[620px]"
            >
              {viewerActive ? (
                <StudioViewer rigKey={previewRigKey} />
              ) : (
                <ViewerSkeleton camera={camera} loading={false} />
              )}
            </div>
            <div className="mt-4 flex flex-col gap-2 px-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-mono text-[10px] uppercase leading-relaxed tracking-[0.14em] text-ink/55">
                Live procedural model · drag to orbit · click a control to try it
              </p>
              <p className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink/55">
                <span className="h-1.5 w-1.5 rounded-full bg-mustard" />
                X-M5 &amp; X-T30 II rentable · AURA-X1 preview only
              </p>
            </div>
          </div>

          {/* ------------------------------------------- selector + rate card */}
          <div className="min-w-0">
            <div>
              <p className="eyebrow text-ink/50">Choose the model</p>
              <div
                className="mt-2.5 grid grid-cols-3 gap-2"
                role="group"
                aria-label="Choose a camera model"
              >
                {CAMERAS.map((item) => {
                  const active = item.id === cameraId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectCamera(item.id)}
                      aria-pressed={active}
                      className={`group relative rounded-2xl border p-3 text-left transition-all duration-200 sm:p-3.5 ${
                        active
                          ? "border-ink bg-ink text-cream shadow-[0_18px_40px_-26px_rgba(20,14,9,0.9)]"
                          : "border-ink/15 bg-cream text-ink hover:border-ink/45 hover:bg-mustard/20"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 font-display text-[1.25rem] leading-none sm:text-[1.45rem]">
                        {item.shortName}
                        {!item.rentable ? (
                          <Eye
                            size={13}
                            aria-hidden
                            className={active ? "text-mustard" : "text-ink/45"}
                          />
                        ) : null}
                      </span>
                      <span
                        className={`mt-1.5 block font-mono text-[9px] uppercase leading-snug tracking-[0.1em] ${
                          active ? "text-cream/60" : "text-ink/50"
                        }`}
                      >
                        {item.rentable
                          ? `Rentable · from RM${item.fromPrice}/day`
                          : "Preview only · not for rent"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div key={cameraId} ref={panelRef} className="mt-5 space-y-5">
              {isPreview ? (
                <>
                  {/* ---------------------------------- AURA preview explanation */}
                  <div className="relative overflow-hidden rounded-[28px] border border-ink/20 bg-ink p-6 text-cream md:p-8">
                    <div
                      aria-hidden
                      className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-mustard/20 blur-3xl"
                    />
                    <span className="relative inline-flex items-center gap-2 rounded-full border border-mustard/50 bg-mustard/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-mustard">
                      <Eye size={12} aria-hidden />
                      Studio preview · not for rent
                    </span>
                    <h3 className="relative mt-4 max-w-md font-display text-[clamp(2rem,3.4vw,2.75rem)] leading-[0.98]">
                      A concept rig,
                      <br />
                      <em className="italic">not a rental.</em>
                    </h3>
                    <p className="relative mt-4 max-w-lg text-[15px] leading-relaxed text-cream/80">
                      {camera.blurb}
                    </p>
                    <p className="relative mt-3 max-w-lg text-sm leading-relaxed text-cream/60">
                      It lives in the studio so you can see the lighting tech up
                      close — the 9-blade iris, flip mirror box and scissor
                      flash. It has no rate card, can&apos;t be added to the
                      bag, and never blocks the live calendar.
                    </p>
                    <ul className="relative mt-5 grid gap-2 text-sm text-cream/75 sm:grid-cols-2">
                      {[
                        "No rate card, no deposit, no booking",
                        "Never enters the booking bag",
                        "Shares no calendar slots",
                        "Rentable kits: X-M5 & X-T30 II",
                      ].map((line) => (
                        <li key={line} className="flex items-start gap-2">
                          <Check
                            size={14}
                            aria-hidden
                            className="mt-1 shrink-0 text-mustard"
                          />
                          {line}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-[28px] border border-ink/15 bg-cream p-6 shadow-[0_28px_60px_-45px_rgba(74,56,44,0.6)] md:p-8">
                    <p className="eyebrow text-ink/55">
                      What you can rent instead
                    </p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {RENTABLE_CAMERAS.map((option) => (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => selectCamera(option.id)}
                          className="group rounded-2xl border border-ink/15 p-4 text-left transition-colors hover:border-ink hover:bg-mustard/20"
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="font-display text-[1.55rem] leading-none">
                              {option.shortName}
                            </span>
                            <ArrowUpRight
                              size={16}
                              aria-hidden
                              className="text-ink/45 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
                            />
                          </span>
                          <span className="mt-2 block text-xs leading-relaxed text-ink/65">
                            {option.quotes[0]}
                          </span>
                          <span className="mt-3 block font-mono text-[10px] uppercase tracking-[0.12em] text-ink/55">
                            From RM{option.fromPrice}/day · {option.units} unit
                          </span>
                        </button>
                      ))}
                    </div>
                    <p className="mt-4 text-xs leading-relaxed text-ink/60">
                      Both kits use the same rate card and share one live
                      calendar. Pick one above to see its tier rates and
                      calculator.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        selectCamera(lastRentableRef.current);
                        scrollToId("availability");
                      }}
                      className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink px-6 font-mono text-[11px] uppercase tracking-[0.14em] text-cream transition-colors hover:bg-ink-soft"
                    >
                      Check dates for the rentable kits
                      <ArrowUpRight size={15} aria-hidden />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* ------------------------------------------- kit summary */}
                  <div className="rounded-[26px] border border-ink/15 bg-cream p-5 md:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="eyebrow text-ink/50">
                          Rental kit · {camera.shortName}
                        </p>
                        <h3 className="mt-1.5 font-display text-[1.9rem] leading-none">
                          {camera.name}
                        </h3>
                      </div>
                      <span className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink/70">
                        <span className="h-1.5 w-1.5 rounded-full bg-mustard" />
                        {camera.units} unit · shared calendar
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-ink/70">
                      {camera.blurb}
                    </p>
                    <ul className="mt-4 grid gap-1.5 sm:grid-cols-2">
                      {camera.quotes.map((line) => (
                        <li
                          key={line}
                          className="flex items-start gap-2 text-sm text-ink/75"
                        >
                          <Check
                            size={14}
                            aria-hidden
                            className="mt-1 shrink-0 text-ink/45"
                          />
                          {line}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* ---------------------------------------- tier rate table */}
                  <div>
                    <div className="flex items-center justify-between gap-4 border-b border-ink/15 pb-3">
                      <span className="eyebrow text-ink/55">Duration</span>
                      <span className="eyebrow text-ink/55">
                        Per day · {camera.shortName}
                      </span>
                    </div>

                    {activeCard.tiers.map((tier: RateTier) => {
                      const active = quote.tierIndex === tier.index;
                      return (
                        <div
                          key={tier.id}
                          className={`relative flex items-center justify-between gap-4 border-b border-ink/15 px-3 py-4 transition-colors duration-300 sm:py-5 ${
                            active ? "bg-mustard/30" : ""
                          }`}
                        >
                          <span
                            aria-hidden
                            className={`absolute inset-y-0 left-0 w-1 rounded-full bg-ink transition-opacity duration-300 ${
                              active ? "opacity-100" : "opacity-0"
                            }`}
                          />
                          <div className="flex items-baseline gap-4">
                            <span className="font-mono text-[11px] tracking-[0.14em] text-ink/50">
                              {tier.index}
                            </span>
                            <div>
                              <p className="font-display text-[1.8rem] leading-none">
                                {tier.label}
                              </p>
                              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink/50">
                                {tierSubLabel(tier)}
                                {active ? " · your pick" : ""}
                              </p>
                            </div>
                          </div>
                          <p className="font-display text-[1.8rem] leading-none">
                            RM{tier.ratePerDay}
                            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink/50">
                              /day
                            </span>
                          </p>
                        </div>
                      );
                    })}

                    <div className="mt-4 space-y-1.5 text-sm text-ink/65">
                      <p className="flex items-start gap-2">
                        <ShieldCheck
                          size={15}
                          aria-hidden
                          className="mt-0.5 shrink-0 text-ink/50"
                        />
                        RM{activeCard.deposit} refundable deposit on every
                        rental — paid to lock dates.
                      </p>
                      <p>
                        Full rental fee is paid at pickup. Pickup area: Bandar
                        Bukit Puchong 2.
                      </p>
                      <p>Lalamove delivery is arranged and paid for by you.</p>
                    </div>
                  </div>

                  {/* --------------------------------------------- calculator */}
                  <div className="rounded-[28px] border border-ink/15 bg-cream p-6 shadow-[0_28px_60px_-45px_rgba(74,56,44,0.6)] md:p-8">
                    <div className="flex items-center justify-between gap-3">
                      <p className="eyebrow text-ink/55">Pricing calculator</p>
                      <span className="rounded-full border border-ink/15 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-ink/55">
                        {camera.shortName}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => setClamped(days - 1)}
                        aria-label="One day fewer"
                        disabled={days <= 1}
                        className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-ink/25 transition-colors hover:bg-mustard disabled:opacity-30"
                      >
                        <Minus size={17} aria-hidden />
                      </button>

                      <div className="text-center">
                        <p
                          ref={dayNumRef}
                          className="font-display text-[4rem] leading-none tabular-nums"
                        >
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
                        <Plus size={17} aria-hidden />
                      </button>
                    </div>

                    <div className="mt-4 flex flex-wrap justify-center gap-2">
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

                    <dl
                      aria-live="polite"
                      className="mt-6 space-y-2 rounded-2xl border border-ink/10 bg-cream-deep/60 p-4 text-sm"
                    >
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="text-ink/70">
                          RM{quote.ratePerDay}/day × {days}{" "}
                          {days === 1 ? "day" : "days"}
                        </dt>
                        <dd className="font-mono">
                          <TweenNumber value={quote.rentalSubtotal} prefix="RM" />
                        </dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="text-ink/70">Refundable deposit</dt>
                        <dd className="font-mono">RM{quote.deposit}</dd>
                      </div>
                      <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-ink/15 pt-3">
                        <dt className="font-display text-[1.6rem] leading-none">
                          Total
                        </dt>
                        <dd className="font-display text-[1.9rem] leading-none">
                          <TweenNumber value={quote.total} prefix="RM" />
                        </dd>
                      </div>
                    </dl>

                    <p className="mt-3 text-xs leading-relaxed text-ink/60">
                      RM{quote.deposit} via DuitNow QR to lock the dates · RM
                      {quote.rentalSubtotal} at pickup. Deposit is refunded
                      after inspection on return.
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        requestCamera(camera.id);
                        scrollToId("availability");
                      }}
                      className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink px-6 font-mono text-[11px] uppercase tracking-[0.14em] text-cream transition-colors hover:bg-ink-soft"
                    >
                      Check dates for the {camera.shortName}
                      <ArrowUpRight size={15} aria-hidden />
                    </button>
                    <p className="mt-3 text-center text-[11px] leading-relaxed text-ink/55">
                      Opens the shared live calendar with {camera.shortName}{" "}
                      selected — busy dates are marked for both kits.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
