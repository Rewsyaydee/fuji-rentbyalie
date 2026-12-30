"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import {
  Aperture,
  Camera,
  Layers,
  Monitor,
  Sun,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import * as THREE from "three";
import { createStudioAudio } from "./audio";
import { initialState } from "./controller";
import { RIG_INFO } from "./rigs";
import StudioWorld, { type StudioApi } from "./StudioWorld";
import type {
  CameraView,
  RigKey,
  StudioQuality,
  StudioState,
} from "./types";

const VIEWS: Array<{ id: CameraView; label: string }> = [
  { id: "hero", label: "Hero" },
  { id: "lens", label: "Lens" },
  { id: "top", label: "Top" },
  { id: "rear", label: "Rear" },
  { id: "side", label: "Ports" },
];

function detectQuality(): StudioQuality {
  if (typeof window === "undefined") return "high";
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  return coarse || small || cores <= 4 || memory <= 4 ? "low" : "high";
}

function detectWebGL(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl")),
    );
  } catch {
    return false;
  }
}

const ACTION_BTN =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-full border px-3 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors disabled:cursor-not-allowed disabled:opacity-40";
const ACTION_IDLE =
  "border-white/15 text-white/75 hover:border-white/40 hover:bg-white/[0.06]";
const ACTION_ACTIVE = "border-mustard/70 bg-mustard/15 text-mustard";

export interface StudioViewerProps {
  rigKey: RigKey;
}

/**
 * Rates-section 3D studio viewer. Owns the WebGL canvas, the HUD overlays and
 * the curated control deck (view presets, Shoot/Flash/Explode/Lens/LCD/Hood,
 * aperture/focus/light sliders and opted-in SFX).
 */
