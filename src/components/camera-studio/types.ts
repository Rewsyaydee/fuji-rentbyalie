import type * as THREE from "three";

export type RigKey = "dslr" | "xt30" | "xm5";

export type StudioPreset = "cream" | "obsidian";

export type StudioQuality = "high" | "low";

export type CameraView = "hero" | "lens" | "top" | "rear" | "side";

export interface ExplodeOffsets {
  prismY: number;
  topY: number;
  rearZ: number;
  mZ: number;
  bZ: number;
  aZ: number;
  fZ: number;
  oZ: number;
  hZ: number;
}

export interface ApertureBlade {
  pivot: THREE.Group;
  baseAng: number;
}

export interface RearLook {
  theta: number;
  phi: number;
  radius: number;
  look: [number, number, number];
}

export interface Rig {
  key: RigKey;
  title: string;
  subtitle: string;
  lcdLabel: string;
  apertureLabel: string;

  root: THREE.Group;
  chassisPivot: THREE.Group;
  prismGroup: THREE.Group;
  topDeckGroup: THREE.Group;
  rearGroup: THREE.Group;
  flashPivot: THREE.Group;
  lcdPivot: THREE.Group;
  lcdTilt: THREE.Group;
  shutterButton: THREE.Mesh;
  shutterRestY: number;

  lensGroup: THREE.Group;
  lensBaseZ: number;
  lensMountPart: THREE.Group;
  lensBarrelPart: THREE.Group;
  lensFocusPart: THREE.Group;
  lensAperturePart: THREE.Group;
  lensOpticsPart: THREE.Group;
  hoodGroup: THREE.Group;

  focusRing: THREE.Object3D;
  midLensGlass: THREE.Object3D;
  midLensBaseZ: number;

  apertureBlades: ApertureBlade[];
  strapRings: THREE.Group[];
  matAfLamp: THREE.MeshStandardMaterial;
  matStatusLed: THREE.MeshStandardMaterial;
  matFlashBulb: THREE.MeshStandardMaterial;

  afBloom: THREE.Sprite;
  ledBloom: THREE.Sprite;
  flashBloom: THREE.Sprite;

  lcdMaterial: THREE.MeshBasicMaterial;
  topLcdMaterial?: THREE.MeshBasicMaterial;

  flashOpenAngle: number;
  explodeOffsets: ExplodeOffsets;
  lcdMode: "flip" | "tilt";
  rearLook: RearLook;
}

export interface LcdState {
  aperture: number;
  focus: number;
  shutterCount: number;
  capturedFlash: number;
  afLocked: boolean;
}

export interface StudioState extends LcdState {
  flashOpen: boolean;
  exploded: boolean;
  lensDetached: boolean;
  lcdOpen: boolean;
  hoodOn: boolean;
  shutterBusy: boolean;
  switching: boolean;
}
