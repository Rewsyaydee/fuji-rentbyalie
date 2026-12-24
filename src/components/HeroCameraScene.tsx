"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { HERO } from "@/data/site";
import { cameraFit, HERO_CAMERA, HERO_LCD } from "@/lib/heroMath";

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

const LENS_RIBS = [-0.55, -0.67, -0.79, -0.91, -1.03];

function HeroModel({ progressRef, pointerRef }: HeroSceneProps) {
  const root = useRef<THREE.Group>(null);
  const swapMat = useRef<THREE.MeshBasicMaterial>(null);
  const glareMat = useRef<THREE.MeshBasicMaterial>(null);

  const textures = useLoader(THREE.TextureLoader, [HERO.image, HERO.swapImage]);

  const [heroTex, swapTex] = useMemo(() => {
    const list = (Array.isArray(textures) ? textures : [textures]).map(
      (texture) => {
        const copy = texture.clone();
        copy.colorSpace = THREE.SRGBColorSpace;
        copy.anisotropy = 4;
        copy.needsUpdate = true;
        return copy;
      },
    );
    return list as [THREE.Texture, THREE.Texture];
  }, [textures]);

  useFrame((state, delta) => {
    const group = root.current;
    if (!group) return;

    const p = progressRef.current;
    const dt = Math.min(delta, 0.05);

    const turn = smooth(p, 0.45, 0.62);
    const appear = smooth(p, 0.26, 0.42);
    const exit = smooth(p, 0.84, 0.995);

    const aspect = state.size.width / Math.max(1, state.size.height);
    const fit = cameraFit(aspect);
    const pointer = pointerRef.current;

    const targetRy = turn * 0.62 + pointer.x * 0.075;
    const targetRx = -turn * 0.055 - pointer.y * 0.05;
    const targetScale = fit * lerp(0.86, 1, appear) * lerp(1, 0.94, exit);

    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetRy, 4, dt);
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetRx, 4, dt);

    const scale = THREE.MathUtils.damp(group.scale.x, targetScale, 6, dt);
    group.scale.setScalar(scale);

    group.position.y = THREE.MathUtils.damp(group.position.y, exit * 0.62, 5, dt);
    group.position.z = THREE.MathUtils.damp(group.position.z, -turn * 0.3, 5, dt);

    if (swapMat.current) {
      swapMat.current.opacity = smooth(p, 0.49, 0.565);
    }
    if (glareMat.current) {
      const flash = Math.max(0, 1 - Math.abs(p - 0.53) / 0.032);
      glareMat.current.opacity = flash * 0.7;
    }
  });

  return (
    <group ref={root}>
      {/* Body */}
      <RoundedBox args={[2.56, 1.62, 0.78]} radius={0.08} smoothness={3}>
        <meshStandardMaterial color="#24211e" roughness={0.62} metalness={0.28} />
      </RoundedBox>

      {/* Silver top plate — no EVF hump, X-M5 style */}
      <RoundedBox
        args={[2.56, 0.2, 0.8]}
        radius={0.06}
        smoothness={3}
        position={[0, 0.89, 0]}
      >
        <meshStandardMaterial color="#cbc6ba" roughness={0.36} metalness={0.72} />
      </RoundedBox>

      {/* Rear LCD bezel */}
      <RoundedBox
        args={[1.66, 1.14, 0.06]}
        radius={0.05}
        smoothness={3}
        position={[HERO_LCD.x, HERO_LCD.y, 0.392]}
      >
        <meshStandardMaterial color="#0d0d0c" roughness={0.45} metalness={0.2} />
      </RoundedBox>

      {/* LCD — the full-bleed photo lands on this plane */}
      <mesh position={[HERO_LCD.x, HERO_LCD.y, HERO_LCD.z + 0.004]}>
        <planeGeometry args={[HERO_LCD.width, HERO_LCD.height]} />
        <meshBasicMaterial map={heroTex} toneMapped={false} />
      </mesh>

      {/* LCD — second photo, cross-faded during the orbit */}
      <mesh position={[HERO_LCD.x, HERO_LCD.y, HERO_LCD.z + 0.006]}>
        <planeGeometry args={[HERO_LCD.width, HERO_LCD.height]} />
        <meshBasicMaterial
          ref={swapMat}
          map={swapTex}
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Glare flash on the swap */}
      <mesh position={[HERO_LCD.x, HERO_LCD.y, HERO_LCD.z + 0.008]}>
        <planeGeometry args={[HERO_LCD.width, HERO_LCD.height]} />
        <meshBasicMaterial
          ref={glareMat}
          color="#fff4d6"
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Right-hand rear controls */}
      <mesh position={[0.92, 0.4, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.19, 0.19, 0.055, 40]} />
        <meshStandardMaterial color="#bdb8ad" roughness={0.35} metalness={0.75} />
      </mesh>

      <RoundedBox
        args={[0.2, 0.12, 0.05]}
        radius={0.02}
        smoothness={2}
        position={[0.92, 0.07, 0.41]}
      >
        <meshStandardMaterial color="#2e2b27" roughness={0.5} metalness={0.3} />
      </RoundedBox>
      <RoundedBox
        args={[0.2, 0.12, 0.05]}
        radius={0.02}
        smoothness={2}
        position={[0.92, -0.16, 0.41]}
      >
        <meshStandardMaterial color="#2e2b27" roughness={0.5} metalness={0.3} />
      </RoundedBox>
      <RoundedBox
        args={[0.2, 0.12, 0.05]}
        radius={0.02}
        smoothness={2}
        position={[0.74, -0.4, 0.41]}
      >
        <meshStandardMaterial color="#2e2b27" roughness={0.5} metalness={0.3} />
      </RoundedBox>

      {/* Right-hand grip */}
      <RoundedBox
        args={[0.34, 1.56, 0.86]}
        radius={0.11}
        smoothness={3}
        position={[1.26, -0.02, 0.02]}
      >
        <meshStandardMaterial color="#171513" roughness={0.85} metalness={0.1} />
      </RoundedBox>

      {/* Top plate controls */}
      <mesh position={[-0.84, 1.04, 0.06]}>
        <cylinderGeometry args={[0.17, 0.17, 0.075, 40]} />
        <meshStandardMaterial color="#2c2926" roughness={0.45} metalness={0.5} />
      </mesh>
      <mesh position={[0.32, 1.04, 0.06]}>
        <cylinderGeometry args={[0.15, 0.15, 0.075, 40]} />
        <meshStandardMaterial color="#2c2926" roughness={0.45} metalness={0.5} />
      </mesh>
      <mesh position={[0.88, 1.05, 0.2]}>
        <cylinderGeometry args={[0.1, 0.1, 0.06, 24]} />
        <meshStandardMaterial color="#cbc6ba" roughness={0.3} metalness={0.8} />
      </mesh>
      <mesh position={[0.88, 1.085, 0.2]}>
        <cylinderGeometry args={[0.055, 0.055, 0.025, 24]} />
        <meshStandardMaterial color="#e8cf69" roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[-0.2, 1.02, -0.02]}>
        <boxGeometry args={[0.32, 0.05, 0.24]} />
        <meshStandardMaterial color="#3a3632" roughness={0.5} metalness={0.5} />
      </mesh>

      {/* 15–45mm kit lens, protruding to the front (−z) */}
      <mesh position={[0, -0.04, -0.78]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.43, 0.46, 0.8, 48]} />
        <meshStandardMaterial color="#1c1a18" roughness={0.55} metalness={0.3} />
      </mesh>
      {LENS_RIBS.map((z) => (
        <mesh key={z} position={[0, -0.04, z]}>
          <torusGeometry args={[0.446, 0.022, 12, 56]} />
          <meshStandardMaterial color="#111010" roughness={0.7} metalness={0.2} />
        </mesh>
      ))}
      <mesh position={[0, -0.04, -0.41]}>
        <torusGeometry args={[0.462, 0.02, 12, 64]} />
        <meshStandardMaterial color="#e8cf69" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[0, -0.04, -1.175]}>
        <torusGeometry args={[0.43, 0.03, 12, 56]} />
        <meshStandardMaterial color="#2c2a27" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, -0.04, -1.165]} rotation={[0, Math.PI, 0]}>
        <circleGeometry args={[0.34, 48]} />
        <meshStandardMaterial color="#0f1a22" roughness={0.08} metalness={0.95} />
      </mesh>

      {/* Tripod plate */}
      <mesh position={[0, -0.83, 0]}>
        <boxGeometry args={[0.5, 0.03, 0.5]} />
        <meshStandardMaterial color="#bdb8ad" roughness={0.4} metalness={0.7} />
      </mesh>
    </group>
  );
}

/**
 * R3F scene for the hero. The camera body is procedural (no external model)
 * and matches HERO_CAMERA / HERO_LCD in lib/heroMath so the DOM photo's
 * shrink target lands exactly on the rear screen.
 */
export default function HeroCameraScene({
  progressRef,
  pointerRef,
}: HeroSceneProps) {
  return (
    <Canvas
      dpr={[1, 1.6]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{
        fov: HERO_CAMERA.fov,
        position: [0, 0, HERO_CAMERA.z],
        near: 0.1,
        far: 60,
      }}
      style={{ pointerEvents: "none" }}
      flat
      frameloop="always"
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[3.5, 4.5, 6]} intensity={2.4} color="#fff6e8" />
      <directionalLight position={[-5, -2.5, 3]} intensity={0.9} color="#ffd9a5" />
      <pointLight position={[0, 0.5, 4.5]} intensity={14} />
      <Suspense fallback={null}>
        <HeroModel progressRef={progressRef} pointerRef={pointerRef} />
      </Suspense>
    </Canvas>
  );
}
