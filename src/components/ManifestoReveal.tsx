"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MANIFESTO } from "@/data/site";

const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

type Token =
  | { kind: "word"; key: string; text: string }
  | { kind: "chip"; key: string; src: string; alt: string; suffix: string };

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function buildTokens(): Token[] {
  const tokens: Token[] = [];

  MANIFESTO.forEach((part, partIndex) => {
    if (part.type === "chip") {
      tokens.push({
        kind: "chip",
        key: `chip-${partIndex}`,
        src: part.src,
        alt: part.alt,
        suffix: "",
      });
      return;
    }

    let text = part.text;
    const punctuation = text.match(/^\s*([.,;:!?]+)\s*/);
    const previous = tokens[tokens.length - 1];
    if (punctuation && previous?.kind === "chip") {
      previous.suffix += punctuation[1];
      text = text.slice(punctuation[0].length);
    }

    text
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .forEach((word, wordIndex) => {
        tokens.push({
          kind: "word",
          key: `word-${partIndex}-${wordIndex}`,
          text: word,
        });
      });
  });

  return tokens;
}

/**
 * One-screen manifesto: every word fades up as the section is scrubbed
 * through, and the three inline photo capsules "develop" from grayscale.
 *
 * The paragraph renders fully visible on the server. On the client, a layout
 * effect "arms" the tokens before first paint so GSAP can scrub opacity and
 * transform only. No JS, failed GSAP or reduced-motion visitors just read the
 * finished paragraph.
 */
export default function ManifestoReveal() {
  const copyRef = useRef<HTMLParagraphElement>(null);
  const tokens = useMemo(() => buildTokens(), []);

  useIsoLayoutEffect(() => {
    const copy = copyRef.current;
    if (!copy) return;
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof gsap === "undefined"
    ) {
      return;
    }

    const items = Array.from(
      copy.querySelectorAll<HTMLElement>("[data-reveal]"),
    );
    if (items.length === 0) return;

    const render = (progress: number) => {
      const cursor = progress * (items.length + 3);
      items.forEach((item, index) => {
        const t = clamp01((cursor - index) / 1.4);
        if (item.dataset.reveal === "word") {
          item.style.opacity = String(0.14 + 0.86 * t);
        } else {
          // Opacity + transform only — no filter animation on photos.
          item.style.opacity = String(t);
          item.style.transform = `translate3d(0, ${(1 - t) * 10}%, 0) scale(${0.92 + 0.08 * t})`;
        }
      });
    };

    copy.dataset.armed = "true";
    render(0);

    let trigger: ScrollTrigger | null = null;
    try {
      gsap.registerPlugin(ScrollTrigger);
      trigger = ScrollTrigger.create({
        trigger: copy,
        start: "top 80%",
        end: "bottom 45%",
        onUpdate: (self) => render(self.progress),
        onRefresh: (self) => render(self.progress),
      });
    } catch {
      // GSAP failed mid-flight: drop the armed state so every word is visible.
      delete copy.dataset.armed;
      items.forEach((item) => {
        item.style.opacity = "";
        item.style.transform = "";
      });
      return;
    }

    return () => {
      trigger?.kill();
      delete copy.dataset.armed;
      items.forEach((item) => {
        item.style.opacity = "";
        item.style.transform = "";
      });
    };
  }, []);

  return (
    <section
      aria-label="About Fuji.rentbyAlie"
      className="relative border-y border-ink/10 bg-cream py-24 md:py-36"
    >
      <div className="shell">
        <div className="flex items-center justify-between gap-6 border-b border-ink/10 pb-6">
          <p className="eyebrow text-ink/55">01 — The desk</p>
          <p className="eyebrow text-ink/55">Straight out of camera</p>
        </div>

        <p
          ref={copyRef}
          data-manifesto=""
          className="mt-10 max-w-6xl font-display text-[clamp(1.9rem,3.9vw,3.6rem)] leading-[1.16] tracking-[-0.01em] text-ink md:mt-14"
        >
          {tokens.map((token) =>
            token.kind === "word" ? (
              <span
                key={token.key}
                data-reveal="word"
                className="mr-[0.22em] inline-block"
              >
                {token.text}
              </span>
            ) : (
              <span
                key={token.key}
                data-reveal="chip"
                className="mx-1 inline-flex items-end"
              >
                <span className="relative inline-block h-[0.78em] w-[1.45em] overflow-hidden rounded-full border border-ink/15 align-middle">
                  <Image
                    src={token.src}
                    alt={token.alt}
                    fill
                    sizes="140px"
                    className="object-cover"
                  />
                </span>
                {token.suffix ? (
                  <span className="font-display">{token.suffix}</span>
                ) : null}
              </span>
            ),
          )}
        </p>
      </div>
    </section>
  );
}
