import type * as THREE from "three";
import type { StudioResources } from "../resources";
import type { RearLook, Rig, RigKey } from "../types";
import { buildDslrBody } from "./buildDslr";
import { buildXm5Body } from "./buildXm5";
import { buildXt30Body } from "./buildXt30";
import { addBloomSprite, addInstancedKnurlRing, trackRigGeometries } from "./shared";

/** Static model metadata so HUD labels render before a rig is built. */
export interface RigInfo {
  title: string;
  subtitle: string;
  lcdLabel: string;
  apertureLabel: string;
  rearLook: RearLook;
}

export const RIG_INFO: Record<RigKey, RigInfo> = {
  dslr: {
    title: "AURA-X1 DSLR",
    subtitle: "50mm f/1.4 • Studio Preview",
    lcdLabel: "Flip LCD",
    apertureLabel: "Aperture Iris (9 Blades)",
    rearLook: { theta: 2.95, phi: 1.32, radius: 6.1, look: [0.0, 0.1, -0.4] },
  },
  xt30: {
    title: "FUJIFILM X-T30 II",
    subtitle: "XF 35mm f/1.4 R • Silver Edition",
    lcdLabel: "Tilt LCD",
    apertureLabel: "Aperture Iris (7 Blades)",
    rearLook: { theta: 3.05, phi: 1.32, radius: 5.8, look: [0.0, 0.05, -0.3] },
  },
  xm5: {
    title: "FUJIFILM X-M5",
    /*
     * The procedural body is modelled with the compact XF 27mm pancake from
     * the source reference, but the rental kit ships with the XC 15–45mm zoom
     * — keep the HUD label on the real kit so the studio never misleads.
     */
    subtitle: "XC 15–45mm Kit • Vlog Silver",
    lcdLabel: "Flip LCD",
    apertureLabel: "Aperture Iris (7 Blades)",
    rearLook: { theta: 2.95, phi: 1.32, radius: 5.5, look: [0.0, 0.04, -0.25] },
  },
};

const BUILDERS: Record<RigKey, (res: StudioResources) => Rig> = {
  dslr: buildDslrBody,
  xt30: buildXt30Body,
  xm5: buildXm5Body,
};

/**
 * Builds one procedural rig and attaches the instanced CNC knurl teeth,
 * emissive bloom sprites and shadow flags. Geometry is registered with the
 * shared resources so unmounting the canvas frees every buffer.
 */
export function buildRig(key: RigKey, res: StudioResources): Rig {
  const rig = BUILDERS[key](res);
  const info = RIG_INFO[key];
  rig.title = info.title;
  rig.subtitle = info.subtitle;
  rig.lcdLabel = info.lcdLabel;
  rig.apertureLabel = info.apertureLabel;
  rig.rearLook = info.rearLook;
  const low = res.quality === "low";

  /* Instanced CNC knurl teeth around each focus ring (reduced count on low tier). */
  if (key === "dslr") {
    addInstancedKnurlRing(
      res,
      rig.lensFocusPart,
      0.968,
      1.02,
      0.56,
      low ? 40 : 68,
      0.032,
      0.026,
      "#14161b",
    );
  } else if (key === "xt30") {
    addInstancedKnurlRing(
      res,
      rig.lensFocusPart,
      0.832,
      0.74,
      0.39,
      low ? 44 : 76,
      0.022,
      0.022,
      "#222630",
    );
  } else {
    addInstancedKnurlRing(
      res,
      rig.lensFocusPart,
      0.776,
      0.52,
      0.22,
      low ? 42 : 72,
      0.019,
      0.018,
      "#242833",
    );
  }

  /* Emissive halo sprites on AF lamp, rear status LED and flash bulb. */
  if (key === "dslr") {
    rig.afBloom = addBloomSprite(res, rig.chassisPivot, res.bloomRedTex, -0.76, 0.56, 0.72, 0.34, 0.22);
    rig.ledBloom = addBloomSprite(res, rig.rearGroup, res.bloomGreenTex, -1.32, -0.36, -0.7, 0.22, 0.25);
    rig.flashBloom = addBloomSprite(res, rig.flashPivot, res.bloomWhiteTex, 0, -0.02, 0.44, 1.5, 0);
  } else if (key === "xt30") {
    rig.afBloom = addBloomSprite(res, rig.chassisPivot, res.bloomRedTex, -0.78, 0.48, 0.5, 0.3, 0.18);
    rig.ledBloom = addBloomSprite(res, rig.rearGroup, res.bloomGreenTex, -0.82, 0.64, -0.49, 0.2, 0.26);
    rig.flashBloom = addBloomSprite(res, rig.flashPivot, res.bloomWhiteTex, 0, -0.02, 0.34, 1.35, 0);
  } else {
    rig.afBloom = addBloomSprite(res, rig.chassisPivot, res.bloomCyanTex, -0.74, 0.42, 0.48, 0.28, 0.2);
    rig.ledBloom = addBloomSprite(res, rig.rearGroup, res.bloomGreenTex, -0.78, 0.56, -0.48, 0.18, 0.26);
    rig.flashBloom = addBloomSprite(res, rig.flashPivot, res.bloomWhiteTex, 0, -0.01, 0.24, 1.1, 0);
  }

  /* Shadow flags: solid meshes cast + receive; labels/glass never cast. */
  rig.root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
    const transparent = Array.isArray(material)
      ? material.some((m) => m.transparent)
      : Boolean(material?.transparent);
    const instanced = Boolean((mesh as unknown as { isInstancedMesh?: boolean }).isInstancedMesh);
    mesh.castShadow = !transparent && !instanced;
    mesh.receiveShadow = true;
  });

  trackRigGeometries(res, rig.root);
  return rig;
}
