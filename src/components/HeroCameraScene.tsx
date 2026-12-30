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
import {
  cameraFit,
  HERO_CAMERA,
  HERO_LCD,
  HERO_RIG_YAW,
} from "@/lib/heroMath";
import { ACES_EXPOSURE } from "@/lib/aces";
import StudioStage, { type HeroQuality } from "./hero/StudioStage";
import {
  createHeroStageTextures,
  createLcdTexture,
} from "./hero/proceduralTextures";
import { createStudioResources } from "./camera-studio/resources";
import { buildRig } from "./camera-studio/rigs";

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
 * The animated part of the scene: cream studio stage + the ported X-M5 rig
 * (the same procedural model used in the Rates studio), driven entirely by
 * `progressRef` (0..1 through the pinned hero) and `pointerRef`.
 */
function HeroWorld({
  progressRef,
  pointerRef,
  quality,
}: HeroSceneProps & { quality: HeroQuality }) {
  const primed = useRef(false);

  /* Stage texture — one small floor tile, disposed on unmount. */
  const textures = useMemo(() => createHeroStageTextures(), []);
  useEffect(() => () => textures.dispose(), [textures]);

  /* Gallery photos → pre-compensated LCD maps (ACES inverse baked in). */
  const loaded = useLoader(THREE.TextureLoader, [HERO.image, HERO.swapImage]);
  const lcdMaps = useMemo(() => {
    const list = (Array.isArray(loaded) ? loaded : [loaded]) as THREE.Texture[];
    const width = quality === "low" ? 512 : 768;
    const height = Math.round((width * HERO_LCD.height) / HERO_LCD.width);
    return {
      hero: createLcdTexture(list[0].image as CanvasImageSource, width, height),
      swap: createLcdTexture(list[1].image as CanvasImageSource, width, height),
    };
  }, [loaded, quality]);
  useEffect(
    () => () => {
      lcdMaps.hero.dispose();
      lcdMaps.swap.dispose();
    },
    [lcdMaps],
  );

  /*
   * One X-M5 rig built from the shared studio resource pool, with the rig's
   * LCD material repointed at the gallery photo and two overlay planes
   * (swap photo + shutter glare) parented to the LCD tilt group.
   */
  const bundle = useMemo(() => {
    const resources = createStudioResources(quality);
    const rig = buildRig("xm5", resources);

    rig.lcdMaterial.map = lcdMaps.hero;
    rig.lcdMaterial.needsUpdate = true;

    const planeGeo = new THREE.PlaneGeometry(HERO_LCD.width, HERO_LCD.height);
    resources.trackGeometry(planeGeo);

    const swapMat = resources.mat(
      new THREE.MeshBasicMaterial({
        map: lcdMaps.swap,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
        fog: false,
      }),
    );
    const glareMat = resources.mat(
      new THREE.MeshBasicMaterial({
        color: "#fff6e0",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      }),
    );

    /* LCD plane lives at (-0.94, 0, -0.068) in lcdTilt; front faces −z. */
    const addOverlay = (material: THREE.Material, z: number) => {
      const mesh = new THREE.Mesh(planeGeo, material);
      mesh.rotation.y = Math.PI;
      mesh.position.set(-0.94, 0, z);
      mesh.renderOrder = 2;
      rig.lcdTilt.add(mesh);
    };
    addOverlay(swapMat, -0.0705);
    addOverlay(glareMat, -0.0725);
    swapMat.depthTest = false;
    glareMat.depthTest = false;

    rig.root.rotation.y = HERO_RIG_YAW;
    return { resources, rig, swapMat, glareMat };
  }, [lcdMaps, quality]);

  useEffect(() => {
    primed.current = false;
    return () => bundle.resources.dispose();
  }, [bundle]);

  /* eslint-disable react-hooks/immutability -- imperative three.js frame updates */
  useFrame((state, delta) => {
    const group = bundle.rig.root;

    const p = progressRef.current;
    // Frame-rate independent damping; a generous clamp lets slow devices catch up.
    const dt = Math.min(delta, 0.5);

    const turn = smooth(p, 0.45, 0.62);
    const appear = smooth(p, 0.26, 0.42);
    const exit = smooth(p, 0.84, 0.995);

    const aspect = state.size.width / Math.max(1, state.size.height);
    const fit = cameraFit(aspect);
    const pointer = pointerRef.current;

    // 58° of yaw lets the lens barrel clear the body silhouette.
    const targetRy = HERO_RIG_YAW + turn * 1.02 + pointer.x * 0.075;
    const targetRx = -turn * 0.055 - pointer.y * 0.05;
    const targetScale = fit * lerp(0.86, 1, appear) * lerp(1, 0.94, exit);
    // Scaling the rig shrinks its depth too; nudge it forward so the rear LCD
    // plane stays at HERO_LCD.z and the DOM photo lands on it at any aspect.
    const baseZ = HERO_LCD.z * (1 - fit);
    const targetZ = baseZ - turn * 0.3;
    const targetY = exit * 0.62;

    if (!primed.current) {
      primed.current = true;
      group.rotation.set(targetRx, targetRy, 0);
      group.scale.setScalar(targetScale);
      group.position.set(0, targetY, targetZ);
    } else {
      group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetRy, 4, dt);
      group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetRx, 4, dt);

      const scale = THREE.MathUtils.damp(group.scale.x, targetScale, 6, dt);
      group.scale.setScalar(scale);

      group.position.y = THREE.MathUtils.damp(group.position.y, targetY, 5, dt);
      group.position.z = THREE.MathUtils.damp(group.position.z, targetZ, 5, dt);
    }

    bundle.swapMat.opacity = smooth(p, 0.49, 0.565);
    const flash = Math.max(0, 1 - Math.abs(p - 0.53) / 0.032);
    bundle.glareMat.opacity = flash * 0.7;
  });
  /* eslint-enable react-hooks/immutability */

  return (
    <>
      <StudioStage quality={quality} textures={textures} />
      <primitive object={bundle.rig.root} />
    </>
  );
}

/**
 * R3F scene for the hero: the procedural Fujifilm X-M5 in a cream studio,
 * ACES-tone-mapped through a postprocessing composer with a restrained
 * bloom. The rig matches HERO_CAMERA / HERO_LCD in lib/heroMath, so the DOM
 * photo's shrink target lands exactly on the rear screen plane.
 */
export default function HeroCameraScene({
  progressRef,
  pointerRef,
}: HeroSceneProps) {
  const [quality, setQuality] = useState<HeroQuality>(() => {
    if (typeof window === "undefined") return "high";
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    const cores = navigator.hardwareConcurrency ?? 8;
    return coarse || small || cores <= 4 ? "low" : "high";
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
