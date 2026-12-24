"use client";

import { useCallback, useEffect, useState } from "react";
import { Menu, ShoppingBag, X } from "lucide-react";
import { NAV_LINKS, SITE } from "@/data/site";
import { lockScroll, scrollToId, scrollToTop, unlockScroll } from "@/lib/scroll";
import { useBooking } from "@/components/booking/BookingProvider";
import Wordmark from "./Wordmark";
import InstagramIcon from "./icons/InstagramIcon";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { count, openBag } = useBooking();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    lockScroll();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unlockScroll();
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const go = useCallback(
    (href: string) => {
      const wasOpen = menuOpen;
      setMenuOpen(false);
      window.setTimeout(
        () => scrollToId(href.replace("#", "")),
        wasOpen ? 120 : 0,
      );
    },
    [menuOpen],
  );

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
          scrolled
            ? "border-b border-ink/10 bg-cream/90 backdrop-blur-md"
            : "border-b border-transparent bg-gradient-to-b from-cream/90 via-cream/55 to-transparent"
        }`}
      >
        <div className="shell flex h-16 items-center justify-between gap-4 md:h-[72px]">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              scrollToTop();
            }}
            aria-label="Fuji.rentbyAlie — back to top"
            className="shrink-0 text-left"
          >
            <Wordmark />
          </button>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(event) => {
                  event.preventDefault();
                  go(link.href);
                }}
                className="eyebrow text-ink/70 transition-colors hover:text-ink"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={SITE.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Instagram @${SITE.instagram}`}
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-ink/15 transition-colors hover:bg-mustard sm:inline-flex"
            >
              <InstagramIcon size={16} />
            </a>

            <button
              type="button"
              onClick={openBag}
              aria-label={`Open booking bag — ${count} ${count === 1 ? "item" : "items"}`}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-ink px-3.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors hover:bg-mustard"
            >
              <ShoppingBag size={14} strokeWidth={1.75} />
              <span className="hidden sm:inline">Bag</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] leading-none text-cream">
                {count}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 lg:hidden"
            >
              <Menu size={18} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-[60] flex flex-col bg-cream lg:hidden"
        >
          <div className="shell flex h-16 items-center justify-between md:h-[72px]">
            <Wordmark />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/15"
            >
              <X size={18} strokeWidth={1.75} />
            </button>
          </div>

          <nav
            className="shell flex flex-1 flex-col justify-center gap-0"
            aria-label="Mobile"
          >
            {NAV_LINKS.map((link, index) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(event) => {
                  event.preventDefault();
                  go(link.href);
                }}
                className="flex items-baseline justify-between border-b border-ink/10 py-4 font-display text-[2.3rem] leading-none"
              >
                <span>{link.label}</span>
                <span className="font-mono text-[11px] tracking-[0.2em] text-ink/45">
                  0{index + 1}
                </span>
              </a>
            ))}
          </nav>

          <div className="shell flex items-center justify-between pb-8 text-sm text-ink/70">
            <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer">
              @{SITE.instagram}
            </a>
            <a href={`tel:+${SITE.whatsapp}`}>+{SITE.whatsapp}</a>
          </div>
        </div>
      ) : null}
    </>
  );
}
