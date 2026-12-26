"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import {
  Bloom,
  EffectComposer,
  ToneMapping,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { HERO } from "@/data/site";
import { cameraFit, HERO_CAMERA } from "@/lib/heroMath";
import { ACES_EXPOSURE } from "@/lib/aces";
import StudioStage, { type HeroQuality } from "./hero/StudioStage";
import XM5Model from "./hero/XM5Model";
import { createHeroTextures, createLcdTexture } from "./hero/proceduralTextures";

interface HeroSceneProps {
  progressRef: { current: number };
  pointerRef: { current: { x: number; y: number } };
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (p: number, a: number, b: number) => {
  const t = clamp01((p - a) / Math.max(0.0001, b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The animated part of the scene: studio stage + X-M5, driven entirely by
 * `progressRef` (0..1 through the pinned hero) and `pointerRef`.
 */
function HeroWorld({
  progressRef,
  pointerRef,
  quality,
}: HeroSceneProps & { quality: HeroQuality }) {
  const root = useRef<THREE.Group>(null);
  const swapRef = useRef<THREE.MeshBasicMaterial>(null);
  const glareRef = useRef<THREE.MeshBasicMaterial>(null);

  /* Procedural surface maps — generated once, disposed on unmount. */
  const textures = useMemo(() => createHeroTextures(), []);
  useEffect(() => () => textures.dispose(), [textures]);

  /* Gallery photos → pre-compensated LCD maps (ACES inverse baked in). */
  const loaded = useLoader(THREE.TextureLoader, [HERO.image, HERO.swapImage]);
  const lcdMaps = useMemo(() => {
    const list = (Array.isArray(loaded) ? loaded : [loaded]) as THREE.Texture[];
    const width = quality === "low" ? 480 : 720;
    return {
      hero: createLcdTexture(list[0].image as CanvasImageSource, width),
      swap: createLcdTexture(list[1].image as CanvasImageSource, width),
    };
  }, [loaded, quality]);
  useEffect(
    () => () => {
      lcdMaps.hero.dispose();
      lcdMaps.swap.dispose();
    },
    [lcdMaps],
  );

  useFrame((state, delta) => {
    const group = root.current;
    if (!group) return;

    const p = progressRef.current;
    // Frame-rate independent damping; a generous clamp lets slow devices catch up.
    const dt = Math.min(delta, 0.5);

    const turn = smooth(p, 0.45, 0.62);
    const appear = smooth(p, 0.26, 0.42);
    const exit = smooth(p, 0.84, 0.995);

    const aspect = state.size.width / Math.max(1, state.size.height);
    const fit = cameraFit(aspect);
    const pointer = pointerRef.current;

    // 58° — enough yaw to let the ribbed barrel clear the body silhouette.
    const targetRy = turn * 1.02 + pointer.x * 0.075;
    const targetRx = -turn * 0.055 - pointer.y * 0.05;
    const targetScale = fit * lerp(0.86, 1, appear) * lerp(1, 0.94, exit);

    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetRy, 4, dt);
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetRx, 4, dt);

    const scale = THREE.MathUtils.damp(group.scale.x, targetScale, 6, dt);
    group.scale.setScalar(scale);

    group.position.y = THREE.MathUtils.damp(group.position.y, exit * 0.62, 5, dt);
    group.position.z = THREE.MathUtils.damp(group.position.z, -turn * 0.3, 5, dt);

    if (swapRef.current) {
      swapRef.current.opacity = smooth(p, 0.49, 0.565);
    }
    if (glareRef.current) {
      const flash = Math.max(0, 1 - Math.abs(p - 0.53) / 0.032);
      glareRef.current.opacity = flash * 0.7;
    }
  });

  return (
    <>
      <StudioStage quality={quality} textures={textures} />
      <group ref={root}>
        <XM5Model
          textures={textures}
          heroMap={lcdMaps.hero}
          swapMap={lcdMaps.swap}
          swapRef={swapRef}
          glareRef={glareRef}
          quality={quality}
        />
      </group>
    </>
  );
}

/**
 * R3F scene for the hero: a procedural Fujifilm X-M5 in a cream studio,
 * ACES-tone-mapped through a postprocessing composer with a restrained
 * bloom. The model matches HERO_CAMERA / HERO_LCD in lib/heroMath, so the
 * DOM photo's shrink target lands exactly on the rear screen plane.
 */
export default function HeroCameraScene({
  progressRef,
  pointerRef,
}: HeroSceneProps) {
  const [quality, setQuality] = useState<HeroQuality>(() => {
    if (typeof window === "undefined") return "high";
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    return coarse || small ? "low" : "high";
  });
  const [dpr, setDpr] = useState(() =>
    typeof window === "undefined"
      ? 1
      : Math.min(window.devicePixelRatio || 1, 1.75),
  );

  return (
    <Canvas
      dpr={dpr}
      shadows="percentage"
      gl={{
        antialias: true,
        alpha: true,
        premultipliedAlpha: false,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: ACES_EXPOSURE,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      camera={{
        fov: HERO_CAMERA.fov,
        position: [0, 0, HERO_CAMERA.z],
        near: 0.1,
        far: 60,
      }}
      style={{ pointerEvents: "none" }}
      frameloop="always"
    >
      {/* Clamp dpr as soon as frames get expensive — no quality slider needed. */}
      <PerformanceMonitor
        onDecline={() => {
          setQuality("low");
          setDpr(1);
        }}
      />
      <Suspense fallback={null}>
        <HeroWorld
          progressRef={progressRef}
          pointerRef={pointerRef}
          quality={quality}
        />
      </Suspense>
      <EffectComposer
        multisampling={quality === "low" ? 0 : 4}
        enableNormalPass={false}
      >
        <Bloom
          intensity={0.45}
          luminanceThreshold={1.0}
          luminanceSmoothing={0.2}
          mipmapBlur
          radius={0.62}
        />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </Canvas>
  );
}
