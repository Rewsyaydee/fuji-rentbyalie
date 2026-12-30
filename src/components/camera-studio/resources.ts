import * as THREE from "three";
import { createLcdSystem, type LcdSystem } from "./lcd";
import {
  createBloomSpriteTexture,
  createBrushedMetalTexture,
  createFresnelFlashTexture,
  createKnurlTexture,
  createLeatherPBR,
} from "./textures";
import type { StudioQuality } from "./types";

/**
 * Every GPU resource a studio scene owns. Materials are shared across the
 * three rigs; textures, materials and geometries are tracked so a single
 * `dispose()` frees everything when the canvas unmounts.
 */
export interface StudioResources {
  quality: StudioQuality;
  lcd: LcdSystem;

  fresnelTex: THREE.CanvasTexture;
  bloomRedTex: THREE.CanvasTexture;
  bloomGreenTex: THREE.CanvasTexture;
  bloomWhiteTex: THREE.CanvasTexture;
  bloomCyanTex: THREE.CanvasTexture;

  matBody: THREE.MeshStandardMaterial;
  matSilver: THREE.MeshStandardMaterial;
  matLeather: THREE.MeshStandardMaterial;
  matLeatherFine: THREE.MeshStandardMaterial;
  matRubber: THREE.MeshStandardMaterial;
  matRubberSmooth: THREE.MeshStandardMaterial;
  matChrome: THREE.MeshStandardMaterial;
  matDarkMetal: THREE.MeshStandardMaterial;
  matKnurlMetal: THREE.MeshStandardMaterial;
  matKnurlSilver: THREE.MeshStandardMaterial;
  matRedRing: THREE.MeshStandardMaterial;
  matGold: THREE.MeshStandardMaterial;
  matSensor: THREE.MeshStandardMaterial;
  matGlassOuter: THREE.MeshPhysicalMaterial;
  matGlassMagenta: THREE.MeshPhysicalMaterial;
  matFujiGlass: THREE.MeshPhysicalMaterial;

  tex<T extends THREE.Texture>(texture: T): T;
  mat<T extends THREE.Material>(material: T): T;
  trackGeometry(geometry: THREE.BufferGeometry): void;
  dispose(): void;
}

