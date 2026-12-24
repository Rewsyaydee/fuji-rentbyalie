"use client";

import { useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { SITE } from "@/data/site";
import HeroStatic from "./HeroStatic";

const HeroStage = dynamic(() => import("./HeroStage"), { ssr: false });

const noopSubscribe = () => () => {};

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")),
    );
  } catch {
    return false;
  }
}

let stageSnapshot: boolean | undefined;

function shouldUseStage(): boolean {
  if (stageSnapshot !== undefined) return stageSnapshot;
  if (SITE.heroMode === "static") {
    stageSnapshot = false;
  } else if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    stageSnapshot = false;
  } else {
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    stageSnapshot = connection?.saveData
      ? false
      : SITE.heroMode === "3d" || supportsWebGL();
  }
  return stageSnapshot;
}

/**
 * Chooses between the pinned 3D hero stage and the static fallback.
 * Starts static on the server, then upgrades after hydration only when the
 * device can handle it and the visitor hasn't asked for reduced motion.
 */
export default function Hero() {
  const stage = useSyncExternalStore(noopSubscribe, shouldUseStage, () => false);
  return stage ? <HeroStage /> : <HeroStatic />;
}
