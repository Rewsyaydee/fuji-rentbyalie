import type Lenis from "lenis";

let lenisInstance: Lenis | null = null;

export function setLenis(instance: Lenis | null): void {
  lenisInstance = instance;
}

export function getLenis(): Lenis | null {
  return lenisInstance;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function scrollToId(id: string, offset = -64): void {
  if (typeof document === "undefined") return;
  const target = document.getElementById(id);
  if (!target) return;
  if (lenisInstance) {
    lenisInstance.scrollTo(target, { offset, duration: 1.1 });
  } else {
    target.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  }
}

export function scrollToTop(): void {
  if (lenisInstance) lenisInstance.scrollTo(0, { duration: 1.1 });
  else if (typeof window !== "undefined") {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }
}

export function lockScroll(): void {
  lenisInstance?.stop();
  if (typeof document !== "undefined") {
    document.documentElement.classList.add("scroll-locked");
  }
}

export function unlockScroll(): void {
  lenisInstance?.start();
  if (typeof document !== "undefined") {
    document.documentElement.classList.remove("scroll-locked");
  }
}
