"use client";

import { useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useMotionValue } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { PRIMARY_CAMERA, RENTABLE_CAMERAS } from "@/data/cameras";
import { scrollToId } from "@/lib/scroll";
import Reveal from "./Reveal";

export default function FleetSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [pinned, setPinned] = useState(0);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const activeIndex = hovered ?? pinned;
  const activeRow = PRIMARY_CAMERA.kitRows[activeIndex];
  const secondaryKit = RENTABLE_CAMERAS[1];

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    x.set(event.clientX - rect.left);
    y.set(event.clientY - rect.top);
  };

  return (
    <section
      ref={sectionRef}
      id="fleet"
      onPointerMove={onPointerMove}
      className="relative scroll-mt-24 bg-cream py-24 md:py-32"
      aria-label="The Fujifilm rental kits — X-M5 and X-T30 II"
    >
      <div className="shell">
        <Reveal className="flex flex-col gap-6 border-b border-ink/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-ink/55">02 — The kit</p>
            <h2 className="mt-4 max-w-xl font-display text-[clamp(2.6rem,5.4vw,4.8rem)] leading-[0.95] tracking-[-0.01em]">
              Every item in the bag.
              <br />
              <em className="italic">Nothing else to chase.</em>
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em]">
              <span className="h-1.5 w-1.5 rounded-full bg-mustard" />
              Two kits · 1 unit each
            </span>
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-ink/50 md:inline">
              Hover a row
            </span>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14">
          {/* Flat-lay + hotspots */}
          <Reveal className="min-w-0">
            <div className="relative overflow-hidden rounded-[28px] border border-ink/15 bg-cream-deep">
              <div className="relative aspect-[16/10]">
                <Image
                  src={PRIMARY_CAMERA.image}
                  alt="Flat-lay of the Fujifilm X-M5 rental kit: camera, lens, flash, batteries, SD card, bag and strap"
                  fill
                  sizes="(min-width: 1024px) 56vw, 100vw"
                  className="object-cover"
                />
                {PRIMARY_CAMERA.kitRows.map((row, index) => {
                  const active = activeIndex === index;
                  return (
                    <button
                      key={row.id}
                      type="button"
                      aria-label={`${row.title}: ${row.description}`}
                      onClick={() => setPinned(index)}
                      onMouseEnter={() => setHovered(index)}
                      onMouseLeave={() => setHovered(null)}
                      className={`absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border font-mono text-[10px] transition-all duration-200 ${
                        active
                          ? "scale-110 border-ink bg-mustard text-ink shadow-md"
                          : "border-ink/30 bg-cream/85 text-ink/70 hover:border-ink hover:bg-cream"
                      }`}
                      style={{ left: `${row.hotspot.x}%`, top: `${row.hotspot.y}%` }}
                    >
                      {row.index}
                    </button>
                  );
                })}
                <span className="pointer-events-none absolute left-4 top-4 rounded-full border border-ink/15 bg-cream/85 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] backdrop-blur-sm">
                  X-M5 kit flat-lay · 5 items
                </span>
              </div>
            </div>

            <ul className="mt-5 grid gap-1.5 sm:grid-cols-2">
              {PRIMARY_CAMERA.quotes.map((quote) => (
                <li key={quote} className="flex items-start gap-2 text-sm text-ink/75">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-mustard" />
                  {quote}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-ink/60">{PRIMARY_CAMERA.rule}</p>
          </Reveal>

          {/* Hover rows */}
          <Reveal className="min-w-0" delay={0.08}>
            <div className="border-t border-ink/15">
              {PRIMARY_CAMERA.kitRows.map((row, index) => {
                const active = activeIndex === index;
                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => setPinned(index)}
                    onMouseEnter={() => setHovered(index)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(index)}
                    onBlur={() => setHovered(null)}
                    aria-pressed={pinned === index}
                    className={`group block w-full border-b border-ink/15 px-3 py-5 text-left transition-colors duration-200 ${
                      active ? "bg-mustard/20" : "hover:bg-cream-deep/50"
                    }`}
                  >
                    <span className="flex items-start gap-4">
                      <span className="mt-1 font-mono text-[11px] tracking-[0.14em] text-ink/50">
                        {row.index}
                      </span>
                      <span className="flex-1">
                        <span className="flex items-center justify-between gap-3">
                          <span className="font-display text-[1.65rem] leading-none">
                            {row.title}
                          </span>
                          <ArrowUpRight
                            size={16}
                            className={`shrink-0 transition-transform duration-200 ${
                              active
                                ? "translate-x-0 opacity-100"
                                : "-translate-x-1 opacity-0"
                            }`}
                          />
                        </span>
                        <span className="mt-1.5 block text-sm leading-relaxed text-ink/70">
                          {row.description}
                        </span>

                        {active ? (
                          <span className="relative mt-4 block aspect-[4/3] w-full overflow-hidden rounded-2xl border border-ink/10 lg:hidden">
                            <Image
                              src={row.image}
                              alt={row.title}
                              fill
                              sizes="90vw"
                              className="object-cover"
                            />
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {secondaryKit ? (
              <div className="mt-5 rounded-2xl border border-ink/15 bg-cream-deep/45 p-4 md:p-5">
                <p className="eyebrow text-ink/55">Also in the fleet</p>
                <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-display text-[1.55rem] leading-none">
                    {secondaryKit.name}
                  </p>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink/55">
                    from RM{secondaryKit.fromPrice}/day
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink/70">
                  {secondaryKit.quotes.join(" · ")}. Same rate card as the X-M5
                  and the same live calendar.
                </p>
              </div>
            ) : null}

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => scrollToId("availability")}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 font-mono text-[11px] uppercase tracking-[0.14em] text-cream transition-colors hover:bg-ink-soft"
              >
                Check dates
                <ArrowUpRight size={15} />
              </button>
              <p className="max-w-xs text-sm text-ink/65">
                One unit per kit and one shared calendar. The first paid RM50
                deposit locks the dates.
              </p>
            </div>
          </Reveal>
        </div>
      </div>

      {/* Floating preview card — follows the pointer over the list */}
      <AnimatePresence>
        {hovered !== null && activeRow ? (
          <motion.div
            key={activeRow.id}
            className="pointer-events-none absolute left-0 top-0 z-20 hidden lg:block"
            style={{ x, y }}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <div className="w-[210px] -translate-x-1/2 -translate-y-[112%] rotate-2 rounded-2xl border border-ink/15 bg-cream p-2.5 shadow-[0_24px_50px_-24px_rgba(74,56,44,0.65)]">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-cream-deep">
                <Image
                  src={activeRow.image}
                  alt={activeRow.title}
                  fill
                  sizes="210px"
                  className="object-cover"
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em]">
                <span>{activeRow.title}</span>
                <span className="text-ink/45">{activeRow.index} / 05</span>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
