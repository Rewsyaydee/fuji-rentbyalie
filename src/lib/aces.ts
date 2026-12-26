/**
 * ACES Filmic tone mapping — a faithful port of three.js'
 * `ACESFilmicToneMapping` (tonemapping_pars_fragment.glsl.js).
 *
 * The hero renders through `<EffectComposer>` + `<ToneMapping mode={ACES_FILMIC}>`,
 * which means *everything* — the studio background, the fog, the LCD photo —
 * inherits the ACES curve. Anything that must come back out of the composer
 * looking exactly like a CSS colour (the cream backdrop) or like the original
 * photograph (the rear LCD) is pre-compensated with the inverse here.
 */

export type RGB = [number, number, number];

/** Keep in sync with `<Canvas gl={{ toneMappingExposure }}>`. */
export const ACES_EXPOSURE = 1.05;

/** mat3 columns, exactly as three.js declares them in GLSL. */
const ACES_INPUT = [
  [0.59719, 0.076, 0.0284],
  [0.35458, 0.90834, 0.13383],
  [0.04823, 0.01566, 0.83777],
];

const ACES_OUTPUT = [
  [1.60475, -0.10208, -0.00327],
  [-0.53108, 1.10813, -0.07276],
  [-0.07367, -0.00605, 1.07602],
];

function mulCols(m: number[][], v: RGB): RGB {
  return [
    m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2],
    m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2],
    m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2],
  ];
}

/** Invert a mat3 given as GLSL columns. */
function invertCols(m: number[][]): number[][] {
  const a = [
    [m[0][0], m[1][0], m[2][0]],
    [m[0][1], m[1][1], m[2][1]],
    [m[0][2], m[1][2], m[2][2]],
  ];
  const det =
    a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) -
    a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) +
    a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const inv = (r: number, c: number) => {
    const rows = [0, 1, 2].filter((x) => x !== c);
    const cols = [0, 1, 2].filter((x) => x !== r);
    const minor =
      a[rows[0]][cols[0]] * a[rows[1]][cols[1]] -
      a[rows[0]][cols[1]] * a[rows[1]][cols[0]];
    return ((r + c) % 2 === 0 ? minor : -minor) / det;
  };
  // inverse in row-major, returned as columns
  return [0, 1, 2].map((c) => [0, 1, 2].map((r) => inv(r, c)));
}

const ACES_INPUT_INV = invertCols(ACES_INPUT);
const ACES_OUTPUT_INV = invertCols(ACES_OUTPUT);

const RRT_A = 0.0245786;
const RRT_B = 0.000090537;
const RRT_C = 0.983729;
const RRT_D = 0.432951;
const RRT_E = 0.238081;

function rrtOdtFit(v: number): number {
  const a = v * (v + RRT_A) - RRT_B;
  const b = v * (RRT_C * v + RRT_D) + RRT_E;
  return a / b;
}

/** Solve rrtOdtFit(v) = y for v >= 0. */
function inverseRrtOdtFit(y: number): number {
  if (y <= 0) return 0;
  const a = RRT_C * y - 1;
  const b = RRT_D * y - RRT_A;
  const c = RRT_E * y + RRT_B;
  if (Math.abs(a) < 1e-9) return Math.max(0, -c / b);
  const disc = Math.max(0, b * b - 4 * a * c);
  const root = Math.sqrt(disc);
  const v1 = (-b + root) / (2 * a);
  const v2 = (-b - root) / (2 * a);
  const positive = [v1, v2].filter((v) => v >= 0);
  if (positive.length === 0) return 0;
  return Math.min(...positive);
}

/** Three.js ACESFilmicToneMapping: linear in → linear out (clamped 0..1). */
export function acesFilmic(rgb: RGB, exposure = ACES_EXPOSURE): RGB {
  const scaled: RGB = [
    (rgb[0] * exposure) / 0.6,
    (rgb[1] * exposure) / 0.6,
    (rgb[2] * exposure) / 0.6,
  ];
  const fitted = mulCols(ACES_INPUT, scaled).map(rrtOdtFit) as RGB;
  const out = mulCols(ACES_OUTPUT, fitted);
  return out.map((v) => Math.min(1, Math.max(0, v))) as RGB;
}

/**
 * Inverse of {@link acesFilmic}: returns the scene-linear colour that, after
 * ACES at `exposure`, comes out as `target` (linear, unclamped).
 */
export function inverseAcesFilmic(target: RGB, exposure = ACES_EXPOSURE): RGB {
  const v = mulCols(ACES_OUTPUT_INV, target);
  const u = v.map(inverseRrtOdtFit) as RGB;
  const c0 = mulCols(ACES_INPUT_INV, u);
  const k = 0.6 / exposure;
  return c0.map((x) => Math.max(0, x * k)) as RGB;
}

/** sRGB 0..1 → linear. */
export function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** linear → sRGB 0..1. */
export function linearToSrgb(c: number): number {
  return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

export function hexToLinear(hex: string): RGB {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) =>
    srgbToLinear(parseInt(h.slice(i, i + 2), 16) / 255),
  ) as RGB;
}

/**
 * The site cream (#F5F0E6), pre-compensated for ACES at exposure 1.05 so the
 * WebGL backdrop tone-maps back to exactly the CSS colour behind it.
 * (The result is HDR — e.g. r ≈ 2.3 — which `THREE.Color` handles fine.)
 */
export const CREAM_HEX = "#f5f0e6";
export const CREAM_PRECOMP: RGB = inverseAcesFilmic(hexToLinear(CREAM_HEX));

/**
 * The hero LCD photo must not drift when the DOM photo hands over to the
 * WebGL screen, so its pixels are run through the inverse curve first.
 * `cap` keeps the pre-compensated value under the bloom threshold (1.0) —
 * everything up to ~sRGB 224 round-trips exactly, the last stop compresses.
 */
export function precompensateLinear(rgb: RGB, cap = 0.99): RGB {
  const inv = inverseAcesFilmic(rgb);
  return [Math.min(inv[0], cap), Math.min(inv[1], cap), Math.min(inv[2], cap)];
}
