"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  ShoppingBag,
} from "lucide-react";
import {
  getRentableCamera,
  PRIMARY_CAMERA,
  RENTABLE_CAMERAS,
} from "@/data/cameras";
import { LOGISTICS, SITE, type LogisticsId } from "@/data/site";
import { useBooking } from "@/components/booking/BookingProvider";
import {
  doesRangeHitBusy,
  formatDateShort,
  isDayBusy,
  monthMatrix,
  todayISO,
  type DateRange,
} from "@/lib/dates";
import { onCameraRequest } from "@/lib/events";
import { quoteForCameraRange } from "@/lib/pricing";
import { bagItemId, findBagOverlap } from "@/lib/storage";
import Reveal from "./Reveal";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const noopSubscribe = () => () => {};

type AvailabilitySource = "loading" | "ics" | "unconfigured" | "error";

interface AvailabilityProps {
  hasIcs: boolean;
  embedUrl: string | null;
}

interface AvailabilityResponse {
  source?: string;
  ranges?: unknown;
}

function isDateRange(value: unknown): value is DateRange {
  if (typeof value !== "object" || value === null) return false;
  const range = value as Record<string, unknown>;
  return (
    typeof range.start === "string" &&
    typeof range.end === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(range.start) &&
    /^\d{4}-\d{2}-\d{2}$/.test(range.end)
  );
}

const KIT_NOTE: Record<string, string> = {
  xm5: "Body + XC 15–45mm kit lens, flash, 2 batteries, charger, SD card, bag & strap.",
  xt30: "Body + XF 35mm f/1.4 R lens. Remaining accessories confirmed on WhatsApp.",
};

