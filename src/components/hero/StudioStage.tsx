"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  MeshReflectorMaterial,
} from "@react-three/drei";
import * as THREE from "three";
import type { HeroStageTextures } from "./proceduralTextures";
import {
  createLensCausticsMaterial,
  setCausticsTime,
} from "./shaders/lensCaustics";
import { createVolumetricBeamMaterial } from "./shaders/volumetricBeam";

export type HeroQuality = "high" | "low";

export const FLOOR_Y = -1.06;
export const FOG_DENSITY = 0.045;

/**
 * Fog colour: plain (non pre-compensated) cream. The canvas itself is
 * transparent so the *page* cream shows through untouched by ACES and, just
 * as importantly, stays out of the bloom pass — an HDR backdrop would blow
 * the whole frame out.
 */
export const FOG_COLOR = new THREE.Color("#f5f0e6");

const Y_AXIS = new THREE.Vector3(0, 1, 0);

interface StudioStageProps {
  quality: HeroQuality;
  textures: HeroStageTextures;
}

/** One additive light cone between an apex and a base point. */
function Beam({
  apex,
  base,
  radius,
  color,
  opacity,
}: {
  apex: [number, number, number];
  base: [number, number, number];
  radius: number;
  color: string;
  opacity: number;
}) {
  const { geometry, material, position, quaternion } = useMemo(() => {
    const a = new THREE.Vector3(...apex);
    const b = new THREE.Vector3(...base);
    const dir = new THREE.Vector3().subVectors(a, b);
    const height = dir.length();
    dir.normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, dir);
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const geo = new THREE.ConeGeometry(radius, height, 40, 1, true);
    const mat = createVolumetricBeamMaterial(color, opacity, height);
    return { geometry: geo, material: mat, position: mid, quaternion: quat };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  return (
    <mesh
      geometry={geometry}
      material={material}
      position={position}
      quaternion={quaternion}
    />
  );
}

/**
 * Cream-studio stage around the X-M5: reflective floor, soft key light with a
 * tightly bounded shadow frustum, rim lights, lightformers, fog, contact AO,
 * the lens caustics and two restrained volumetric beams.
 */
export default function StudioStage({ quality, textures }: StudioStageProps) {
  const low = quality === "low";
  const shadowSize = low ? 1024 : 2048;

  const caustics = useMemo(() => createLensCausticsMaterial(low ? 0.1 : 0.17), [low]);
  useEffect(() => () => caustics.dispose(), [caustics]);

  /*
   * The floor fades to transparent far from the camera so it dissolves into
   * the page's own cream instead of ending in a hard horizon line. The patch
   * rides along on MeshReflectorMaterial's own onBeforeCompile.
   */
  const floorMat = useRef<React.ComponentRef<typeof MeshReflectorMaterial>>(null);
  useEffect(() => {
    const mat = floorMat.current;
    if (!mat) return;
    // drei types onBeforeCompile with a single (untyped) shader argument.
    const base = mat.onBeforeCompile as unknown as (
      this: unknown,
      shader: { fragmentShader: string },
    ) => void;
    mat.onBeforeCompile = ((shader: { fragmentShader: string }) => {
      base.call(mat, shader);
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        /* glsl */ `#include <opaque_fragment>
        {
          vec2 heroFloor = ( vUv - 0.5 ) * 48.0;
          float heroFade = 1.0 - smoothstep( 5.0, 19.0, length( heroFloor ) );
          gl_FragColor.a *= heroFade;
        }`,
      );
    }) as unknown as typeof mat.onBeforeCompile;
    mat.needsUpdate = true;
  }, []);

  useFrame((state) => {
    setCausticsTime(caustics, state.clock.elapsedTime);
  });

  return (
    <>
      <fogExp2 attach="fog" args={[FOG_COLOR, FOG_DENSITY]} />

      {/* Soft daylight base + the single shadow-casting key */}
      <hemisphereLight args={["#fff7e6", "#b9a37f", 0.85]} />
      <directionalLight
        castShadow
        position={[3.4, 4.8, 4.6]}
        intensity={2.05}
        color="#fff2dc"
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-left={-3.2}
        shadow-camera-right={3.2}
        shadow-camera-top={3.2}
        shadow-camera-bottom={-3.2}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
        shadow-radius={4}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
      />
      {/* Two soft non-shadow-casting rims: cool ivory top-left, warm accent right */}
      <directionalLight position={[-4.4, 3.6, -2.6]} intensity={1.25} color="#dce7f5" />
      <directionalLight position={[3.4, -1.2, -3.6]} intensity={0.7} color="#f0c65e" />

      <Environment resolution={low ? 64 : 128} frames={1} environmentIntensity={0.85}>
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#fff7e8"
          position={[0, 4.5, 2.5]}
          scale={[7, 3.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.15}
          color="#f2e2c4"
          position={[-5, 1.5, -3]}
          scale={[4, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.45}
          color="#e8cf69"
          position={[5, -0.5, -2]}
          scale={[3, 4, 1]}
        />
        <Lightformer
          form="circle"
          intensity={1.6}
          color="#dce7f5"
          position={[-2.5, 4, -4]}
          scale={2.4}
        />
        <Lightformer
          form="rect"
          intensity={0.7}
          color="#fff2d8"
          position={[0, -4, 2]}
          scale={[9, 4, 1]}
        />
      </Environment>

      {/* Seamless satin floor with a low-key planar reflection */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, FLOOR_Y, 0]}
        receiveShadow
        renderOrder={-1}
      >
        <planeGeometry args={[48, 48]} />
        <MeshReflectorMaterial
          ref={floorMat}
          transparent
          mirror={0.42}
          resolution={low ? 256 : 512}
          blur={[300, 100]}
          mixBlur={0.9}
          mixStrength={0.65}
          depthScale={1.2}
          minDepthThreshold={0.35}
          maxDepthThreshold={1.4}
          roughness={0.78}
          metalness={0.25}
          roughnessMap={textures.floorRoughness}
          color="#e9dec9"
        />
      </mesh>

      {/* Baked-once contact shadow under the chassis */}
      <ContactShadows
        position={[0, FLOOR_Y + 0.004, 0]}
        opacity={0.55}
        blur={2.4}
        far={3.2}
        scale={7}
        resolution={low ? 256 : 512}
        frames={1}
        color="#3d2b1c"
      />

      {/* Refracted light pooling on the floor in front of the lens */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0.1, FLOOR_Y + 0.006, -1.85]}
        material={caustics}
      >
        <planeGeometry args={[3.9, 2.7]} />
      </mesh>

      {/* Two restrained volumetric light cones */}
      <Beam
        apex={[0, -0.04, -1.25]}
        base={[0.1, 0.1, -4.4]}
        radius={1.05}
        color="#fffdf5"
        opacity={low ? 0.1 : 0.16}
      />
      <Beam
        apex={[-2.8, 3.5, -2.2]}
        base={[-0.2, 0.35, 0.4]}
        radius={1.35}
        color="#f3f8ff"
        opacity={low ? 0.06 : 0.1}
      />
    </>
  );
}
