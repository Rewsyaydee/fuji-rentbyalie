"use client";

import { useEffect, useMemo, useRef } from "react";
import { Instance, Instances, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { HERO_LCD } from "@/lib/heroMath";
import type { HeroTextures } from "./proceduralTextures";
import { applyFresnelRim } from "./shaders/fresnelRim";
import type { HeroQuality } from "./StudioStage";

interface XM5ModelProps {
  textures: HeroTextures;
  heroMap: THREE.Texture;
  swapMap: THREE.Texture;
  /** filled by the two JSX screen materials so the scene can animate opacity */
  swapRef: React.RefObject<THREE.MeshBasicMaterial | null>;
  glareRef: React.RefObject<THREE.MeshBasicMaterial | null>;
  quality: HeroQuality;
}

/* --------------------------------------------------------------------------
 * Geometry helpers
 * ------------------------------------------------------------------------ */

function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function roundedRectPath(w: number, h: number, r: number): THREE.Path {
  const p = new THREE.Path();
  const x = -w / 2;
  const y = -h / 2;
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  return p;
}

/* --------------------------------------------------------------------------
 * The Fujifilm X-M5-style body.
 *
 * Coordinates match `HERO_LCD` in lib/heroMath: the rear screen plane sits at
 * x −0.28, y 0.02, z 0.42 — the DOM photo's shrink target lands right on it.
 * No EVF hump: the X-M5 is a flat-top rangefinder-style body (this is the
 * Fuji-native departure from the reference brief's DSLR).
 * ------------------------------------------------------------------------ */
export default function XM5Model({
  textures,
  heroMap,
  swapMap,
  swapRef,
  glareRef,
  quality,
}: XM5ModelProps) {
  const group = useRef<THREE.Group>(null);
  const low = quality === "low";

  /* ------------------------------- materials ------------------------------ */
  const mats = useMemo(() => {
    // Anodised magnesium shell — bead-blasted micro grain, satin 0.42–0.58
    const magnesium = applyFresnelRim(
      new THREE.MeshStandardMaterial({
        color: "#26241f",
        metalness: 0.58,
        roughness: 1,
        normalMap: textures.magnesium.normalMap,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughnessMap: textures.magnesium.roughnessMap,
        aoMap: textures.magnesium.aoMap,
        aoMapIntensity: 0.9,
        envMapIntensity: 0.85,
      }),
      { strength: 0.6 },
    );

    // Pebbled leatherette grip — matte valleys, worn peaks
    const leatherette = applyFresnelRim(
      new THREE.MeshStandardMaterial({
        color: "#171511",
        metalness: 0.06,
        roughness: 1,
        normalMap: textures.leatherette.normalMap,
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughnessMap: textures.leatherette.roughnessMap,
        aoMap: textures.leatherette.aoMap,
        envMapIntensity: 0.55,
      }),
      { strength: 0.45, sssStrength: 0.1, sssPower: 2.2 },
    );

    // Brushed silver — top plate, machined rings, hot shoe
    const silver = applyFresnelRim(
      new THREE.MeshStandardMaterial({
        color: "#c8c0af",
        metalness: 0.9,
        roughness: 1,
        normalMap: textures.brushed.normalMap,
        normalScale: new THREE.Vector2(0.14, 0.14),
        roughnessMap: textures.brushed.roughnessMap,
        aoMap: textures.brushed.aoMap,
        envMapIntensity: 1.15,
      }),
      { strength: 0.45, warm: "#f6efdc" },
    );

    // Knurled dark metal — dials, collars, mount ring
    const knurled = applyFresnelRim(
      new THREE.MeshStandardMaterial({
        color: "#34312c",
        metalness: 0.88,
        roughness: 1,
        normalMap: textures.knurl.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: textures.knurl.roughnessMap,
        aoMap: textures.knurl.aoMap,
        envMapIntensity: 0.95,
      }),
      { strength: 0.65 },
    );

    // Ribbed rubber — zoom / focus rings, thumb pad
    const rubber = applyFresnelRim(
      new THREE.MeshStandardMaterial({
        color: "#121110",
        metalness: 0.04,
        roughness: 1,
        normalMap: textures.ribbed.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: textures.ribbed.roughnessMap,
        aoMap: textures.ribbed.aoMap,
        envMapIntensity: 0.45,
      }),
      { strength: 0.55, sssStrength: 0.12, sssPower: 2.4 },
    );

    // Barrel body — matte anodised aluminium
    const barrel = applyFresnelRim(
      new THREE.MeshStandardMaterial({
        color: "#1d1b19",
        metalness: 0.52,
        roughness: 1,
        normalMap: textures.magnesium.normalMap,
        normalScale: new THREE.Vector2(0.3, 0.3),
        roughnessMap: textures.magnesium.roughnessMap,
        envMapIntensity: 0.8,
      }),
      { strength: 0.7, warm: "#f0c65e" },
    );

    // Dark plastic — buttons, flaps, bezel
    const plastic = new THREE.MeshStandardMaterial({
      color: "#1b1917",
      metalness: 0.22,
      roughness: 0.52,
      normalMap: textures.magnesium.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      envMapIntensity: 0.6,
    });

    const bezel = new THREE.MeshStandardMaterial({
      color: "#0c0c0b",
      metalness: 0.15,
      roughness: 0.55,
      envMapIntensity: 0.4,
    });

    // Glossy LCD cover glass (roughness 0.03–0.08)
    const coverGlass = new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.05,
      roughness: 0.04,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.4,
      depthWrite: false,
    });

    // Front optical element — AR-coated, iridescent, crisp gloss
    const lensGlass = new THREE.MeshPhysicalMaterial({
      color: "#0b161b",
      metalness: 0.72,
      roughness: 0.035,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.7,
      transparent: true,
      opacity: 0.88,
      iridescence: 0.8,
      iridescenceIOR: 1.32,
      iridescenceThicknessMinimum: 110,
      iridescenceThicknessMaximum: 420,
    });

    const aperture = new THREE.MeshStandardMaterial({
      color: "#121416",
      metalness: 0.82,
      roughness: 0.38,
      side: THREE.DoubleSide,
    });

    // Emissive mustard accent — lens ring, tally LED (bloom hotspots)
    const accent = new THREE.MeshStandardMaterial({
      color: "#e8cf69",
      metalness: 0.35,
      roughness: 0.3,
      emissive: new THREE.Color("#e8cf69"),
      emissiveIntensity: 1.9,
      toneMapped: false,
    });

    const led = new THREE.MeshStandardMaterial({
      color: "#e8cf69",
      emissive: new THREE.Color("#e8cf69"),
      emissiveIntensity: 2.4,
      toneMapped: false,
    });

    // Subsurface: translucent, back-lit record button cap
    const recordCap = new THREE.MeshPhysicalMaterial({
      color: "#e8cf69",
      roughness: 0.28,
      metalness: 0,
      clearcoat: 0.7,
      transparent: true,
      opacity: 0.94,
      emissive: new THREE.Color("#e8cf69"),
      emissiveIntensity: 0.55,
      thickness: 0.12,
      attenuationColor: new THREE.Color("#e8cf69"),
      attenuationDistance: 0.1,
    });

    // Soft internal optical bounce behind the front element
    const innerGlow = new THREE.MeshStandardMaterial({
      color: "#0d2027",
      emissive: new THREE.Color("#2f6f7a"),
      emissiveIntensity: 0.55,
      roughness: 0.4,
      metalness: 0.2,
    });

    const screen = new THREE.MeshBasicMaterial({
      map: heroMap,
      toneMapped: false,
      fog: false,
    });
    return {
      magnesium,
      leatherette,
      silver,
      knurled,
      rubber,
      barrel,
      plastic,
      bezel,
      coverGlass,
      lensGlass,
      aperture,
      accent,
      led,
      recordCap,
      innerGlow,
      screen,
    };
  }, [textures, heroMap]);

  /* ------------------------------- geometries ----------------------------- */
  const geos = useMemo(() => {
    /* Chassis: chamfered rounded-rect extrusion, 2.56 × 1.62, z ±0.315 */
    const body = new THREE.ExtrudeGeometry(roundedRect(2.56, 1.62, 0.16), {
      depth: 0.5,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.055,
      bevelSegments: 4,
      curveSegments: 16,
    });
    body.translate(0, 0, -0.25);

    /* LCD bezel frame: rounded-rect ring with a hole for the screen */
    const frameShape = roundedRect(1.72, 1.2, 0.08);
    frameShape.holes.push(roundedRectPath(1.535, 1.035, 0.03));
    const lcdFrame = new THREE.ExtrudeGeometry(frameShape, {
      depth: 0.064,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
      curveSegments: 12,
    });
    lcdFrame.translate(HERO_LCD.x, HERO_LCD.y, 0.358);

    /* Contoured right-hand grip: rounded slab, deeper than the body */
    const grip = new THREE.ExtrudeGeometry(roundedRect(0.42, 1.46, 0.15), {
      depth: 0.6,
      bevelEnabled: true,
      bevelThickness: 0.075,
      bevelSize: 0.06,
      bevelSegments: 4,
      curveSegments: 12,
    });
    grip.translate(1.155, -0.05, -0.3);

    /* Lens mount collar */
    const mount = new THREE.CylinderGeometry(0.5, 0.5, 0.1, 72, 1);
    mount.rotateX(Math.PI / 2);

    /* Multi-stage lens barrel (lathe profile along +t → −z after rotateX) */
    // The XC 15-45 extends as it zooms; we model it at its longer focal
    // length so the ribbed barrel reads clearly in the 3/4 hero view.
    const profile: Array<[number, number]> = [
      [0.472, 0.02],
      [0.472, 0.09],
      [0.452, 0.115],
      [0.452, 0.43],
      [0.462, 0.45],
      [0.462, 0.52],
      [0.436, 0.555],
      [0.436, 0.98],
      [0.452, 1.005],
      [0.452, 1.12],
      [0.415, 1.15],
      [0.385, 1.15],
    ];
    const barrel = new THREE.LatheGeometry(
      profile.map(([r, t]) => new THREE.Vector2(r, t)),
      72,
    );
    barrel.rotateX(-Math.PI / 2); // axis → −z, t = distance from the mount

    /* Curved outer lens element: spherical cap, bulging toward −z */
    const dome = new THREE.SphereGeometry(
      0.9,
      low ? 28 : 48,
      low ? 14 : 24,
      0,
      Math.PI * 2,
      0,
      0.42,
    );
    dome.rotateX(-Math.PI / 2);

    /* Aperture iris: two 7-blade rings, very slightly offset */
    const irisA = new THREE.RingGeometry(0.105, 0.31, 7, 1);
    const irisB = new THREE.RingGeometry(0.16, 0.33, 7, 1);
    irisB.rotateZ(Math.PI / 7);

    const lcdPlane = new THREE.PlaneGeometry(HERO_LCD.width, HERO_LCD.height);
    const glassPlane = new THREE.PlaneGeometry(1.5, 1.0);

    return { body, lcdFrame, grip, mount, barrel, dome, irisA, irisB, lcdPlane, glassPlane };
  }, [low]);

  /* ------------------------------- lifecycle ------------------------------ */
  useEffect(() => {
    const g = group.current;
    if (!g) return;
    g.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const m = mesh.material as THREE.Material | undefined;
      mesh.castShadow = !(m && m.transparent);
      mesh.receiveShadow = true;
    });
  }, []);

  useEffect(
    () => () => {
      for (const g of Object.values(geos)) g.dispose();
      for (const m of Object.values(mats)) m.dispose();
    },
    [geos, mats],
  );

  const lcdX = HERO_LCD.x;
  const lcdY = HERO_LCD.y;

  return (
    <group ref={group}>
      {/* ------------------------------ chassis ------------------------------ */}
      <mesh geometry={geos.body} material={mats.magnesium} />

      {/* Leatherette wrap on the left flank (a slim belt of the pebbled skin) */}
      <RoundedBox
        args={[0.055, 1.34, 0.6]}
        radius={0.02}
        smoothness={3}
        position={[-1.27, -0.02, -0.01]}
        material={mats.leatherette}
      />
      <RoundedBox
        args={[0.055, 1.34, 0.6]}
        radius={0.02}
        smoothness={3}
        position={[0.965, -0.02, -0.01]}
        material={mats.leatherette}
      />

      {/* Silver top plate (X-M5 flat top — no EVF hump) */}
      <RoundedBox
        args={[2.6, 0.22, 0.74]}
        radius={0.055}
        smoothness={4}
        position={[0, 0.85, 0]}
        material={mats.silver}
      />
      <mesh position={[0, 0.742, 0]} material={mats.plastic}>
        <boxGeometry args={[2.5, 0.014, 0.68]} />
      </mesh>

      {/* --------------------------- rear LCD stack -------------------------- */}
      {/* backing plate */}
      <RoundedBox
        args={[1.7, 1.18, 0.055]}
        radius={0.04}
        smoothness={3}
        position={[lcdX, lcdY, 0.3]}
        material={mats.bezel}
      />
      {/* recessed bezel frame */}
      <mesh geometry={geos.lcdFrame} material={mats.bezel} />
      {/* screen: the hero photo, then the crossfade photo, then the glare */}
      <mesh
        geometry={geos.lcdPlane}
        position={[lcdX, lcdY, HERO_LCD.z + 0.0002]}
        material={mats.screen}
      />
      <mesh geometry={geos.lcdPlane} position={[lcdX, lcdY, HERO_LCD.z + 0.0008]}>
        <meshBasicMaterial
          ref={swapRef}
          map={swapMap}
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
          fog={false}
        />
      </mesh>
      <mesh geometry={geos.lcdPlane} position={[lcdX, lcdY, HERO_LCD.z + 0.0014]}>
        <meshBasicMaterial
          ref={glareRef}
          color="#fff6e0"
          transparent
          opacity={0}
          depthWrite={false}
          toneMapped={false}
          fog={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {/* glossy cover glass, recessed a hair inside the frame */}
      <mesh
        geometry={geos.glassPlane}
        position={[lcdX, lcdY, HERO_LCD.z + 0.0028]}
        material={mats.coverGlass}
      />
      {/* flip-screen hinge */}
      <mesh
        position={[lcdX - 0.81, lcdY, 0.365]}
        rotation={[0, 0, 0]}
        material={mats.knurled}
      >
        <cylinderGeometry args={[0.03, 0.03, 1.12, 20]} />
      </mesh>

      {/* ----------------------------- rear controls ------------------------- */}
      {/* control wheel / d-pad */}
      <mesh position={[0.77, 0.2, 0.332]} material={mats.knurled}>
        <torusGeometry args={[0.145, 0.03, 16, 56]} />
      </mesh>
      <mesh
        position={[0.77, 0.2, 0.34]}
        rotation={[Math.PI / 2, 0, 0]}
        material={mats.plastic}
      >
        <cylinderGeometry args={[0.085, 0.085, 0.035, 32]} />
      </mesh>
      {/* AE-L / AF-ON, menu + playback cluster */}
      {[
        [0.64, 0.56, 0.15, 0.075],
        [0.64, 0.43, 0.15, 0.075],
        [0.64, -0.36, 0.15, 0.085],
        [0.64, -0.5, 0.15, 0.085],
        [0.64, -0.64, 0.15, 0.085],
      ].map(([x, y, w, h], i) => (
        <RoundedBox
          key={i}
          args={[w, h, 0.036]}
          radius={0.025}
          smoothness={2}
          position={[x, y, 0.334]}
          material={mats.plastic}
        />
      ))}
      {/* rubber thumb pad on the top-right corner */}
      <RoundedBox
        args={[0.28, 0.2, 0.055]}
        radius={0.03}
        smoothness={3}
        position={[1.1, 0.63, 0.3]}
        material={mats.rubber}
      />

      {/* ------------------------------- grip -------------------------------- */}
      <mesh geometry={geos.grip} material={mats.leatherette} />
      {/* front finger swell on the grip */}
      <RoundedBox
        args={[0.3, 1.1, 0.16]}
        radius={0.08}
        smoothness={4}
        position={[1.17, -0.12, -0.43]}
        material={mats.leatherette}
      />

      {/* --------------------------- top-plate controls ----------------------- */}
      {/* film-simulation dial (left) */}
      <mesh position={[-0.82, 0.975, 0.02]} material={mats.knurled}>
        <cylinderGeometry args={[0.245, 0.245, 0.035, 64]} />
      </mesh>
      <mesh position={[-0.82, 1.036, 0.02]} material={mats.knurled}>
        <cylinderGeometry args={[0.212, 0.212, 0.088, 64]} />
      </mesh>
      <mesh position={[-0.82, 1.086, 0.02]} material={mats.silver}>
        <cylinderGeometry args={[0.212, 0.212, 0.014, 64]} />
      </mesh>
      <mesh position={[-0.82, 0.995, 0.02]} material={mats.silver}>
        <torusGeometry args={[0.232, 0.008, 10, 64]} />
      </mesh>
      {/* dial index mark */}
      <mesh position={[-0.82, 1.096, -0.175]} material={mats.accent}>
        <boxGeometry args={[0.03, 0.006, 0.05]} />
      </mesh>
      {/* engraved tick ring — instanced */}
      <Instances
        limit={12}
        range={12}
        position={[-0.82, 1.0935, 0.02]}
        frustumCulled={false}
      >
        <boxGeometry args={[0.018, 0.006, 0.042]} />
        <primitive object={mats.silver} attach="material" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <Instance
              key={i}
              position={[Math.cos(a) * 0.162, 0, Math.sin(a) * 0.162]}
              rotation={[0, -a + Math.PI / 2, 0]}
            />
          );
        })}
      </Instances>

      {/* shutter release in its collared housing, slightly sloped */}
      <mesh position={[0.94, 0.975, 0.08]} material={mats.knurled}>
        <cylinderGeometry args={[0.2, 0.215, 0.045, 64]} />
      </mesh>
      <mesh
        position={[0.94, 1.03, 0.08]}
        rotation={[0.06, 0, -0.05]}
        material={mats.silver}
      >
        <cylinderGeometry args={[0.115, 0.125, 0.065, 48]} />
      </mesh>

      {/* record button — translucent, back-lit cap */}
      <mesh position={[0.58, 0.978, 0.22]} material={mats.plastic}>
        <cylinderGeometry args={[0.082, 0.088, 0.03, 36]} />
      </mesh>
      <mesh position={[0.58, 1.012, 0.22]} material={mats.recordCap}>
        <cylinderGeometry args={[0.062, 0.062, 0.045, 36]} />
      </mesh>

      {/* rear command dial (wheel peeking over the top-right) & front dial */}
      <mesh
        position={[0.86, 0.9, 0.3]}
        rotation={[0, 0, Math.PI / 2]}
        material={mats.knurled}
      >
        <cylinderGeometry args={[0.115, 0.115, 0.36, 36]} />
      </mesh>
      <mesh
        position={[1.16, 0.62, -0.34]}
        rotation={[0, 0, Math.PI / 2]}
        material={mats.knurled}
      >
        <cylinderGeometry args={[0.135, 0.135, 0.1, 36]} />
      </mesh>

      {/* hot shoe with rails */}
      <RoundedBox
        args={[0.5, 0.03, 0.33]}
        radius={0.012}
        smoothness={2}
        position={[0.08, 0.975, 0]}
        material={mats.silver}
      />
      <RoundedBox
        args={[0.5, 0.034, 0.05]}
        radius={0.01}
        smoothness={2}
        position={[0.08, 0.997, 0.135]}
        material={mats.silver}
      />
      <RoundedBox
        args={[0.5, 0.034, 0.05]}
        radius={0.01}
        smoothness={2}
        position={[0.08, 0.997, -0.135]}
        material={mats.silver}
      />
      <mesh position={[0.08, 0.993, 0]} material={mats.knurled}>
        <cylinderGeometry args={[0.028, 0.028, 0.012, 20]} />
      </mesh>

      {/* glowing tally LED + AF-assist lamp */}
      <mesh position={[0.35, 0.966, -0.27]} material={mats.led}>
        <cylinderGeometry args={[0.022, 0.022, 0.012, 20]} />
      </mesh>
      <mesh
        position={[-0.86, 0.28, -0.318]}
        rotation={[Math.PI / 2, 0, 0]}
        material={mats.accent}
      >
        <cylinderGeometry args={[0.028, 0.028, 0.012, 20]} />
      </mesh>

      {/* strap lugs + side port flap */}
      <mesh position={[-1.3, 0.62, 0.02]} rotation={[0, Math.PI / 2, 0]} material={mats.silver}>
        <torusGeometry args={[0.05, 0.018, 12, 28]} />
      </mesh>
      <mesh position={[1.39, 0.5, 0.02]} rotation={[0, Math.PI / 2, 0]} material={mats.silver}>
        <torusGeometry args={[0.05, 0.018, 12, 28]} />
      </mesh>
      <RoundedBox
        args={[0.03, 0.4, 0.44]}
        radius={0.018}
        smoothness={2}
        position={[-1.283, 0.02, 0.02]}
        material={mats.plastic}
      />
      <RoundedBox
        args={[0.03, 0.26, 0.3]}
        radius={0.018}
        smoothness={2}
        position={[-1.285, -0.4, -0.06]}
        material={mats.rubber}
      />

      {/* tripod plate */}
      <mesh position={[0, -0.83, 0]} material={mats.silver}>
        <boxGeometry args={[0.42, 0.025, 0.42]} />
      </mesh>
      <mesh position={[0, -0.845, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.knurled}>
        <cylinderGeometry args={[0.045, 0.045, 0.02, 20]} />
      </mesh>

      {/* ------------------------------ lens -------------------------------- */}
      <mesh geometry={geos.mount} position={[0, -0.04, -0.36]} material={mats.silver} />
      {/* accent mount ring */}
      <mesh position={[0, -0.04, -0.425]} material={mats.accent}>
        <torusGeometry args={[0.455, 0.018, 14, 80]} />
      </mesh>
      <mesh
        geometry={geos.barrel}
        position={[0, -0.04, -0.42]}
        material={mats.barrel}
      />
      {/* ribbed zoom ring */}
      <mesh position={[0, -0.04, -0.7]} rotation={[Math.PI / 2, 0, 0]} material={mats.rubber}>
        <cylinderGeometry args={[0.468, 0.468, 0.26, 80, 1, true]} />
      </mesh>
      {/* ribbed focus ring */}
      <mesh position={[0, -0.04, -1.34]} rotation={[Math.PI / 2, 0, 0]} material={mats.rubber}>
        <cylinderGeometry args={[0.452, 0.452, 0.16, 80, 1, true]} />
      </mesh>
      {/* machined silver chamfer rings */}
      {[-0.545, -0.86, -1.44].map((z) => (
        <mesh key={z} position={[0, -0.04, z]} material={mats.silver}>
          <torusGeometry args={[0.457, 0.009, 10, 80]} />
        </mesh>
      ))}
      {/* front bezel */}
      <mesh position={[0, -0.04, -1.555]} material={mats.knurled}>
        <torusGeometry args={[0.415, 0.03, 16, 80]} />
      </mesh>
      {/* recessed optics: iris, inner bounce, curved front element */}
      <mesh position={[0, -0.04, -1.32]} material={mats.aperture}>
        <primitive object={geos.irisA} attach="geometry" />
      </mesh>
      <mesh position={[0, -0.04, -1.34]} material={mats.aperture}>
        <primitive object={geos.irisB} attach="geometry" />
      </mesh>
      <mesh position={[0, -0.04, -1.48]} material={mats.innerGlow}>
        <circleGeometry args={[0.33, 40]} />
      </mesh>
      <mesh
        geometry={geos.dome}
        position={[0, -0.04, -0.708]}
        material={mats.lensGlass}
      />
      {low ? null : null}
    </group>
  );
}