export default function AvailabilitySection({
  hasIcs,
  embedUrl,
}: AvailabilityProps) {
  const { addItem, items } = useBooking();

  const today = useSyncExternalStore(noopSubscribe, todayISO, () => null);
  const [viewState, setViewState] = useState<{
    year: number;
    month: number;
  } | null>(null);
  const view = useMemo(() => {
    if (viewState) return viewState;
    if (!today) return null;
    return {
      year: Number(today.slice(0, 4)),
      month: Number(today.slice(5, 7)) - 1,
    };
  }, [viewState, today]);
  const [source, setSource] = useState<AvailabilitySource>(
    hasIcs ? "loading" : "unconfigured",
  );
  const [ranges, setRanges] = useState<DateRange[]>([]);
  const [cameraId, setCameraId] = useState<string>(PRIMARY_CAMERA.id);
  const camera = getRentableCamera(cameraId) ?? PRIMARY_CAMERA;
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [logistics, setLogistics] = useState<LogisticsId>("pickup");
  const [hint, setHint] = useState<string | null>(null);

  /* The Rates studio and its CTAs announce which kit the visitor is viewing. */
  useEffect(
    () =>
      onCameraRequest((id) => {
        const next = getRentableCamera(id);
        if (!next) return;
        setCameraId(next.id);
        setHint(null);
      }),
    [],
  );

  useEffect(() => {
    if (!hasIcs) return;
    let cancelled = false;

    (async () => {
      try {
        const response = await fetch("/api/availability", { cache: "no-store" });
        const data = (await response.json()) as AvailabilityResponse;
        if (cancelled) return;

        if (data.source === "ics" && Array.isArray(data.ranges)) {
          setRanges(data.ranges.filter(isDateRange));
          setSource("ics");
        } else if (data.source === "error") {
          setSource("error");
        } else {
          setSource("unconfigured");
        }
      } catch {
        if (!cancelled) setSource("error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hasIcs]);

  const cells = useMemo(
    () => (view ? monthMatrix(view.year, view.month) : []),
    [view],
  );

  const quote = useMemo(() => {
    if (!start || !end) return null;
    return quoteForCameraRange(cameraId, start, end);
  }, [cameraId, start, end]);

  const bagConflict = useMemo(() => {
    if (!start || !end) return null;
    return findBagOverlap(items, {
      id: bagItemId(camera.id, start, end),
      start,
      end,
    });
  }, [items, camera.id, start, end]);

  const atCurrentMonth = useMemo(() => {
    if (!view || !today) return true;
    return (
      view.year === Number(today.slice(0, 4)) &&
      view.month === Number(today.slice(5, 7)) - 1
    );
  }, [view, today]);

  const changeMonth = (delta: number) => {
    if (!view) return;
    const next = new Date(view.year, view.month + delta, 1);
    if (today) {
      const current = new Date(
        Number(today.slice(0, 4)),
        Number(today.slice(5, 7)) - 1,
        1,
      );
      if (next < current) return;
    }
    setViewState({ year: next.getFullYear(), month: next.getMonth() });
  };

  const handleDayClick = (day: string) => {
    if (day < (today ?? "")) return;
    if (isDayBusy(day, ranges)) {
      setHint("That date is already booked — try another.");
      return;
    }

    if (!start || (start && end)) {
      setStart(day);
      setEnd(null);
      setHint(null);
      return;
    }

    if (day < start) {
      setStart(day);
      setHint(null);
      return;
    }

    if (doesRangeHitBusy(start, day, ranges)) {
      setHint(
        "That stretch overlaps a booked date — pick an earlier return date.",
      );
      return;
    }

    setEnd(day);
    setHint(null);
  };

  const handleAddToBag = () => {
    if (!start || !end || !quote || !camera.rateCard) return;
    const option =
      LOGISTICS.find((entry) => entry.id === logistics) ?? LOGISTICS[0];

    const added = addItem({
      id: bagItemId(camera.id, start, end),
      cameraId: camera.id,
      cameraName: camera.name,
      start,
      end,
      days: quote.days,
      ratePerDay: quote.ratePerDay,
      rentalSubtotal: quote.rentalSubtotal,
      deposit: quote.deposit,
      total: quote.total,
      logistics: option.id,
      logisticsLabel: option.message,
    });

    if (!added) {
      setHint(
        "Those dates overlap a kit already in your bag — remove it or pick different dates.",
      );
    } else {
      setHint(null);
    }
  };

  const whatsappHref = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(
    "Hi Fuji.rentbyAlie! I'd like to check availability for the X-M5 / X-T30 II kits.",
  )}`;

  const notice =
    source === "ics"
      ? "Live availability from Aliya's shared calendar — busy dates are crossed out for both kits."
      : source === "loading"
        ? "Checking the live calendar…"
        : source === "error"
          ? "We couldn't load the live calendar just now. Send your dates on WhatsApp and Aliya will confirm."
          : "The live calendar isn't connected yet — send your dates on WhatsApp and Aliya will confirm.";

  // Mode B — Google Calendar embed when no ICS URL is configured.
  if (!hasIcs && embedUrl) {
    return (
      <section
        id="availability"
        className="relative scroll-mt-24 border-y border-ink/10 bg-cream py-24 md:py-32"
        aria-label="Availability"
      >
        <div className="shell">
          <Reveal className="flex flex-col gap-6 border-b border-ink/10 pb-8 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow text-ink/55">06 — Availability</p>
              <h2 className="mt-4 font-display text-[clamp(2.6rem,5.4vw,4.8rem)] leading-[0.95] tracking-[-0.01em]">
                Pick your dates.
              </h2>
            </div>
            <p className="max-w-sm text-[15px] leading-relaxed text-ink/70">
              This is Aliya&apos;s shared rental calendar for both the X-M5 and
              X-T30 II kits. Any day with an entry is already taken.
            </p>
          </Reveal>

          <div className="mt-8 overflow-hidden rounded-[28px] border border-ink/15 bg-cream p-2">
            <iframe
              src={embedUrl}
              title="Fuji.rentbyAlie availability calendar"
              className="h-[640px] w-full rounded-[22px]"
              loading="lazy"
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 font-mono text-[11px] uppercase tracking-[0.14em] text-cream transition-colors hover:bg-ink-soft"
            >
              <MessageCircle size={15} />
              Ask about your dates
            </a>
            <p className="text-sm text-ink/60">
              Aliya replies on WhatsApp to confirm.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="availability"
      className="relative scroll-mt-24 border-y border-ink/10 bg-cream py-24 md:py-32"
      aria-label="Availability and date picker"
    >
      <div className="shell">
        <Reveal className="flex flex-col gap-6 border-b border-ink/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-ink/55">06 — Availability</p>
            <h2 className="mt-4 font-display text-[clamp(2.6rem,5.4vw,4.8rem)] leading-[0.95] tracking-[-0.01em]">
              Pick your dates.
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-ink/70">
            Tap a start date, then a return date. Rental days are inclusive, so
            a 10th–12th pick is three days. Both kits share one live calendar
            and one unit each.
          </p>
        </Reveal>

        {/* Camera selector */}
        <div className="mt-7 flex flex-col gap-3 rounded-[24px] border border-ink/15 bg-cream p-4 sm:flex-row sm:items-center sm:justify-between md:px-5">
          <div>
            <p className="eyebrow text-ink/50">Which kit?</p>
            <p className="mt-1.5 text-sm text-ink/65">{KIT_NOTE[camera.id]}</p>
          </div>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Choose a camera kit"
          >
            {RENTABLE_CAMERAS.map((option) => {
              const active = cameraId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setCameraId(option.id);
                    setHint(null);
                  }}
                  aria-pressed={active}
                  className={`rounded-full border px-4 py-2.5 text-left transition-colors ${
                    active
                      ? "border-ink bg-ink text-cream"
                      : "border-ink/20 text-ink hover:bg-mustard/40"
                  }`}
                >
                  <span className="block font-display text-[1.2rem] leading-none">
                    {option.shortName}
                  </span>
                  <span
                    className={`mt-1 block font-mono text-[9px] uppercase tracking-[0.12em] ${
                      active ? "text-cream/65" : "text-ink/50"
                    }`}
                  >
                    from RM{option.fromPrice}/day
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10">
          {/* Calendar */}
          <div className="rounded-[28px] border border-ink/15 bg-cream p-4 md:p-6">
            {view ? (
              <>
                <div className="flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => changeMonth(-1)}
                    disabled={atCurrentMonth}
                    aria-label="Previous month"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/20 transition-colors hover:bg-mustard disabled:opacity-25"
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <p className="font-display text-[1.7rem] leading-none">
                    {MONTH_NAMES[view.month]} {view.year}
                  </p>
                  <button
                    type="button"
                    onClick={() => changeMonth(1)}
                    aria-label="Next month"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/20 transition-colors hover:bg-mustard"
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-7 gap-1 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-ink/45">
                  {WEEKDAYS.map((weekday) => (
                    <span key={weekday} className="py-1">
                      {weekday}
                    </span>
                  ))}
                </div>

                <div className="mt-1 grid grid-cols-7 gap-1">
                  {cells.map((day, index) => {
                    if (!day) {
                      return (
                        <span
                          key={`empty-${index}`}
                          aria-hidden
                          className="aspect-square"
                        />
                      );
                    }

                    const past = today ? day < today : false;
                    const busy = isDayBusy(day, ranges);
                    const endpoint = day === start || day === end;
                    const between =
                      Boolean(start && end) &&
                      day > (start ?? "") &&
                      day < (end ?? "");

                    let className =
                      "relative flex aspect-square items-center justify-center rounded-xl text-[13px] font-medium transition-colors ";
                    if (past) {
                      className += "cursor-not-allowed text-ink/20";
                    } else if (busy) {
                      className +=
                        "cursor-not-allowed text-ink/30 line-through decoration-ink/40";
                    } else if (endpoint) {
                      className += "bg-ink text-cream";
                    } else if (between) {
                      className += "bg-mustard/55 text-ink";
                    } else {
                      className += "text-ink hover:bg-mustard/50";
                    }

                    return (
                      <button
                        key={day}
                        type="button"
                        disabled={past || busy}
                        onClick={() => handleDayClick(day)}
                        aria-label={`${formatDateShort(day)}${
                          busy ? " — booked" : ""
                        }${endpoint ? " — selected" : ""}`}
                        aria-pressed={endpoint || between}
                        className={className}
                      >
                        {Number(day.slice(8))}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink/55">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-3 rounded-md border border-ink/20" />
                    Available
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-3 rounded-md bg-ink" />
                    Selected
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-3 rounded-md bg-cream-deep line-through decoration-ink/40" />
                    Booked
                  </span>
                </div>
              </>
            ) : (
              <div className="h-[372px] animate-pulse rounded-2xl bg-cream-deep" />
            )}
          </div>

          {/* Selection summary */}
          <div className="flex flex-col rounded-[28px] border border-ink/15 bg-cream p-6 md:p-8">
            <div className="flex items-start justify-between gap-4">
              <p className="eyebrow text-ink/55">Your dates</p>
              <span className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink/70">
                <span className="h-1.5 w-1.5 rounded-full bg-mustard" />
                {camera.name}
              </span>
            </div>

            {quote && start && end ? (
              <>
                <p className="mt-3 font-display text-[clamp(1.8rem,3vw,2.5rem)] leading-[1.05]">
                  {formatDateShort(start)} – {formatDateShort(end)}
                </p>
                <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-ink/60">
                  {quote.days} {quote.days === 1 ? "day" : "days"} · rate tier{" "}
                  {quote.tierIndex}
                </p>

                <dl className="mt-5 space-y-1.5 border-t border-ink/10 pt-4 text-sm">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-ink/70">
                      RM{quote.ratePerDay}/day × {quote.days}
                    </dt>
                    <dd className="font-mono tabular-nums">
                      RM{quote.rentalSubtotal}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-ink/70">Refundable deposit</dt>
                    <dd className="font-mono tabular-nums">RM{quote.deposit}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 border-t border-ink/10 pt-2">
                    <dt className="font-display text-[1.5rem] leading-none">
                      Total
                    </dt>
                    <dd className="font-display text-[1.7rem] leading-none tabular-nums">
                      RM{quote.total}
                    </dd>
                  </div>
                </dl>
              </>
            ) : start ? (
              <>
                <p className="mt-3 font-display text-[2rem] leading-[1.05]">
                  {formatDateShort(start)}
                </p>
                <p className="mt-2 text-sm text-ink/65">
                  Start date selected. Now pick your return date on the
                  calendar.
                </p>
              </>
            ) : (
              <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-ink/65">
                Tap a start date on the calendar, then a return date. The rate
                for the {camera.shortName} updates as you go — both kits use the
                same rate card.
              </p>
            )}

            {bagConflict && quote ? (
              <p role="status" className="mt-3 text-sm text-[#a33a2b]">
                Your bag already holds the {bagConflict.cameraName} (
                {formatDateShort(bagConflict.start)} –{" "}
                {formatDateShort(bagConflict.end)}) on overlapping dates. Remove
                it or pick different dates.
              </p>
            ) : null}

            {hint ? (
              <p role="status" className="mt-3 text-sm text-[#a33a2b]">
                {hint}
              </p>
            ) : null}

            <fieldset className="mt-6">
              <legend className="eyebrow text-ink/55">
                Pickup / delivery
              </legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {LOGISTICS.map((option) => {
                  const active = logistics === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setLogistics(option.id)}
                      aria-pressed={active}
                      className={`rounded-2xl border p-3 text-left transition-colors ${
                        active
                          ? "border-ink bg-mustard/30"
                          : "border-ink/15 hover:border-ink/40"
                      }`}
                    >
                      <span className="block font-display text-[1.25rem] leading-none">
                        {option.label}
                      </span>
                      <span className="mt-1 block text-xs text-ink/60">
                        {option.detail}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <button
              type="button"
              onClick={handleAddToBag}
              disabled={!quote || Boolean(bagConflict)}
              className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink px-6 font-mono text-[11px] uppercase tracking-[0.14em] text-cream transition-colors hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-40 md:mt-auto md:mb-0"
            >
              <ShoppingBag size={15} />
              Add {camera.shortName} to Booking Bag
            </button>

            <p
              className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-ink/60"
              role="status"
            >
              <span
                className={`mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                  source === "ics" ? "bg-mustard" : "bg-ink/30"
                }`}
              />
              {notice}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
