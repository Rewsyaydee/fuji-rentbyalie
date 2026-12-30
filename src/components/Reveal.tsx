"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

void ScrollTrigger;

export interface RevealProps {
  children: ReactNode;
  /** Element to render — defaults to a div. */
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  /** Reveal each direct child in sequence instead of the wrapper as a whole. */
  stagger?: boolean;
  /** Vertical travel in px (transform only — no layout or filter animation). */
  y?: number;
  delay?: number;
  /** Viewport start position passed to ScrollTrigger, e.g. "top 85%". */
  start?: string;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Lightweight one-shot scroll reveal. The server renders children fully
 * visible, and GSAP only hides + tweens them in a layout effect on capable
 * clients. If JS/GSAP fails, or the visitor prefers reduced motion, the
 * content simply stays put.
 */
export default function Reveal({
  children,
  as: Tag = "div",
  className,
  style,
  stagger = false,
  y = 22,
  delay = 0,
  start = "top 86%",
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion() || typeof gsap === "undefined") return;

    const targets: Element[] = stagger
      ? Array.from(el.children)
      : [el as Element];
    if (targets.length === 0) return;

    let tween: gsap.core.Tween | null = null;
    try {
      gsap.registerPlugin(ScrollTrigger);
      tween = gsap.fromTo(
        targets,
        { opacity: 0, y },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          delay,
          ease: "power3.out",
          stagger: stagger ? 0.07 : 0,
          clearProps: "opacity,transform",
          scrollTrigger: {
            trigger: el,
            start,
            once: true,
          },
        },
      );
    } catch {
      // If anything goes wrong, make sure content is not left invisible.
      gsap.set(targets, { clearProps: "opacity,transform" });
    }

    return () => {
      if (tween?.scrollTrigger) tween.scrollTrigger.kill();
      tween?.kill();
      gsap.set(targets, { clearProps: "opacity,transform" });
    };
  }, [stagger, y, delay, start]);

  return (
    <Tag
      ref={ref}
      data-reveal-block=""
      className={className}
      style={style}
    >
      {children}
    </Tag>
  );
}
