"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

const noopSubscribe = () => () => {};

function cursorIsEnabled() {
  return (
    window.matchMedia("(pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Small "drag" bubble that follows the pointer only over elements marked
 * with data-cursor="drag" (Raw Shots strip, SOOC slider). Fine pointers only.
 */
export default function CustomCursor() {
  const enabled = useSyncExternalStore(
    noopSubscribe,
    cursorIsEnabled,
    () => false,
  );
  const [label, setLabel] = useState<string | null>(null);
  const x = useMotionValue(-200);
  const y = useMotionValue(-200);
  const springX = useSpring(x, { stiffness: 500, damping: 42, mass: 0.35 });
  const springY = useSpring(y, { stiffness: 500, damping: 42, mass: 0.35 });

  useEffect(() => {
    if (!enabled) return;

    const onMove = (event: PointerEvent) => {
      x.set(event.clientX);
      y.set(event.clientY);
      const target = event.target as Element | null;
      const hit = target?.closest?.("[data-cursor]");
      setLabel(hit ? hit.getAttribute("data-cursor-label") || "Drag" : null);
    };
    const onLeave = () => setLabel(null);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[95]"
      style={{ x: springX, y: springY }}
    >
      <div
        className={`-ml-8 -mt-8 flex h-16 w-16 items-center justify-center rounded-full border border-ink/15 bg-mustard font-mono text-[10px] uppercase tracking-[0.16em] text-ink transition-all duration-200 ${
          label ? "scale-100 opacity-100" : "scale-50 opacity-0"
        }`}
      >
        {label}
      </div>
    </motion.div>
  );
}
