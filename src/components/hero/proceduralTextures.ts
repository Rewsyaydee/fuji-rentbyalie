import * as THREE from "three";
import { linearToSrgb, precompensateLinear, srgbToLinear } from "@/lib/aces";

/* ==========================================================================
 * Procedural helpers for the hero: the satin studio-floor roughness map and
 * the ACES pre-compensated gallery photos that live on the camera's LCD.
 * ======================================================================== */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Value noise on a wrapping grid → tileable 0..1 field. */
function tileNoise(size: number, grid: number, rnd: () => number): Float32Array {
  const g = new Float32Array(grid * grid);
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * grid;
    const y0 = Math.floor(fy) % grid;
    const y1 = (y0 + 1) % grid;
    const ty = fy - Math.floor(fy);
    const sy = ty * ty * (3 - 2 * ty);
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * grid;
      const x0 = Math.floor(fx) % grid;
      const x1 = (x0 + 1) % grid;
      const tx = fx - Math.floor(fx);
      const sx = tx * tx * (3 - 2 * tx);
      const a = g[y0 * grid + x0];
      const b = g[y0 * grid + x1];
      const c = g[y1 * grid + x0];
      const d = g[y1 * grid + x1];
      const top = a + (b - a) * sx;
      const bot = c + (d - c) * sx;
      out[y * size + x] = top + (bot - top) * sy;
    }
  }
  return out;
}

/** Fractal sum of tileable value noise, normalised to 0..1. */
function fbm(
  size: number,
  seed: number,
  octaves: Array<[grid: number, amp: number]>,
): Float32Array {
  const rnd = mulberry32(seed);
  const out = new Float32Array(size * size);
  let total = 0;
  for (const [grid, amp] of octaves) {
    const n = tileNoise(size, grid, rnd);
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    total += amp;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

function heightToRoughness(
  h: Float32Array,
  size: number,
  lo: number,
  hi: number,
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < h.length; i++) {
    const v = (hi - (hi - lo) * h[i]) * 255;
    const o = i * 4;
    out[o] = v;
    out[o + 1] = v;
    out[o + 2] = v;
    out[o + 3] = 255;
  }
  return out;
}

function toTexture(
  data: Uint8ClampedArray<ArrayBuffer>,
  size: number,
  colorSpace: THREE.ColorSpace,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");
  ctx.putImageData(new ImageData(data, size, size), 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = colorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export interface HeroStageTextures {
  /** soft mottling for the studio floor's roughness */
  floorRoughness: THREE.CanvasTexture;
  dispose: () => void;
}

/** The single texture the cream hero stage needs — one 256 px tile. */
export function createHeroStageTextures(): HeroStageTextures {
  const size = 256;
  const floorH = fbm(size, 53, [
    [4, 0.45],
    [12, 0.3],
    [48, 0.25],
  ]);
  const floorRoughness = toTexture(
    heightToRoughness(floorH, size, 0.84, 1.0),
    size,
    THREE.NoColorSpace,
  );
  return {
    floorRoughness,
    dispose: () => floorRoughness.dispose(),
  };
}

/* --------------------------------- LCD photo ------------------------------- */

const SRGB_LUT = (() => {
  const lut = new Float32Array(256);
  for (let i = 0; i < 256; i++) lut[i] = srgbToLinear(i / 255);
  return lut;
})();

/**
 * The rear-LCD copy of a gallery photo. Pixels are run through the inverse
 * ACES curve (capped just under the bloom threshold) so that, once the
 * composer's `<ToneMapping mode={ACES_FILMIC}>` has done its work, the screen
 * matches the DOM photo it replaces for the scroll hand-over.
 *
 * The source is centre-cropped (`object-cover`) into the LCD's aspect ratio,
 * matching how the DOM photo fills its frame, so the texture never stretches.
 */
export function createLcdTexture(
  image: CanvasImageSource,
  width: number,
  height: number = Math.round(width / 1.5),
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D canvas context unavailable");
  try {
    const source = image as unknown as {
      naturalWidth?: number;
      naturalHeight?: number;
      videoWidth?: number;
      videoHeight?: number;
      width?: number | SVGAnimatedLength;
      height?: number | SVGAnimatedLength;
    };
    const sw = Number(source.naturalWidth ?? source.videoWidth ?? source.width) || 0;
    const sh = Number(source.naturalHeight ?? source.videoHeight ?? source.height) || 0;
    if (sw > 0 && sh > 0) {
      const srcAspect = sw / sh;
      const dstAspect = width / height;
      let cropW = sw;
      let cropH = sh;
      if (srcAspect > dstAspect) {
        cropW = sh * dstAspect;
      } else if (srcAspect < dstAspect) {
        cropH = sw / dstAspect;
      }
      ctx.drawImage(
        image,
        (sw - cropW) / 2,
        (sh - cropH) / 2,
        cropW,
        cropH,
        0,
        0,
        width,
        height,
      );
    } else {
      ctx.drawImage(image, 0, 0, width, height);
    }
    const frame = ctx.getImageData(0, 0, width, height);
    const d = frame.data;
    for (let i = 0; i < d.length; i += 4) {
      const lin = precompensateLinear([
        SRGB_LUT[d[i]],
        SRGB_LUT[d[i + 1]],
        SRGB_LUT[d[i + 2]],
      ]);
      d[i] = Math.round(linearToSrgb(lin[0]) * 255);
      d[i + 1] = Math.round(linearToSrgb(lin[1]) * 255);
      d[i + 2] = Math.round(linearToSrgb(lin[2]) * 255);
      d[i + 3] = 255;
    }
    ctx.putImageData(frame, 0, 0);
  } catch {
    // If the browser refuses pixel access the plain draw is still a valid map.
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
