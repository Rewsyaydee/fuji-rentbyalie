"use client";

import Image from "next/image";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { HERO } from "@/data/site";
import { scrollToId } from "@/lib/scroll";

/** Copy + controls for the opening hero frame (shared by the 3D stage and the static fallback). */
export default function HeroIntro() {
  return (
    <div className="relative h-full w-full">
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(to_top,rgba(35,25,17,0.84)_0%,rgba(35,25,17,0.26)_46%,rgba(35,25,17,0.5)_100%)]"
      />

      <div className="relative flex h-full flex-col justify-between px-5 pb-8 pt-24 md:px-10 md:pb-10 md:pt-32">
        <div>
          <p className="eyebrow inline-flex items-center gap-2 rounded-full border border-cream/35 bg-ink/30 px-3 py-1.5 text-cream backdrop-blur-sm">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-mustard" />
            {HERO.eyebrow}
          </p>

          <h1 className="mt-5 max-w-[15ch] font-display text-[clamp(2.8rem,8.6vw,7.2rem)] leading-[0.92] tracking-[-0.015em] text-cream [text-shadow:0_2px_28px_rgba(20,12,6,0.35)]">
            {HERO.line1}
            <br />
            <em className="italic">{HERO.line2}</em>
          </h1>
        </div>

        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-cream/90">
              {HERO.pill}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => scrollToId("availability")}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-mustard px-6 font-mono text-[11px] uppercase tracking-[0.14em] text-ink transition-colors hover:bg-cream"
              >
                {HERO.ctaPrimary}
                <ArrowUpRight size={15} />
              </button>
              <button
                type="button"
                onClick={() => scrollToId("raw-shots")}
                className="inline-flex h-12 items-center rounded-full border border-cream/60 px-6 font-mono text-[11px] uppercase tracking-[0.14em] text-cream transition-colors hover:bg-cream hover:text-ink"
              >
                {HERO.ctaSecondary}
              </button>
            </div>
          </div>

          <div className="hidden items-center gap-3 text-cream/80 md:flex">
            <span className="eyebrow">Scroll</span>
            <ArrowDown size={14} />
          </div>
        </div>
      </div>

      {/* Film label — desktop dressing */}
      <div className="pointer-events-none absolute right-10 top-28 hidden items-center gap-3 rounded-2xl border border-cream/25 bg-ink/30 p-2.5 pr-4 text-cream backdrop-blur-md md:flex">
        <div className="relative h-14 w-20 overflow-hidden rounded-lg">
          <Image
            src="/images/gallery/sunset/sunset-02.webp"
            alt=""
            fill
            sizes="80px"
            className="object-cover"
          />
        </div>
        <div className="font-mono text-[10px] uppercase leading-relaxed tracking-[0.16em]">
          <p>RAW · SOOC</p>
          <p className="text-cream/70">X-M5 / 15–45MM</p>
        </div>
      </div>

      {/* Rate sticker */}
      <div className="pointer-events-none absolute right-[6%] top-[42%] hidden h-24 w-24 rotate-6 items-center justify-center rounded-full bg-mustard text-center font-mono text-[10px] font-semibold uppercase leading-[1.35] tracking-[0.1em] text-ink shadow-[0_10px_30px_-12px_rgba(0,0,0,0.55)] outline outline-1 outline-offset-[-9px] outline-ink/25 lg:flex">
        <span>
          From
          <br />
          RM55
          <br />
          /day
        </span>
      </div>
    </div>
  );
}
