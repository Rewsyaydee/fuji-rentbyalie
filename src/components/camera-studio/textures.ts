import * as THREE from "three";

/* ==========================================================================
 * Procedural canvas textures ported from 3DmodelDSLRcamera.html.
 * All colour maps are tagged sRGB for Three r187 colour management; data maps
 * (bump / roughness) stay linear.
 * ======================================================================== */

const SANS = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, monospace";

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");
  return { canvas, ctx };
}

function finish(
  canvas: HTMLCanvasElement,
  options: { color?: boolean; wrap?: boolean } = {},
) {
  const tex = new THREE.CanvasTexture(canvas);
  if (options.color !== false) tex.colorSpace = THREE.SRGBColorSpace;
  if (options.wrap !== false) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.anisotropy = 4;
  return tex;
}

export function createStudioEnvTexture(): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(1024, 512);
  const bg = ctx.createLinearGradient(0, 0, 0, c.height);
  bg.addColorStop(0, "#2c3549");
  bg.addColorStop(0.38, "#10141d");
  bg.addColorStop(0.75, "#07090d");
  bg.addColorStop(1, "#040507");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  const addBox = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    blur: number,
  ) => {
    ctx.save();
    ctx.filter = `blur(${blur}px)`;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  };
  // Beauty dish overhead
  addBox(360, 14, 300, 44, "rgba(255,252,244,0.95)", 12);
  // Warm key strip softbox
  addBox(95, 58, 145, 220, "rgba(255,244,225,0.98)", 14);
  // Narrow bright specular kicker
  addBox(275, 80, 28, 190, "rgba(255,255,255,0.95)", 6);
  // Cool blue rim strip
  addBox(690, 68, 120, 220, "rgba(155,212,255,0.92)", 16);
  addBox(865, 95, 34, 175, "rgba(220,242,255,0.88)", 8);
  // Subtle floor bounce card
  addBox(120, 385, 780, 48, "rgba(115,135,175,0.28)", 22);

  const tex = finish(c, { wrap: false });
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

/** A cream, warm-editorial equirect for the hero studio. */
export function createCreamEnvTexture(): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(512, 256);
  const bg = ctx.createLinearGradient(0, 0, 0, c.height);
  bg.addColorStop(0, "#fff9ec");
  bg.addColorStop(0.42, "#efe4cf");
  bg.addColorStop(0.78, "#c8b69a");
  bg.addColorStop(1, "#8a765d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  const addBox = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    blur: number,
  ) => {
    ctx.save();
    ctx.filter = `blur(${blur}px)`;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  };
  addBox(150, 8, 200, 28, "rgba(255,255,255,1)", 10);
  addBox(40, 36, 90, 120, "rgba(255,247,228,0.98)", 12);
  addBox(150, 50, 16, 100, "rgba(255,255,255,0.95)", 5);
  addBox(330, 46, 84, 116, "rgba(255,232,170,0.85)", 14);
  addBox(440, 60, 20, 90, "rgba(255,250,236,0.9)", 7);
  addBox(80, 200, 360, 30, "rgba(255,241,214,0.6)", 18);

  const tex = finish(c, { wrap: false });
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

export interface LeatherPBR {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export function createLeatherPBR(
  repeatX = 3,
  repeatY = 2,
  grainCount = 5800,
): LeatherPBR {
  const size = 512;
  const bump = makeCanvas(size, size);
  bump.ctx.fillStyle = "#242424";
  bump.ctx.fillRect(0, 0, size, size);

  const col = makeCanvas(size, size);
  col.ctx.fillStyle = "#121418";
  col.ctx.fillRect(0, 0, size, size);

  const rough = makeCanvas(size, size);
  rough.ctx.fillStyle = "#f2f2f2";
  rough.ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < grainCount; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1.6 + Math.random() * 2.5;
    const v = 130 + Math.floor(Math.random() * 125);
    bump.ctx.fillStyle = `rgb(${v},${v},${v})`;
    bump.ctx.beginPath();
    bump.ctx.arc(x, y, r, 0, Math.PI * 2);
    bump.ctx.fill();

    const cv = 18 + Math.floor(Math.random() * 16);
    col.ctx.fillStyle = `rgb(${cv},${cv + 2},${cv + 4})`;
    col.ctx.beginPath();
    col.ctx.arc(x, y, r * 0.88, 0, Math.PI * 2);
    col.ctx.fill();

    // Peaks of pebbles are slightly glossier than crevices
    const rv = 175 + Math.floor(Math.random() * 45);
    rough.ctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rough.ctx.beginPath();
    rough.ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
    rough.ctx.fill();
  }
  const map = finish(col.canvas, { color: true });
  const bumpMap = finish(bump.canvas, { color: false });
  const roughnessMap = finish(rough.canvas, { color: false });
  for (const t of [map, bumpMap, roughnessMap]) t.repeat.set(repeatX, repeatY);
  return { map, bumpMap, roughnessMap };
}

