import * as THREE from "three";
import { linearToSrgb, precompensateLinear, srgbToLinear } from "@/lib/aces";

/* ==========================================================================
 * Procedural surface textures for the hero camera.
 *
 * Everything is generated once per mount (small tiles — 384 / 256 px — are
 * plenty at the hero's on-screen size) and freed by `dispose()`. Every
 * pattern is tileable, so normal / roughness / AO maps derived from the same
 * height field line up and repeat without seams.
 * ======================================================================== */

type Octave = [grid: number, amp: number];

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
function fbm(size: number, seed: number, octaves: Octave[]): Float32Array {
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

/** Wrapping Worley (cellular) noise → distances to the nearest / 2nd cell point. */
function worley(size: number, cells: number, seed: number) {
  const rnd = mulberry32(seed);
  const pts = new Float32Array(cells * cells * 2);
  for (let i = 0; i < cells * cells; i++) {
    pts[i * 2] = 0.16 + rnd() * 0.68;
    pts[i * 2 + 1] = 0.16 + rnd() * 0.68;
  }
  const f1 = new Float32Array(size * size);
  const f2 = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = (x / size) * cells;
      const py = (y / size) * cells;
      const cx = Math.floor(px);
      const cy = Math.floor(py);
      let d1 = 9;
      let d2 = 9;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const gx = (((cx + ox) % cells) + cells) % cells;
          const gy = (((cy + oy) % cells) + cells) % cells;
          const i = (gy * cells + gx) * 2;
          const qx = pts[i] + (cx + ox - gx);
          const qy = pts[i + 1] + (cy + oy - gy);
          const dx = px - qx;
          const dy = py - qy;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < d1) {
            d2 = d1;
            d1 = d;
          } else if (d < d2) {
            d2 = d;
          }
        }
      }
      f1[y * size + x] = d1;
      f2[y * size + x] = d2;
    }
  }
  return { f1, f2 };
}

/* ------------------------------ map builders ------------------------------ */

function heightToNormal(
  h: Float32Array,
  size: number,
  strength: number,
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    const yu = ((y - 1 + size) % size) * size;
    const yd = ((y + 1) % size) * size;
    const yc = y * size;
    for (let x = 0; x < size; x++) {
      const xl = (x - 1 + size) % size;
      const xr = (x + 1) % size;
      const dx = (h[yc + xr] - h[yc + xl]) * strength;
      const dy = (h[yd + x] - h[yu + x]) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1;
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      nx *= inv;
      ny *= inv;
      nz = inv;
      const i = (yc + x) * 4;
      out[i] = (nx * 0.5 + 0.5) * 255;
      out[i + 1] = (ny * 0.5 + 0.5) * 255;
      out[i + 2] = (nz * 0.5 + 0.5) * 255;
      out[i + 3] = 255;
    }
  }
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

