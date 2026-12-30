"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, X } from "lucide-react";
import { SITE } from "@/data/site";
import { useBooking } from "@/components/booking/BookingProvider";
import { formatRangeShort } from "@/lib/dates";
import { lockScroll, scrollToId, unlockScroll } from "@/lib/scroll";
import { buildBookingMessage, buildWhatsAppUrl } from "@/lib/whatsapp";

const PRIMARY_BUTTON =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink px-5 font-mono text-[11px] uppercase tracking-[0.14em] text-cream transition-colors hover:bg-ink-soft";

export default function BookingBagDrawer() {
  const {
    items,
    totals,
    count,
    removeItem,
    clearBag,
    isOpen,
    closeBag,
    announce,
  } = useBooking();

  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    lockScroll();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeBag();
    };
    window.addEventListener("keydown", onKey);
    const focusTimer = window.setTimeout(
      () => closeButtonRef.current?.focus(),
      80,
    );
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
      unlockScroll();
    };
  }, [isOpen, closeBag]);

  const message = useMemo(() => {
    if (items.length === 0) return "";
    return buildBookingMessage({
      items: items.map((item) => ({
        cameraName: item.cameraName,
        start: item.start,
        end: item.end,
        days: item.days,
        ratePerDay: item.ratePerDay,
        rentalSubtotal: item.rentalSubtotal,
        deposit: item.deposit,
        total: item.total,
        logisticsLabel: item.logisticsLabel,
      })),
      name: name.trim() || "[Your Name]",
      note,
    });
  }, [items, name, note]);

  const canSend = items.length > 0 && name.trim().length >= 2 && agreed;
  const waUrl = canSend ? buildWhatsAppUrl(message, SITE.whatsapp) : "#";

  const handleBlockedSend = () => {
    if (items.length === 0) return;
    if (name.trim().length < 2) {
      setError("Add your name first so Aliya knows who's booking.");
    } else if (!agreed) {
      setError("Tick the T&Cs box to continue.");
    }
  };

  const handleCopy = useCallback(async () => {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      announce("Booking message copied — paste it into WhatsApp");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      announce("Couldn't copy automatically — select the message instead");
    }
  }, [message, announce]);

  const leaveTo = (id: string) => {
    closeBag();
    window.setTimeout(() => scrollToId(id), 180);
  };

  return (
    <div
      className={`fixed inset-0 z-[80] ${isOpen ? "" : "pointer-events-none"}`}
      aria-hidden={!isOpen}
      inert={!isOpen}
    >
      <div
        className={`absolute inset-0 bg-ink/45 backdrop-blur-[2px] transition-opacity duration-500 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={closeBag}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Booking bag"
        className={`absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col rounded-t-[28px] border-t border-ink/10 bg-cream shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,0.8,0.2,1)] md:inset-y-0 md:left-auto md:right-0 md:h-full md:max-h-none md:w-[460px] md:rounded-none md:border-l md:border-t-0 ${
          isOpen
            ? "translate-y-0 md:translate-x-0"
            : "translate-y-full md:translate-y-0 md:translate-x-full"
        }`}
      >
        <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-ink/15 md:hidden" />

        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-ink/10 px-6 pb-5 pt-4 md:pt-6">
          <div>
            <p className="eyebrow text-ink/55">
              Booking bag · {count} {count === 1 ? "kit" : "kits"}
            </p>
            <h2 className="mt-2 font-display text-[2.1rem] leading-[0.95]">
              Your dates, ready to send.
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeBag}
            aria-label="Close booking bag"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/15 transition-colors hover:bg-mustard"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        <div
          className="flex-1 overflow-y-auto overscroll-contain px-6 pb-4 pt-5"
          data-lenis-prevent
        >
          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-ink/25 px-5 py-10 text-center">
              <p className="font-display text-[1.8rem] leading-none">
                The bag is empty.
              </p>
              <p className="mt-2 text-sm text-ink/70">
                Pick your dates and add the X-M5 or X-T30 II kit.
              </p>
              <button
                type="button"
                onClick={() => leaveTo("availability")}
                className="mt-5 inline-flex h-11 items-center rounded-full bg-ink px-5 font-mono text-[11px] uppercase tracking-[0.14em] text-cream"
              >
                Choose dates
              </button>
            </div>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between">
                <p className="eyebrow text-ink/55">Selected kit</p>
                <button
                  type="button"
                  onClick={clearBag}
                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink/50 underline underline-offset-4 hover:text-ink"
                >
                  Clear bag
                </button>
              </div>

              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-2xl border border-ink/15 bg-white/30 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink/50">
                          {item.logisticsLabel}
                        </p>
                        <p className="mt-1 font-display text-[1.4rem] leading-tight">
                          {item.cameraName}
                        </p>
                        <p className="mt-1 text-sm text-ink/75">
                          {formatRangeShort(item.start, item.end)} · {item.days}{" "}
                          {item.days === 1 ? "day" : "days"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink/50 underline underline-offset-4 hover:text-ink"
                      >
                        Remove
                      </button>
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-y-1 border-t border-ink/10 pt-3 font-mono text-[11px] text-ink/65">
                      <dt>Rental RM{item.ratePerDay}/day</dt>
                      <dd className="text-right">RM{item.rentalSubtotal}</dd>
                      <dt>Refundable deposit</dt>
                      <dd className="text-right">RM{item.deposit}</dd>
                      <dt className="text-ink">Total</dt>
                      <dd className="text-right text-ink">RM{item.total}</dd>
                    </dl>

                    <button
                      type="button"
                      onClick={() => leaveTo("availability")}
                      className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-ink/60 underline underline-offset-4 hover:text-ink"
                    >
                      Change dates
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {items.length > 0 ? (
            <div className="mt-6 space-y-4">
              <label className="block">
                <span className="eyebrow text-ink/60">Your name</span>
                <input
                  type="text"
                  name="name"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="e.g. Aisyah"
                  className="mt-2 w-full rounded-xl border border-ink/20 bg-cream px-4 py-3 text-[15px] outline-none placeholder:text-ink/35 focus:border-ink"
                />
              </label>

              <label className="block">
                <span className="eyebrow text-ink/60">Note (optional)</span>
                <textarea
                  name="note"
                  rows={2}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Lalamove address, shoot plans, etc."
                  className="mt-2 w-full resize-none rounded-xl border border-ink/20 bg-cream px-4 py-3 text-[15px] outline-none placeholder:text-ink/35 focus:border-ink"
                />
              </label>

              <label className="flex items-start gap-3 text-sm leading-relaxed text-ink/80">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(event) => {
                    setAgreed(event.target.checked);
                    if (error) setError(null);
                  }}
                  className="mt-0.5 h-4 w-4 accent-[#4a382c]"
                />
                <span>
                  I&apos;ve read the{" "}
                  <button
                    type="button"
                    onClick={() => leaveTo("terms")}
                    className="underline underline-offset-4 hover:text-ink"
                  >
                    T&amp;Cs
                  </button>{" "}
                  and the RM50 deposit terms.
                </span>
              </label>
            </div>
          ) : null}
        </div>

        {items.length > 0 ? (
          <div
            className="shrink-0 border-t border-ink/10 px-6 pt-4"
            style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
          >
            <div className="flex items-end justify-between gap-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink/60">
                <p>Rental RM{totals.rentalSubtotal}</p>
                <p>Deposit RM{totals.deposit}</p>
              </div>
              <p className="font-display text-[2rem] leading-none">
                RM{totals.total}
              </p>
            </div>
            <p className="mt-1 text-xs text-ink/60">
              RM{totals.deposit} deposit to lock the dates · RM
              {totals.rentalSubtotal} paid at pickup.
            </p>

            {error ? (
              <p role="alert" className="mt-3 text-xs text-[#a33a2b]">
                {error}
              </p>
            ) : null}

            <div className="mt-4 space-y-2">
              {canSend ? (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={PRIMARY_BUTTON}
                >
                  Book on WhatsApp
                  <ArrowUpRight size={15} />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleBlockedSend}
                  aria-disabled="true"
                  className={`${PRIMARY_BUTTON} opacity-55`}
                >
                  Book on WhatsApp
                  <ArrowUpRight size={15} />
                </button>
              )}

              <button
                type="button"
                onClick={handleCopy}
                disabled={!message}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-ink/20 font-mono text-[11px] uppercase tracking-[0.14em] text-ink transition-colors hover:bg-mustard disabled:opacity-40"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? "Copied" : "Copy message"}
              </button>
            </div>

            <p className="mt-3 text-center text-[11px] leading-relaxed text-ink/55">
              Aliya replies on WhatsApp to confirm the dates, then sends the
              DuitNow QR for the RM50 deposit per kit. Kits share one calendar,
              so bag dates can&apos;t overlap.
            </p>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