export default function StudioViewer({ rigKey }: StudioViewerProps) {
  const info = RIG_INFO[rigKey];
  const isPreview = rigKey === "dslr";

  const [ui, setUi] = useState<StudioState>(() => initialState());
  const [view, setView] = useState<CameraView>("hero");
  const [sfx, setSfx] = useState(false);
  const [light, setLight] = useState(42);
  const [ready, setReady] = useState(false);
  const [webgl] = useState(detectWebGL);
  const reducedMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  const [quality, setQuality] = useState<StudioQuality>(detectQuality);
  const [dpr, setDpr] = useState(() =>
    typeof window === "undefined"
      ? 1
      : Math.min(window.devicePixelRatio || 1, detectQuality() === "low" ? 1 : 1.6),
  );

  const apiRef = useRef<StudioApi | null>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const audio = useMemo(() => createStudioAudio(false), []);
  useEffect(() => () => audio.dispose(), [audio]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const handleFlash = useCallback((opacity: number) => {
    if (flashRef.current) flashRef.current.style.opacity = String(opacity);
  }, []);

  const handleReady = useCallback(() => setReady(true), []);

  /* Safety net: never leave the first-paint veil up if GSAP's intro timeline
     is slowed by a throttled tab or software renderer. The rig itself is
     visible from its first frame, so revealing it early is safe. */
  useEffect(() => {
    if (!webgl || ready) return;
    const timer = window.setTimeout(() => setReady(true), 2400);
    return () => window.clearTimeout(timer);
  }, [webgl, ready]);

  const toggleSfx = () => {
    const next = !sfx;
    setSfx(next);
    audio.setEnabled(next);
    showToast(next ? "Shutter audio on" : "Audio muted");
  };

  const focusLabel =
    ui.focus > 0.96 ? "∞" : `${(0.45 + ui.focus * 5.55).toFixed(2)}m`;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.code === "Space") {
      event.preventDefault();
      apiRef.current?.triggerShutter();
    }
  };

  /* No WebGL (old device, blocked GPU, save-data browser): honest static panel. */
  if (!webgl) {
    return (
      <div className="relative flex h-full min-h-0 w-full flex-col justify-between overflow-hidden bg-[#07090d] p-5 text-white md:p-6">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_25%,rgba(232,207,105,0.16),transparent_60%),radial-gradient(70%_60%_at_80%_90%,rgba(56,189,248,0.12),transparent_65%)]"
        />
        <div className="relative">
          <p className="eyebrow text-white/40">3D studio unavailable</p>
          <h3 className="mt-2 font-display text-[clamp(1.55rem,2.3vw,2.15rem)] leading-none tracking-[-0.01em] text-white">
            {info.title}
          </h3>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white/50">
            {isPreview ? "50mm f/1.4 • Concept rig" : info.subtitle}
          </p>
          {isPreview ? (
            <span className="mt-3 inline-flex items-center rounded-full border border-mustard/50 bg-mustard/10 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-mustard">
              Preview only · not for rent
            </span>
          ) : null}
        </div>

        <div className="relative my-6 grid place-items-center">
          <div className="grid h-28 w-28 place-items-center rounded-full border border-white/15 bg-white/[0.04]">
            <Camera size={30} className="text-mustard" />
          </div>
        </div>

        <p className="relative text-sm leading-relaxed text-white/65">
          This device can&apos;t run the interactive 3D studio (WebGL is
          unavailable here). The full rate card, calculator and live calendar
          still work — and the X-M5 and X-T30 II are the kits you can rent.
        </p>
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="application"
      aria-label={`Interactive 3D studio — ${info.title}`}
      className="relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#07090d] text-white outline-none focus-visible:ring-2 focus-visible:ring-mustard/70"
    >
      <div className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing">
        <Canvas
          dpr={dpr}
          shadows="percentage"
          gl={{
            antialias: quality === "high",
            alpha: false,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.32,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
          camera={{
            fov: 35,
            near: 0.1,
            far: 80,
            position: [3.95, 2.36, 5.47],
          }}
          style={{ touchAction: "pan-y" }}
          frameloop="always"
        >
          <PerformanceMonitor
            onDecline={() => {
              setQuality("low");
              setDpr(1);
            }}
          />
          <StudioWorld
            rigKey={rigKey}
            quality={quality}
            audio={audio}
            apiRef={apiRef}
            onState={setUi}
            onView={setView}
            onToast={showToast}
            onFlash={handleFlash}
            onReady={handleReady}
            reducedMotion={reducedMotion}
          />
        </Canvas>
      </div>

      {/* Soft vignette so HUD text stays legible over the bloom highlights */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[5] bg-[radial-gradient(120%_90%_at_50%_35%,transparent_45%,rgba(3,5,9,0.55)_100%)]"
      />
      <div
        ref={flashRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 z-20 bg-white opacity-0 mix-blend-screen"
      />

      {/* HUD */}
      <div className="pointer-events-none relative z-10 flex items-start justify-between gap-4 p-5 md:p-6">
        <div>
          <p className="eyebrow text-white/40">Live 3D studio</p>
          <h3 className="mt-2 font-display text-[clamp(1.55rem,2.3vw,2.15rem)] leading-none tracking-[-0.01em] text-white">
            {info.title}
          </h3>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white/50">
            {isPreview ? "50mm f/1.4 • Concept rig" : info.subtitle}
          </p>
        </div>
        <div className="shrink-0 text-right font-mono text-[10px] uppercase tracking-[0.14em] text-white/55">
          <p>SHOTS: {String(ui.shutterCount).padStart(4, "0")}</p>
          <p className="mt-1 text-white/40">
            1/250 · f/{ui.aperture.toFixed(1)}
          </p>
          {isPreview ? (
            <span className="mt-2 inline-flex items-center rounded-full border border-mustard/50 bg-mustard/10 px-2.5 py-1 text-[9px] tracking-[0.12em] text-mustard">
              Preview only · not for rent
            </span>
          ) : null}
        </div>
      </div>

      {/* Toast */}
      <div
        aria-live="polite"
        className="pointer-events-none relative z-10 flex h-8 items-center justify-center px-4"
      >
        <span
          className={`rounded-full border border-white/15 bg-black/55 px-4 py-1.5 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-white/85 backdrop-blur-md transition-all duration-300 ${
            toast ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"
          }`}
        >
          {toast ?? "\u00a0"}
        </span>
      </div>

      {/* Control deck */}
      <div className="relative z-10 mt-auto p-3 sm:p-4 md:p-5">
        <div className="rounded-[22px] border border-white/10 bg-[#0a0d13]/85 p-3 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.9)] backdrop-blur-md md:p-4">
          {/* View presets + SFX */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Camera views"
            >
              {VIEWS.map((preset) => {
                const active = view === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => apiRef.current?.setView(preset.id)}
                    aria-pressed={active}
                    className={`h-8 rounded-full px-3 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors ${
                      active
                        ? "bg-white text-[#0a0d13]"
                        : "bg-white/[0.06] text-white/65 hover:bg-white/15 hover:text-white"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={toggleSfx}
              aria-pressed={sfx}
              aria-label={sfx ? "Mute studio sound effects" : "Enable studio sound effects"}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors ${
                sfx
                  ? "border-mustard/70 bg-mustard/15 text-mustard"
                  : "border-white/15 text-white/55 hover:border-white/35 hover:text-white"
              }`}
            >
              {sfx ? <Volume2 size={13} /> : <VolumeX size={13} />}
              {sfx ? "SFX on" : "Muted"}
            </button>
          </div>

          {/* Actions */}
          <div
            className="mt-3 flex flex-wrap gap-1.5 border-t border-white/10 pt-3"
            role="group"
            aria-label="Studio actions"
          >
            <button
              type="button"
              onClick={() => apiRef.current?.triggerShutter()}
              disabled={ui.shutterBusy}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-full bg-mustard px-4 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#1b140a] transition-colors hover:bg-[#f2dc84] disabled:opacity-60"
            >
              <Camera size={14} />
              Shoot
            </button>
            <button
              type="button"
              onClick={() => apiRef.current?.toggleFlash()}
              aria-pressed={ui.flashOpen}
              className={`${ACTION_BTN} ${ui.flashOpen ? ACTION_ACTIVE : ACTION_IDLE}`}
            >
              <Zap size={13} />
              Flash
            </button>
            <button
              type="button"
              onClick={() => apiRef.current?.toggleExplode()}
              aria-pressed={ui.exploded}
              className={`${ACTION_BTN} ${ui.exploded ? ACTION_ACTIVE : ACTION_IDLE}`}
            >
              <Layers size={13} />
              Explode
            </button>
            <button
              type="button"
              onClick={() => apiRef.current?.toggleLensDetach()}
              aria-pressed={ui.lensDetached}
              className={`${ACTION_BTN} ${ui.lensDetached ? ACTION_ACTIVE : ACTION_IDLE}`}
            >
              <Aperture size={13} />
              Lens
            </button>
            <button
              type="button"
              onClick={() => apiRef.current?.toggleLcd()}
              aria-pressed={ui.lcdOpen}
              className={`${ACTION_BTN} ${ui.lcdOpen ? ACTION_ACTIVE : ACTION_IDLE}`}
            >
              <Monitor size={13} />
              {info.lcdLabel}
            </button>
            <button
              type="button"
              onClick={() => apiRef.current?.toggleHood()}
              aria-pressed={ui.hoodOn}
              className={`${ACTION_BTN} ${ui.hoodOn ? ACTION_ACTIVE : ACTION_IDLE}`}
            >
              <Sun size={13} />
              Hood
            </button>
          </div>

          {/* Live lens + light sliders */}
          <div className="mt-3 grid gap-2.5 border-t border-white/10 pt-3 sm:grid-cols-3">
            <label className="flex items-center gap-2.5">
              <span className="w-[4.5rem] shrink-0 font-mono text-[9px] uppercase tracking-[0.12em] text-white/45">
                Aperture
              </span>
              <input
                type="range"
                min={1.4}
                max={16}
                step={0.1}
                value={ui.aperture}
                onChange={(event) =>
                  apiRef.current?.setAperture(Number(event.target.value))
                }
                aria-label={info.apertureLabel}
                className="studio-range min-w-0 flex-1"
              />
              <span className="w-10 shrink-0 text-right font-mono text-[10px] tabular-nums text-white/75">
                f/{ui.aperture.toFixed(1)}
              </span>
            </label>
            <label className="flex items-center gap-2.5">
              <span className="w-[4.5rem] shrink-0 font-mono text-[9px] uppercase tracking-[0.12em] text-white/45">
                Focus
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={ui.focus}
                onChange={(event) =>
                  apiRef.current?.setFocus(Number(event.target.value))
                }
                aria-label="Manual focus distance"
                className="studio-range min-w-0 flex-1"
              />
              <span className="w-10 shrink-0 text-right font-mono text-[10px] tabular-nums text-white/75">
                {focusLabel}
              </span>
            </label>
            <label className="flex items-center gap-2.5">
              <span className="w-[4.5rem] shrink-0 font-mono text-[9px] uppercase tracking-[0.12em] text-white/45">
                Key light
              </span>
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={light}
                onChange={(event) => {
                  const deg = Number(event.target.value);
                  setLight(deg);
                  apiRef.current?.setLightAngle(deg);
                }}
                aria-label="Key light angle"
                className="studio-range min-w-0 flex-1"
              />
              <span className="w-10 shrink-0 text-right font-mono text-[10px] tabular-nums text-white/75">
                {light}°
              </span>
            </label>
          </div>
        </div>
        <p className="mt-2 px-1 font-mono text-[9px] uppercase tracking-[0.14em] text-white/35">
          Drag to orbit · double-click resets view · focus the viewer and press
          Space to shoot
        </p>
      </div>

      {/* First-paint placeholder */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 z-30 grid place-items-center bg-[#07090d] transition-opacity duration-500 ${
          ready ? "opacity-0" : "opacity-100"
        }`}
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
          Lighting the obsidian studio…
        </p>
      </div>
    </div>
  );
}
