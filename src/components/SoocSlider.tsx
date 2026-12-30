"use client";

import {
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import Image from "next/image";
import { ChevronsLeftRight } from "lucide-react";
import { SOOC_PAIRS } from "@/data/site";
import { clamp } from "@/lib/dates";
import Reveal from "./Reveal";

const RAW_FILTER = "saturate(0.68) contrast(0.9) brightness(1.06)";
const SOOC_FILTER = "saturate(1.18) contrast(1.06)";

/** Before/after slider: flat RAW on the left of the line, SOOC JPEG on the right. */
export default function SoocSlider() {
  const frameRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const [pairIndex, setPairIndex] = useState(1);
  const [pos, setPos] = useState(50);

  const pair = SOOC_PAIRS[pairIndex];

  const setFromClientX = (clientX: number) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos(clamp(((clientX - rect.left) / rect.width) * 100, 2, 98));
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    setFromClientX(event.clientX);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    setFromClientX(event.clientX);
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setPos((value) => clamp(value - 4, 2, 98));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setPos((value) => clamp(value + 4, 2, 98));
    } else if (event.key === "Home") {
      event.preventDefault();
      setPos(2);
    } else if (event.key === "End") {
      event.preventDefault();
      setPos(98);
    }
  };

  return (
    <section
      aria-label="SOOC comparison slider"
      className="relative bg-cream py-24 md:py-32"
    >
      <div className="shell">
        <Reveal className="flex flex-col gap-6 border-b border-ink/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-ink/55">04 — SOOC</p>
            <h2 className="mt-4 max-w-xl font-display text-[clamp(2.6rem,5.4vw,4.8rem)] leading-[0.95] tracking-[-0.01em]">
              Flat file to
              <br />
              <em className="italic">finished colour.</em>
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-ink/70">
            Drag the line. The left is the flat RAW preview; the right is the
            JPEG that comes straight off the X-M5 card.
          </p>
        </Reveal>

        <Reveal className="mt-8 flex flex-wrap items-center gap-2" y={14}>
          {SOOC_PAIRS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setPairIndex(index);
                setPos(50);
              }}
              aria-pressed={pairIndex === index}
              className={`rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                pairIndex === index
                  ? "border-ink bg-ink text-cream"
                  : "border-ink/20 text-ink/75 hover:bg-mustard"
              }`}
            >
              {item.label}
            </button>
          ))}
        </Reveal>

        <Reveal className="mt-5 rounded-[28px] border border-ink/15 bg-cream-deep p-2 md:p-3" delay={0.05}>
          <div
            ref={frameRef}
            data-cursor="drag"
            data-cursor-label="Slide"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onDoubleClick={() => setPos(50)}
            style={{ touchAction: "pan-y" }}
            className="relative aspect-[4/5] w-full touch-pan-y select-none overflow-hidden rounded-[22px] bg-ink sm:aspect-[16/10]"
          >
            {/* SOOC — full image, right of the line */}
            <Image
              src={pair.src}
              alt={pair.alt}
              fill
              sizes="(min-width: 1024px) 80vw, 100vw"
              className="pointer-events-none object-cover"
              style={{ filter: SOOC_FILTER }}
              draggable={false}
            />

            {/* RAW — clipped to the left of the line */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
            >
              <Image
                src={pair.src}
                alt=""
                fill
                sizes="(min-width: 1024px) 80vw, 100vw"
                className="object-cover"
                style={{ filter: RAW_FILTER }}
                draggable={false}
              />
            </div>

            {/* Corner labels */}
            <span className="pointer-events-none absolute left-4 top-4 rounded-full border border-cream/40 bg-ink/45 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-cream backdrop-blur-sm">
              Flat RAW
            </span>
            <span className="pointer-events-none absolute right-4 top-4 rounded-full border border-ink/25 bg-cream/90 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-ink backdrop-blur-sm">
              SOOC
            </span>

            {/* Divider + handle */}
            <div
              role="slider"
              tabIndex={0}
              aria-label="Compare flat RAW and straight-out-of-camera"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(pos)}
              aria-valuetext={`${Math.round(pos)} percent RAW`}
              onKeyDown={onKeyDown}
              className="absolute inset-y-0 z-20 flex w-12 -translate-x-1/2 items-center justify-center"
              style={{ left: `${pos}%` }}
            >
              <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-cream/90" />
              <span className="relative flex h-11 w-11 items-center justify-center rounded-full border border-ink/20 bg-cream text-ink shadow-[0_10px_28px_-10px_rgba(0,0,0,0.6)]">
                <ChevronsLeftRight size={17} />
              </span>
            </div>
          </div>
        </Reveal>

        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-ink/50">
          {pair.label} · Fujifilm X-M5 · SOOC JPEG · drag or use ← → keys
        </p>
      </div>
    </section>
  );
}
