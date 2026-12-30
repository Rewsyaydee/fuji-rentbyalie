"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { GALLERY, GALLERY_FILTERS, type GalleryFilterId } from "@/data/site";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import Reveal from "./Reveal";

interface DragState {
  active: boolean;
  startX: number;
  startScroll: number;
  moved: boolean;
}

export default function ArchiveCarousel() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState>({
    active: false,
    startX: 0,
    startScroll: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const [filter, setFilter] = useState<GalleryFilterId>("all");
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);

  const shots = useMemo(
    () =>
      filter === "all"
        ? GALLERY
        : GALLERY.filter((image) => image.category === filter),
    [filter],
  );

  // Kick off the one-time "develop" animation when the section scrolls in.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const onTrackScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const centre = track.scrollLeft + track.clientWidth / 2;
    const cards = Array.from(
      track.querySelectorAll<HTMLElement>("[data-card]"),
    );
    let best = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    cards.forEach((card, index) => {
      const cardCentre = card.offsetLeft + card.offsetWidth / 2;
      const distance = Math.abs(cardCentre - centre);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = index;
      }
    });
    setActive(best);
  }, []);

  const nudge = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>("[data-card]");
    const amount = card ? card.offsetWidth + 16 : 340;
    track.scrollBy({ left: direction * amount, behavior: "smooth" });
  };

  const changeFilter = (next: GalleryFilterId) => {
    if (next === filter) return;
    setFilter(next);
    setActive(0);
    setLightbox(null);
  };

  // Mouse drag-to-scroll. Touch devices already scroll natively.
  // Capture is only taken once the pointer actually moves, so a plain click
  // still lands on the frame button underneath (and opens the lightbox).
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const track = trackRef.current;
    if (!track) return;
    dragRef.current = {
      active: true,
      startX: event.clientX,
      startScroll: track.scrollLeft,
      moved: false,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    const drag = dragRef.current;
    if (!track || !drag.active) return;
    const delta = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(delta) > 4) {
      drag.moved = true;
      try {
        track.setPointerCapture(event.pointerId);
      } catch {
        // pointer may already be gone; dragging still works without capture
      }
    }
    if (drag.moved) track.scrollLeft = drag.startScroll - delta;
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    const drag = dragRef.current;
    if (!track || !drag.active) return;
    drag.active = false;
    if (track.hasPointerCapture(event.pointerId)) {
      track.releasePointerCapture(event.pointerId);
    }
    if (drag.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
  };

  const lightboxOpen = lightbox !== null;

  useEffect(() => {
    if (!lightboxOpen) return;
    lockScroll();
    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightbox(null);
      } else if (event.key === "ArrowRight") {
        setLightbox((current) =>
          current === null ? current : (current + 1) % shots.length,
        );
      } else if (event.key === "ArrowLeft") {
        setLightbox((current) =>
          current === null
            ? current
            : (current - 1 + shots.length) % shots.length,
        );
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      unlockScroll();
    };
  }, [lightboxOpen, shots.length]);

  const stepLightbox = (direction: 1 | -1) => {
    setLightbox((current) =>
      current === null
        ? current
        : (current + direction + shots.length) % shots.length,
    );
  };

  const currentShot = lightbox !== null ? shots[lightbox] : null;

  return (
    <section
      ref={sectionRef}
      id="raw-shots"
      className="relative scroll-mt-24 overflow-hidden bg-ink py-20 text-cream md:py-28"
      aria-label="Raw Shots — real photos from the X-M5"
    >
      <div className="shell">
        <Reveal className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-cream/55">03 — Raw Shots</p>
            <h2 className="mt-4 max-w-2xl font-display text-[clamp(2.6rem,5.6vw,5rem)] leading-[0.95] tracking-[-0.01em]">
              Straight from
              <br />
              <em className="italic">the card.</em>
            </h2>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-cream/70">
              Fifteen real frames from the X-M5 — winter, sunset and greens. No
              presets, no Lightroom; this is the colour that comes off the card.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {GALLERY_FILTERS.map((item) => {
              const isActive = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => changeFilter(item.id)}
                  aria-pressed={isActive}
                  className={`rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                    isActive
                      ? "border-mustard bg-mustard text-ink"
                      : "border-cream/25 text-cream/80 hover:border-cream/60 hover:text-cream"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </Reveal>

        <div className="mt-8 flex items-center justify-between gap-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-cream/60">
            Drag the strip · tap a frame to enlarge
          </p>
          <div className="flex items-center gap-4">
            <span className="shrink-0 whitespace-nowrap font-mono text-[11px] tracking-[0.14em] text-cream/70">
              {String(active + 1).padStart(2, "0")} /{" "}
              {String(shots.length).padStart(2, "0")}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => nudge(-1)}
                aria-label="Previous frame"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-cream/25 transition-colors hover:border-cream hover:bg-cream hover:text-ink"
              >
                <ArrowLeft size={15} />
              </button>
              <button
                type="button"
                onClick={() => nudge(1)}
                aria-label="Next frame"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-cream/25 transition-colors hover:border-cream hover:bg-cream hover:text-ink"
              >
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        key={filter}
        ref={trackRef}
        data-cursor="drag"
        data-cursor-label="Drag"
        onScroll={onTrackScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-pl-5 px-5 pb-6 md:gap-6 md:scroll-pl-10 md:px-10"
      >
        {shots.map((image, index) => {
          const isActive = active === index;
          return (
            <button
              key={`${filter}-${image.id}`}
              type="button"
              data-card
              data-active={isActive}
              onClick={() => {
                if (suppressClickRef.current) return;
                setLightbox(index);
              }}
              aria-label={`Open ${image.caption} in the viewer`}
              style={
                {
                  "--develop-delay": `${Math.min(index, 7) * 70}ms`,
                } as CSSProperties
              }
              className={`group relative shrink-0 snap-start overflow-hidden rounded-2xl border border-cream/15 bg-[#2b221c] text-left transition-shadow duration-300 ${
                image.portrait
                  ? "aspect-[3/4] w-[64vw] sm:w-[300px] md:w-[330px]"
                  : "aspect-[4/3] w-[84vw] sm:w-[440px] md:w-[500px]"
              } ${seen ? "film-develop" : ""}`}
            >
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes="(min-width: 768px) 500px, 84vw"
                className="object-cover transition-transform duration-700 ease-out group-data-[active=true]:scale-[1.05]"
                draggable={false}
              />
              <span
                aria-hidden
                className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent p-4 pt-14"
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream/70">
                  Frame {String(index + 1).padStart(2, "0")} · {image.category}
                </span>
                <span className="mt-1 block font-display text-[1.35rem] leading-tight text-cream">
                  {image.caption}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {currentShot ? (
          <motion.div
            className="fixed inset-0 z-[70] flex flex-col bg-[#1f1813] text-cream"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            role="dialog"
            aria-modal="true"
            aria-label={`Raw shot: ${currentShot.caption}`}
          >
            <div className="shell flex h-16 shrink-0 items-center justify-between gap-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-cream/70">
                {String((lightbox ?? 0) + 1).padStart(2, "0")} /{" "}
                {String(shots.length).padStart(2, "0")} · {currentShot.category}
              </p>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Close viewer"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-cream/25 transition-colors hover:bg-cream hover:text-ink"
              >
                <X size={18} />
              </button>
            </div>

            <div className="relative flex-1 px-4 pb-2 md:px-10">
              <motion.div
                key={currentShot.id}
                className="relative mx-auto h-full w-full max-w-6xl"
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.15}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -60) stepLightbox(1);
                  else if (info.offset.x > 60) stepLightbox(-1);
                }}
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
              >
                <Image
                  src={currentShot.src}
                  alt={currentShot.alt}
                  fill
                  sizes="100vw"
                  className="pointer-events-none object-contain"
                  priority
                />
              </motion.div>
            </div>

            <div className="shell flex shrink-0 flex-col gap-4 pb-6 pt-2 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="font-display text-[1.6rem] leading-tight">
                  {currentShot.caption}
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-cream/55">
                  Fujifilm X-M5 · XC 15–45mm · SOOC
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => stepLightbox(-1)}
                  aria-label="Previous frame"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-cream/25 px-5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors hover:bg-cream hover:text-ink"
                >
                  <ArrowLeft size={15} /> Prev
                </button>
                <button
                  type="button"
                  onClick={() => stepLightbox(1)}
                  aria-label="Next frame"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-cream/25 px-5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors hover:bg-cream hover:text-ink"
                >
                  Next <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