export function createKnurlTexture(cols = 72): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(512, 128);
  ctx.fillStyle = "#141414";
  ctx.fillRect(0, 0, c.width, c.height);
  const step = c.width / cols;
  for (let i = 0; i < cols; i++) {
    const g = ctx.createLinearGradient(i * step, 0, (i + 1) * step, 0);
    g.addColorStop(0, "#0a0a0a");
    g.addColorStop(0.5, "#f5f5f5");
    g.addColorStop(1, "#0a0a0a");
    ctx.fillStyle = g;
    ctx.fillRect(i * step, 0, step, c.height);
  }
  return finish(c, { color: false });
}

export function createBrushedMetalTexture(base = 120, amp = 55): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = `rgb(${base},${base},${base})`;
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const v = Math.max(
      0,
      Math.min(255, base - amp / 2 + Math.floor(Math.random() * amp)),
    );
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 512, 1);
  }
  return finish(c, { color: false });
}

export function createTurntableTexture(): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(1024, 1024);
  const cx = 512;
  const cy = 512;
  const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 512);
  bg.addColorStop(0, "#181c26");
  bg.addColorStop(0.55, "#0f1219");
  bg.addColorStop(1, "#080a0e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);
  // Concentric machined lathe rings
  for (let r = 80; r < 508; r += 8) {
    ctx.strokeStyle = r % 40 === 0 ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.02)";
    ctx.lineWidth = r % 80 === 0 ? 1.5 : 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Subtle degree ticks around outer bezel
  for (let d = 0; d < 72; d++) {
    const a = (d / 72) * Math.PI * 2;
    const r1 = d % 6 === 0 ? 452 : 464;
    ctx.strokeStyle = d % 6 === 0 ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.06)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a) * 476, cy + Math.sin(a) * 476);
    ctx.stroke();
  }
  return finish(c, { wrap: false });
}

export function createFresnelFlashTexture(): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(256, 128);
  ctx.fillStyle = "#dde4ec";
  ctx.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillRect(x, 0, 2, 128);
    ctx.fillStyle = "rgba(130,150,175,0.45)";
    ctx.fillRect(x + 2, 0, 2, 128);
  }
  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = "rgba(100,120,145,0.22)";
    ctx.fillRect(0, y, 256, 2);
  }
  return finish(c, { wrap: false });
}

