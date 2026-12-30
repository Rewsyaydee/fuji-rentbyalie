/**
 * Shared numbers for the hero match-frame.
 * The same values drive the R3F camera and the DOM photo's target rectangle,
 * so the full-bleed photo lands exactly on the camera's rear LCD.
 *
 * The X-M5 rig models its vari-angle LCD at local (0.28, −0.06, −0.498) with
 * the rear facing −z. The hero mounts the rig with `root.rotation.y = π`, so
 * in hero space the screen plane sits at (−0.28, −0.06, +0.498) facing the
 * camera and spans 1.74 × 1.04 world units.
 */
export const HERO_CAMERA = { fov: 30, z: 6 } as const;

export const HERO_LCD = {
  x: -0.28,
  y: -0.06,
  z: 0.498,
  width: 1.74,
  height: 1.04,
} as const;

/** Yaw (radians) applied to the rig at rest so the rear LCD faces the viewer. */
export const HERO_RIG_YAW = Math.PI;

export interface LcdRect {
  /** centre, as a fraction of the viewport */
  cx: number;
  cy: number;
  /** size, as a fraction of the viewport */
  w: number;
  h: number;
}

/** Shrink the camera on narrow portrait screens so the kit still fits. */
export function cameraFit(aspect: number): number {
  return Math.min(1, aspect / 1.15);
}

export function lcdScreenRect(aspect: number): LcdRect {
  const visibleH =
    2 *
    (HERO_CAMERA.z - HERO_LCD.z) *
    Math.tan((HERO_CAMERA.fov * Math.PI) / 360);
  const visibleW = visibleH * aspect;
  const fit = cameraFit(aspect);
  return {
    cx: 0.5 + (HERO_LCD.x * fit) / visibleW,
    cy: 0.5 - (HERO_LCD.y * fit) / visibleH,
    w: (HERO_LCD.width * fit) / visibleW,
    h: (HERO_LCD.height * fit) / visibleH,
  };
}
