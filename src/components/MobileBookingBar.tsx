"use client";

import { useEffect, useState } from "react";
import { useBooking } from "@/components/booking/BookingProvider";
import { scrollToId } from "@/lib/scroll";

/** Thumb-reach CTA that appears once the visitor is past the hero. */
export default function MobileBookingBar() {
  const [visible, setVisible] = useState(false);
  const { count, isOpen, openBag } = useBooking();

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 0.9);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible || isOpen) return null;

  return (
    <div
      className="fixed inset-x-3 bottom-3 z-40 md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-center justify-between gap-3 rounded-full border border-ink/15 bg-cream/95 py-2.5 pl-5 pr-2.5 shadow-[0_18px_40px_-22px_rgba(74,56,44,0.55)] backdrop-blur-md">
        <span className="eyebrow text-ink/70">X-M5 &amp; X-T30 II · from RM55/day</span>
        {count > 0 ? (
          <button
            type="button"
            onClick={openBag}
            className="rounded-full bg-ink px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-cream"
          >
            Bag · {count}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => scrollToId("availability")}
            className="rounded-full bg-ink px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-cream"
          >
            Check dates
          </button>
        )}
      </div>
    </div>
  );
}