function heightToAo(
  h: Float32Array,
  size: number,
  depth: number,
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < h.length; i++) {
    const ao = 1 - depth * (1 - Math.min(1, Math.max(0, h[i])));
    const v = ao * 255;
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

/* --------------------------------- surfaces -------------------------------- */

export interface SurfaceMaps {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
}

export interface HeroTextures {
  /** pebbled leatherette — grip wrap */
  leatherette: SurfaceMaps;
  /** bead-blasted anodised magnesium — chassis shell */
  magnesium: SurfaceMaps;
  /** striped knurling — dials, mount collar */
  knurl: SurfaceMaps;
  /** ring ribs — rubber zoom / focus rings */
  ribbed: SurfaceMaps;
  /** fine brushed metal — top plate, machined rings, hot shoe */
  brushed: SurfaceMaps;
  /** soft mottling for the studio floor's roughness */
  floorRoughness: THREE.CanvasTexture;
  dispose: () => void;
}

export function createHeroTextures(): HeroTextures {
  const owned: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    owned.push(t);
    return t;
  };
  const surface = (
    h: Float32Array,
    size: number,
    normalStrength: number,
    roughLo: number,
    roughHi: number,
    aoDepth: number,
  ): SurfaceMaps => ({
    normalMap: track(
      toTexture(heightToNormal(h, size, normalStrength), size, THREE.NoColorSpace),
    ),
    roughnessMap: track(
      toTexture(heightToRoughness(h, size, roughLo, roughHi), size, THREE.NoColorSpace),
    ),
    aoMap: track(toTexture(heightToAo(h, size, aoDepth), size, THREE.NoColorSpace)),
  });

  /* --- 1. Leatherette: cellular pebbles, worn peaks + matte valleys --- */
  {
    const size = 384;
    const { f1, f2 } = worley(size, 20, 11);
    const h = new Float32Array(size * size);
    for (let i = 0; i < h.length; i++) {
      const dome = Math.max(0, 1 - f1[i] * 1.22);
      const lip = Math.min(1, Math.max(0, (f2[i] - f1[i]) * 3.4));
      h[i] = Math.min(1, dome * (0.52 + 0.48 * lip));
    }
    const leatherette = surface(h, size, 3.4, 0.68, 0.96, 0.42);

    /* --- 2. Magnesium: fine bead-blasted micro grain --- */
    const size2 = 384;
    const grain = fbm(size2, 23, [
      [192, 0.5],
      [96, 0.28],
      [8, 0.22],
    ]);
    const magnesium = surface(grain, size2, 1.35, 0.42, 0.58, 0.14);

    /* --- 3. Knurl: vertical flutes for metal dials --- */
    const size3 = 256;
    const knurlH = new Float32Array(size3 * size3);
    for (let y = 0; y < size3; y++) {
      for (let x = 0; x < size3; x++) {
        knurlH[y * size3 + x] = 0.5 + 0.5 * Math.sin((x / size3) * Math.PI * 2 * 30);
      }
    }
    const knurl = surface(knurlH, size3, 2.4, 0.22, 0.34, 0.3);

    /* --- 4. Ribbed rubber: rings around the lens barrel --- */
    const size4 = 256;
    const ribbedH = new Float32Array(size4 * size4);
    for (let y = 0; y < size4; y++) {
      const v = 0.5 + 0.5 * Math.sin((y / size4) * Math.PI * 2 * 26);
      for (let x = 0; x < size4; x++) ribbedH[y * size4 + x] = v;
    }
    const ribbed = surface(ribbedH, size4, 2.2, 0.58, 0.84, 0.32);

    /* --- 5. Brushed metal: hairline streaks --- */
    const size5 = 256;
    const streak = fbm(size5, 41, [
      [128, 0.55],
      [32, 0.45],
    ]);
    const brushedH = new Float32Array(size5 * size5);
    for (let y = 0; y < size5; y++) {
      for (let x = 0; x < size5; x++) {
        const line = 0.5 + 0.5 * Math.sin((x / size5) * Math.PI * 2 * 64);
        brushedH[y * size5 + x] = 0.55 * line + 0.45 * streak[y * size5 + x];
      }
    }
    const brushed = surface(brushedH, size5, 1.7, 0.18, 0.34, 0.08);

    /* --- Floor: gentle mottling (multiplied by the 0.78 base roughness) --- */
    const size6 = 256;
    const floorH = fbm(size6, 53, [
      [4, 0.45],
      [12, 0.3],
      [48, 0.25],
    ]);
    const floorRoughness = track(
      toTexture(heightToRoughness(floorH, size6, 0.84, 1.0), size6, THREE.NoColorSpace),
    );

    return {
      leatherette,
      magnesium,
      knurl,
      ribbed,
      brushed,
      floorRoughness,
      dispose: () => {
        for (const t of owned) t.dispose();
        owned.length = 0;
      },
    };
  }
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
 */
export function createLcdTexture(
  image: CanvasImageSource,
  width: number,
): THREE.CanvasTexture {
  const height = Math.round(width / 1.5); // matches HERO_LCD 1.5 : 1.0
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D canvas context unavailable");
  try {
    ctx.drawImage(image, 0, 0, width, height);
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
