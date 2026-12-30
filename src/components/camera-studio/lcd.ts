import * as THREE from "three";
import type { LcdState, RigKey } from "./types";

const MONO = "'JetBrains Mono', ui-monospace, monospace";

interface LcdCanvas {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
}

function createLcdCanvas(width: number, height: number): LcdCanvas {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { canvas, ctx, tex };
}

export interface LcdSystem {
  topLcdTex: THREE.CanvasTexture;
  rearTex: Record<RigKey, THREE.CanvasTexture>;
  drawTop: (state: LcdState) => void;
  drawRear: (key: RigKey, state: LcdState) => void;
  dispose: () => void;
}

/**
 * Live viewfinder + top-plate LCD canvases. Mirrors `updateTopLcd` and
 * `drawLiveView` from the HTML, with each rig owning its own rear canvas so a
 * model switch never shows the previous camera's UI.
 */
export function createLcdSystem(): LcdSystem {
  const top = createLcdCanvas(512, 256);
  const rear: Record<RigKey, LcdCanvas> = {
    dslr: createLcdCanvas(640, 420),
    xt30: createLcdCanvas(640, 420),
    xm5: createLcdCanvas(640, 420),
  };

  const drawTop = (state: LcdState) => {
    const ctx = top.ctx;
    ctx.fillStyle = "#97a68d";
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 246);
    ctx.fillStyle = "#182114";
    ctx.font = `bold 74px ${MONO}`;
    ctx.textAlign = "left";
    ctx.fillText("1/250", 28, 96);
    ctx.font = `bold 68px ${MONO}`;
    ctx.fillText(`f/${state.aperture.toFixed(1)}`, 280, 96);
    ctx.font = `bold 34px ${MONO}`;
    ctx.fillText("ISO 400", 30, 166);
    ctx.fillText("AF-S  RAW+J", 30, 218);
    ctx.textAlign = "right";
    ctx.font = `bold 46px ${MONO}`;
    ctx.fillText(`[${String(state.shutterCount).padStart(4, "0")}]`, 484, 218);
    ctx.strokeStyle = "#182114";
    ctx.lineWidth = 5;
    ctx.strokeRect(410, 134, 68, 32);
    ctx.fillRect(478, 142, 8, 16);
    ctx.fillRect(418, 141, 14, 18);
    ctx.fillRect(436, 141, 14, 18);
    ctx.fillRect(454, 141, 14, 18);
    top.tex.needsUpdate = true;
  };

  const drawRear = (key: RigKey, state: LcdState) => {
    const target = rear[key];
    const { ctx, tex } = target;
    const w = 640;
    const h = 420;
    const isFuji = key === "xt30" || key === "xm5";
    const isXm5 = key === "xm5";

    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.74);
    if (isFuji) {
      sky.addColorStop(0, "#1e3a4c");
      sky.addColorStop(0.5, "#5a6e73");
      sky.addColorStop(1, "#d8b48a");
    } else {
      sky.addColorStop(0, "#0f172a");
      sky.addColorStop(0.55, "#3b2e5a");
      sky.addColorStop(1, "#f97316");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const sunX = (isFuji ? 250 : 320) + (state.focus - 0.5) * 44;
    const sunY = isFuji ? 215 : 232;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 115);
    sunGrad.addColorStop(0, "#fff7ed");
    sunGrad.addColorStop(
      0.35,
      isFuji ? "rgba(253,224,171,0.58)" : "rgba(251,191,36,0.65)",
    );
    sunGrad.addColorStop(1, "rgba(251,146,60,0)");
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = isFuji ? "#2c3539" : "#1e1b2e";
    ctx.beginPath();
    ctx.moveTo(0, 320);
    ctx.lineTo(120, 215);
    ctx.lineTo(240, 275);
    ctx.lineTo(385, 195);
    ctx.lineTo(520, 268);
    ctx.lineTo(640, 210);
    ctx.lineTo(640, 420);
    ctx.lineTo(0, 420);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = isFuji ? "#14191c" : "#09090d";
    ctx.beginPath();
    ctx.moveTo(0, 345);
    ctx.lineTo(185, 270);
    ctx.lineTo(340, 330);
    ctx.lineTo(510, 260);
    ctx.lineTo(640, 315);
    ctx.lineTo(640, 420);
    ctx.lineTo(0, 420);
    ctx.closePath();
    ctx.fill();

    // Rule of thirds
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 1;
    [w / 3, (w * 2) / 3].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x, 42);
      ctx.lineTo(x, h - 54);
      ctx.stroke();
    });
    [42 + (h - 96) / 3, 42 + ((h - 96) * 2) / 3].forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    });

    // Live micro-histogram in bottom-right above OSD
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(508, 294, 114, 58);
    ctx.fillStyle = isFuji ? "rgba(251,191,36,0.72)" : "rgba(255,255,255,0.72)";
    for (let i = 0; i < 24; i++) {
      const shift = (state.aperture - 2.8) * 0.4;
      const barH = Math.max(
        4,
        Math.min(
          48,
          Math.exp(-Math.pow((i - 10 + shift) / 6.5, 2)) * 44 + (i % 3) * 3,
        ),
      );
      ctx.fillRect(514 + i * 4.4, 348 - barH, 3.2, barH);
    }

    // AF Box
    ctx.strokeStyle = state.afLocked ? "#4ade80" : "#f8fafc";
    ctx.lineWidth = 3;
    const fx = 278;
    const fy = 170;
    const fw = 84;
    const fh = 64;
    const leg = 16;
    ctx.beginPath();
    ctx.moveTo(fx, fy + leg);
    ctx.lineTo(fx, fy);
    ctx.lineTo(fx + leg, fy);
    ctx.moveTo(fx + fw - leg, fy);
    ctx.lineTo(fx + fw, fy);
    ctx.lineTo(fx + fw, fy + leg);
    ctx.moveTo(fx, fy + fh - leg);
    ctx.lineTo(fx, fy + fh);
    ctx.lineTo(fx + leg, fy + fh);
    ctx.moveTo(fx + fw - leg, fy + fh);
    ctx.lineTo(fx + fw, fy + fh);
    ctx.lineTo(fx + fw, fy + fh - leg);
    ctx.stroke();

    // OSD Bars
    ctx.fillStyle = "rgba(0,0,0,0.72)";
    ctx.fillRect(0, 0, w, 40);
    ctx.fillRect(0, h - 54, w, 54);
    ctx.font = `bold 20px ${MONO}`;
    ctx.textAlign = "left";
    if (isXm5) {
      ctx.fillStyle = "#38bdf8";
      ctx.fillText("RA", 18, 27);
      ctx.fillStyle = "#e5e7eb";
      ctx.fillText("REALA ACE  •  6.2K VLOG", 56, 27);
    } else if (isFuji) {
      ctx.fillStyle = "#fbbf24";
      ctx.fillText("CC", 18, 27);
      ctx.fillStyle = "#e5e7eb";
      ctx.fillText("CLASSIC CHROME  •  AF-S", 56, 27);
    } else {
      ctx.fillStyle = "#f3f4f6";
      ctx.fillText("M   RAW   AF-S   AWB", 18, 27);
    }
    ctx.textAlign = "right";
    ctx.fillStyle = "#4ade80";
    ctx.fillText("BAT 94%", w - 18, 27);
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff";
    ctx.font = `bold 24px ${MONO}`;
    ctx.fillText(
      `1/250   F${state.aperture.toFixed(1)}   ISO${isFuji ? "320" : "400"}`,
      20,
      h - 18,
    );
    ctx.textAlign = "right";
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(`[${state.shutterCount}]`, w - 20, h - 18);

    if (state.capturedFlash > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${state.capturedFlash})`;
      ctx.fillRect(0, 0, w, h);
    }
    tex.needsUpdate = true;
  };

  return {
    topLcdTex: top.tex,
    rearTex: {
      dslr: rear.dslr.tex,
      xt30: rear.xt30.tex,
      xm5: rear.xm5.tex,
    },
    drawTop,
    drawRear,
    dispose: () => {
      top.tex.dispose();
      rear.dslr.tex.dispose();
      rear.xt30.tex.dispose();
      rear.xm5.tex.dispose();
    },
  };
}
