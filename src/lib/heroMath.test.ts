import { describe, expect, it } from "vitest";
import { cameraFit, HERO_CAMERA, HERO_LCD, lcdScreenRect } from "./heroMath";

const visibleHeight = (z: number) =>
  2 * (HERO_CAMERA.z - z) * Math.tan((HERO_CAMERA.fov * Math.PI) / 360);

describe("heroMath", () => {
  it("scales the camera down on narrow viewports and leaves it at 1 on desktop", () => {
    expect(cameraFit(16 / 9)).toBe(1);
    expect(cameraFit(1.6)).toBe(1);
    expect(cameraFit(0.5)).toBeLessThan(0.5);
    expect(cameraFit(390 / 844)).toBeCloseTo(0.402, 3);
  });

  it("keeps the LCD rectangle inside the viewport for phone and desktop aspects", () => {
    for (const aspect of [390 / 844, 16 / 9, 1440 / 900]) {
      const rect = lcdScreenRect(aspect);
      expect(rect.w).toBeGreaterThan(0.2);
      expect(rect.h).toBeGreaterThan(0.1);
      expect(rect.cx - rect.w / 2).toBeGreaterThanOrEqual(0);
      expect(rect.cx + rect.w / 2).toBeLessThanOrEqual(1);
      expect(rect.cy - rect.h / 2).toBeGreaterThanOrEqual(0);
      expect(rect.cy + rect.h / 2).toBeLessThanOrEqual(1);
    }
  });

  it("matches the on-screen LCD fractions to the 3D plane dimensions", () => {
    const aspect = 1.6;
    const rect = lcdScreenRect(aspect);
    const fit = cameraFit(aspect);
    expect(rect.w).toBeCloseTo(
      (HERO_LCD.width * fit) / (visibleHeight(HERO_LCD.z) * aspect),
      6,
    );
    expect(rect.h).toBeCloseTo(
      (HERO_LCD.height * fit) / visibleHeight(HERO_LCD.z),
      6,
    );
  });
});