export function createStudioResources(
  quality: StudioQuality = "high",
): StudioResources {
  const low = quality === "low";
  const textures = new Set<THREE.Texture>();
  const materials = new Set<THREE.Material>();
  const geometries = new Set<THREE.BufferGeometry>();

  const tex = <T extends THREE.Texture>(texture: T): T => {
    textures.add(texture);
    return texture;
  };
  const mat = <T extends THREE.Material>(material: T): T => {
    materials.add(material);
    return material;
  };

  const lcd = createLcdSystem();

  const leatherPBR = createLeatherPBR(3, 2, low ? 2800 : 5600);
  const leatherFinePBR = createLeatherPBR(4, 2, low ? 3600 : 7200);
  Object.values(leatherPBR).forEach(tex);
  Object.values(leatherFinePBR).forEach(tex);

  const knurlTex = tex(createKnurlTexture(76));
  const rubberKnurlTex = tex(createKnurlTexture(46));
  const brushedDarkTex = tex(createBrushedMetalTexture(118, 56));
  const brushedSilverTex = tex(createBrushedMetalTexture(216, 40));
  const fresnelTex = tex(createFresnelFlashTexture());

  const bloomRedTex = tex(
    createBloomSpriteTexture("rgba(255,210,210,0.95)", "rgba(239,68,68,0.52)"),
  );
  const bloomGreenTex = tex(
    createBloomSpriteTexture("rgba(210,255,225,0.95)", "rgba(34,197,94,0.45)"),
  );
  const bloomWhiteTex = tex(
    createBloomSpriteTexture("rgba(255,255,255,1.0)", "rgba(255,244,214,0.55)"),
  );
  const bloomCyanTex = tex(
    createBloomSpriteTexture("rgba(220,248,255,0.95)", "rgba(56,189,248,0.45)"),
  );

  /* Shared PBR materials (r187 colour management: bumpScale stays scalar). */
  const matBody = mat(
    new THREE.MeshStandardMaterial({
      color: "#1a1c21",
      roughness: 0.42,
      metalness: 0.42,
      bumpMap: brushedDarkTex,
      bumpScale: 0.008,
      envMapIntensity: 0.9,
    }),
  );
  const matSilver = mat(
    new THREE.MeshStandardMaterial({
      color: "#cfd5dd",
      roughness: 0.24,
      metalness: 0.9,
      bumpMap: brushedSilverTex,
      bumpScale: 0.01,
      envMapIntensity: 1.05,
    }),
  );
  const matLeather = mat(
    new THREE.MeshStandardMaterial({
      color: "#262a32",
      map: leatherPBR.map,
      bumpMap: leatherPBR.bumpMap,
      bumpScale: 0.036,
      roughnessMap: leatherPBR.roughnessMap,
      roughness: 0.92,
      metalness: 0.04,
      envMapIntensity: 0.7,
    }),
  );
  const matLeatherFine = mat(
    new THREE.MeshStandardMaterial({
      color: "#20232a",
      map: leatherFinePBR.map,
      bumpMap: leatherFinePBR.bumpMap,
      bumpScale: 0.04,
      roughnessMap: leatherFinePBR.roughnessMap,
      roughness: 0.9,
      metalness: 0.03,
      envMapIntensity: 0.7,
    }),
  );
  const matRubber = mat(
    new THREE.MeshStandardMaterial({
      color: "#121316",
      bumpMap: rubberKnurlTex,
      bumpScale: 0.05,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  const matRubberSmooth = mat(
    new THREE.MeshStandardMaterial({
      color: "#14161a",
      roughness: 0.85,
      metalness: 0.02,
    }),
  );
  const matChrome = mat(
    new THREE.MeshStandardMaterial({
      color: "#e2e6ec",
      roughness: 0.18,
      metalness: 0.97,
      bumpMap: brushedSilverTex,
      bumpScale: 0.005,
      envMapIntensity: 1.2,
    }),
  );
  const matDarkMetal = mat(
    new THREE.MeshStandardMaterial({
      color: "#242730",
      roughness: 0.28,
      metalness: 0.85,
      bumpMap: brushedDarkTex,
      bumpScale: 0.01,
    }),
  );
  const matKnurlMetal = mat(
    new THREE.MeshStandardMaterial({
      color: "#2d313a",
      roughness: 0.32,
      metalness: 0.88,
      bumpMap: knurlTex,
      bumpScale: 0.048,
    }),
  );
  const matKnurlSilver = mat(
    new THREE.MeshStandardMaterial({
      color: "#c4cbd4",
      roughness: 0.28,
      metalness: 0.94,
      bumpMap: knurlTex,
      bumpScale: 0.045,
    }),
  );
  const matRedRing = mat(
    new THREE.MeshStandardMaterial({
      color: "#dc2626",
      roughness: 0.22,
      metalness: 0.68,
      emissive: "#450a0a",
      emissiveIntensity: 0.32,
    }),
  );
  const matGold = mat(
    new THREE.MeshStandardMaterial({
      color: "#eab308",
      roughness: 0.22,
      metalness: 0.98,
    }),
  );
  const matSensor = mat(
    new THREE.MeshStandardMaterial({
      color: "#0891b2",
      emissive: "#083344",
      emissiveIntensity: 0.55,
      roughness: 0.06,
      metalness: 0.96,
    }),
  );

  /*
   * Lens glass: full physical transmission on desktop/high tier, a cheap
   * translucent clearcoat glass on the low tier where the extra transmission
   * pass is not worth the frame budget.
   */
  const matGlassOuter = mat(
    low
      ? new THREE.MeshPhysicalMaterial({
          color: "#bbf7d0",
          roughness: 0.04,
          metalness: 0.3,
          transparent: true,
          opacity: 0.42,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          envMapIntensity: 1.5,
          depthWrite: false,
        })
      : new THREE.MeshPhysicalMaterial({
          color: "#bbf7d0",
          roughness: 0.03,
          metalness: 0.06,
          transmission: 0.84,
          transparent: true,
          opacity: 0.56,
          reflectivity: 1.0,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          ior: 1.5,
          thickness: 0.4,
          envMapIntensity: 1.4,
        }),
  );
  const matGlassMagenta = mat(
    new THREE.MeshPhysicalMaterial({
      color: "#e9d5ff",
      roughness: 0.04,
      metalness: 0.08,
      transparent: true,
      opacity: 0.42,
      clearcoat: 1.0,
    }),
  );
  const matFujiGlass = mat(
    low
      ? new THREE.MeshPhysicalMaterial({
          color: "#d1fae5",
          roughness: 0.04,
          metalness: 0.3,
          transparent: true,
          opacity: 0.4,
          clearcoat: 1.0,
          envMapIntensity: 1.5,
          depthWrite: false,
        })
      : new THREE.MeshPhysicalMaterial({
          color: "#d1fae5",
          roughness: 0.03,
          metalness: 0.08,
          transmission: 0.82,
          transparent: true,
          opacity: 0.54,
          clearcoat: 1.0,
          ior: 1.5,
          thickness: 0.4,
          envMapIntensity: 1.4,
        }),
  );

  textures.add(lcd.topLcdTex);
  Object.values(lcd.rearTex).forEach((t) => textures.add(t));

  return {
    quality,
    lcd,
    fresnelTex,
    bloomRedTex,
    bloomGreenTex,
    bloomWhiteTex,
    bloomCyanTex,
    matBody,
    matSilver,
    matLeather,
    matLeatherFine,
    matRubber,
    matRubberSmooth,
    matChrome,
    matDarkMetal,
    matKnurlMetal,
    matKnurlSilver,
    matRedRing,
    matGold,
    matSensor,
    matGlassOuter,
    matGlassMagenta,
    matFujiGlass,
    tex,
    mat,
    trackGeometry: (geometry) => {
      geometries.add(geometry);
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      geometries.clear();
      materials.forEach((m) => m.dispose());
      materials.clear();
      textures.forEach((t) => t.dispose());
      textures.clear();
      lcd.dispose();
    },
  };
}
