"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HERO, HERO_CALLOUTS } from "@/data/site";
import { lcdScreenRect } from "@/lib/heroMath";
import HeroIntro from "./HeroIntro";

const HeroCameraScene = dynamic(() => import("./HeroCameraScene"), {
  ssr: false,
});

const CALLOUT_POSITIONS: Record<string, string> = {
  lens: "left-[4%] top-[36%] md:left-[7%] md:top-[38%]",
  flash: "right-[3%] top-[34%] md:right-[6%] md:top-[36%]",
  batteries: "left-[3%] top-[68%] md:left-[7%] md:top-[68%]",
  storage: "right-[3%] top-[70%] md:right-[6%] md:top-[70%]",
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const phase = (p: number, a: number, b: number) =>
  clamp01((p - a) / Math.max(0.0001, b - a));
const smooth = (p: number, a: number, b: number) => {
  const t = phase(p, a, b);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Pinned 320vh hero. A single ScrollTrigger progress value drives everything:
 *   0.00–0.18  headline + controls blur away, photo stays full-bleed
 *   0.18–0.25  brief beat
 *   0.25–0.45  DOM photo shrinks and match-frames into the camera's rear LCD
 *   0.45–0.62  camera orbits 0.62 rad, LCD flash-swaps to the second photo
 *   0.62–0.85  HUD callouts, pointer parallax
 *   0.85–1.00  camera exits upward as the canvas fades
 */
export default function HeroStage() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const uiRef = useRef<HTMLDivElement>(null);
  const calloutRefs = useRef<Array<HTMLDivElement | null>>([]);
  const progressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [inView, setInView] = useState(true);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const section = sectionRef.current;
    if (!section) return;

    const render = (p: number) => {
      progressRef.current = p;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const rect = lcdScreenRect(vw / Math.max(1, vh));

      // 1 — intro copy dissolves
      const ui = smooth(p, 0.02, 0.19);
      if (uiRef.current) {
        uiRef.current.style.opacity = String(1 - ui);
        uiRef.current.style.filter = `blur(${ui * 16}px)`;
        uiRef.current.style.transform = `translate3d(0, ${-ui * 28}px, 0)`;
        uiRef.current.style.pointerEvents = p > 0.08 ? "none" : "auto";
      }

      // 2 — photo shrinks into the LCD rectangle
      const shrink = smooth(p, 0.25, 0.45);
      const photoOpacity = 1 - smooth(p, 0.4, 0.445);
      if (photoRef.current) {
        const cx = lerp(0.5, rect.cx, shrink);
        const cy = lerp(0.5, rect.cy, shrink);
        const w = lerp(1, rect.w, shrink);
        const h = lerp(1, rect.h, shrink);
        photoRef.current.style.transform = `translate3d(${(cx - 0.5) * vw}px, ${
          (cy - 0.5) * vh
        }px, 0) scale(${w}, ${h})`;
        photoRef.current.style.borderRadius = `${shrink * 10}px`;
        photoRef.current.style.opacity = String(photoOpacity);
        photoRef.current.style.visibility =
          photoOpacity <= 0.001 ? "hidden" : "visible";
      }

      // 3 — canvas fades in behind, then out at the end of the section
      const canvasIn = smooth(p, 0.28, 0.39);
      const canvasOut = 1 - smooth(p, 0.93, 0.995);
      const canvasOpacity = canvasIn * canvasOut;
      if (canvasRef.current) {
        canvasRef.current.style.opacity = String(canvasOpacity);
        canvasRef.current.style.visibility =
          canvasOpacity <= 0.001 ? "hidden" : "visible";
      }

      // 4 — HUD callouts
      const callout = smooth(p, 0.64, 0.72) * (1 - smooth(p, 0.86, 0.92));
      for (const el of calloutRefs.current) {
        if (el) el.style.opacity = String(callout);
      }
    };

    render(0);

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => render(self.progress),
      onRefresh: (self) => render(self.progress),
    });

    const onResize = () => render(progressRef.current);
    window.addEventListener("resize", onResize);
    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 150);

    const observer = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? true),
      { threshold: 0 },
    );
    observer.observe(section);

    return () => {
      trigger.kill();
      window.removeEventListener("resize", onResize);
      window.clearTimeout(refreshTimer);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      pointerRef.current = {
        x: (event.clientX / window.innerWidth) * 2 - 1,
        y: (event.clientY / window.innerHeight) * 2 - 1,
      };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <section
      ref={sectionRef}
      id="top"
      className="relative h-[320vh] bg-cream"
      aria-label="Fuji.rentbyAlie — Fujifilm X-M5 and X-T30 II rental kits"
    >
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        <div
          ref={canvasRef}
          className="absolute inset-0 z-0 opacity-0"
          aria-hidden
        >
          {inView ? (
            <HeroCameraScene
              progressRef={progressRef}
              pointerRef={pointerRef}
            />
          ) : null}
        </div>

        <div
          ref={photoRef}
          className="absolute inset-0 z-10 overflow-hidden will-change-transform"
          aria-hidden
        >
          <Image
            src={HERO.image}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
            draggable={false}
          />
        </div>

        <div ref={uiRef} className="absolute inset-0 z-20 will-change-transform">
          <HeroIntro />
        </div>

        {HERO_CALLOUTS.map((callout, index) => (
          <div
            key={callout.id}
            ref={(el) => {
              calloutRefs.current[index] = el;
            }}
            aria-hidden
            className={`pointer-events-none absolute z-30 hidden items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ink sm:flex ${
              CALLOUT_POSITIONS[callout.id] ?? ""
            }`}
            style={{ opacity: 0 }}
          >
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-ink/40 bg-cream/90 text-[9px]">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="rounded-full border border-ink/20 bg-cream/85 px-3 py-1.5 whitespace-nowrap backdrop-blur-sm">
              {callout.text}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