export function createDialTopTexture(
  labels: string[],
  bgColor = "#1b1d22",
  textColor = "#f3f4f6",
  highlightMap: Record<string, string> = {},
): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(512, 512);
  const cx = 256;
  const cy = 256;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 512);
  for (let r = 18; r < 252; r += 3) {
    ctx.strokeStyle = `rgba(255,255,255,${0.018 + (r % 6 === 0 ? 0.03 : 0)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Subtle tick notches
  for (let i = 0; i < labels.length * 2; i++) {
    const ang = (i / (labels.length * 2)) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * 234, cy + Math.sin(ang) * 234);
    ctx.lineTo(cx + Math.cos(ang) * 250, cy + Math.sin(ang) * 250);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  labels.forEach((lbl, i) => {
    const ang = (i / labels.length) * Math.PI * 2 - Math.PI / 2;
    const rx = cx + Math.cos(ang) * 180;
    const ry = cy + Math.sin(ang) * 180;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(ang + Math.PI / 2);
    ctx.font =
      lbl.length >= 4
        ? `bold 28px ${SANS}`
        : lbl.length === 3
          ? `bold 34px ${SANS}`
          : `bold 42px ${SANS}`;
    ctx.fillStyle = highlightMap[lbl] || textColor;
    ctx.fillText(lbl, 0, 0);
    ctx.restore();
  });
  ctx.strokeStyle = "#6b7280";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.stroke();
  return finish(c, { wrap: false });
}

export function createFrontBezelTexture(
  topText: string,
  botText: string,
): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(512, 512);
  const cx = 256;
  const cy = 256;
  ctx.clearRect(0, 0, 512, 512);
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 194, 0, Math.PI * 2);
  ctx.stroke();

  const drawArcText = (str: string, radius: number, startAng: number, dir = 1) => {
    ctx.font = `600 18px ${SANS}`;
    ctx.fillStyle = "rgba(235,238,244,0.88)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const step = dir * 0.088;
    const offset = startAng - (str.length * step) / 2;
    for (let i = 0; i < str.length; i++) {
      const a = offset + i * step;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      ctx.rotate(a + (dir > 0 ? Math.PI / 2 : -Math.PI / 2));
      ctx.fillText(str[i], 0, 0);
      ctx.restore();
    }
  };
  drawArcText(topText, 210, -Math.PI / 2, 1);
  drawArcText(botText, 210, Math.PI / 2, -1);
  return finish(c, { wrap: false });
}

export function createDistanceScaleTexture(): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(512, 128);
  ctx.fillStyle = "#0c0e12";
  ctx.fillRect(0, 0, 512, 128);
  ctx.font = `bold 24px ${MONO}`;
  ctx.textAlign = "center";
  const ft = ["1.5", "2.5", "4", "7", "15", "30", "∞"];
  const m = ["0.45", "0.7", "1.2", "2", "5", "10", "∞"];
  ft.forEach((v, i) => {
    const x = 48 + i * 68;
    ctx.fillStyle = "#60a5fa";
    ctx.fillText(v, x, 42);
    ctx.fillStyle = "#f3f4f6";
    ctx.fillText(m[i], x, 88);
    ctx.fillStyle = "#9ca3af";
    ctx.fillRect(x - 1, 52, 2, 14);
  });
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(254, 0, 4, 128);
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = "18px sans-serif";
  ctx.fillText("ft", 18, 42);
  ctx.fillText("m", 18, 88);
  return finish(c, { wrap: false });
}

export function createApertureBandTexture(): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(1024, 128);
  ctx.fillStyle = "#181a1f";
  ctx.fillRect(0, 0, 1024, 128);
  const stops = ["A", "16", "11", "8", "5.6", "4", "2.8", "2", "1.4"];
  ctx.font = `bold 34px ${SANS}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  stops.forEach((s, i) => {
    const x = 90 + i * 98;
    ctx.fillStyle = s === "A" ? "#f87171" : "#f3f4f6";
    ctx.fillText(s, x, 64);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(x - 1, 16, 2, 18);
  });
  return finish(c, { wrap: true });
}

export function createTextBadgeTexture(
  text: string,
  color = "#f1f5f9",
  font = `700 78px ${SANS}`,
  w = 512,
  h = 140,
): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2 + 2);
  return finish(c, { wrap: false });
}

export function createLensBandTexture(
  text: string,
  accent = "#f59e0b",
  accentLabel = "PRO",
): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(1024, 128);
  ctx.fillStyle = "#16181d";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#e5e7eb";
  ctx.font = `600 32px ${SANS}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 38, 66);
  if (accentLabel) {
    ctx.fillStyle = accent;
    ctx.font = `bold 34px ${SANS}`;
    ctx.fillText(accentLabel, 910, 66);
  }
  return finish(c, { wrap: true });
}

export function createShadowDiscTexture(): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(512, 512);
  const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 245);
  g.addColorStop(0, "rgba(0,0,0,0.82)");
  g.addColorStop(0.55, "rgba(0,0,0,0.3)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  return finish(c, { wrap: false });
}

export function createButtonLabelTexture(
  txt: string,
  color = "#d1d5db",
): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(160, 48);
  ctx.clearRect(0, 0, 160, 48);
  ctx.fillStyle = color;
  ctx.font = `bold 26px ${SANS}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(txt, 80, 24);
  return finish(c, { wrap: false });
}

export function createBloomSpriteTexture(
  innerColor: string,
  midColor: string,
): THREE.CanvasTexture {
  const { canvas: c, ctx } = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.28, midColor);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return finish(c, { wrap: false });
}
