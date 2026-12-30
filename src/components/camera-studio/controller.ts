import { gsap } from "gsap";
import * as THREE from "three";
import type { StudioAudio } from "./audio";
import type { LcdSystem } from "./lcd";
import type { CameraView, Rig, StudioState } from "./types";

export type Vec3 = [number, number, number];

export interface ViewPreset {
  theta: number;
  phi: number;
  radius: number;
  look: Vec3;
}

/** Orbit presets ported from 3DmodelDSLRcamera.html. `rear` is per-rig. */
export const ORBIT_PRESETS: Record<Exclude<CameraView, "rear">, ViewPreset> = {
  hero: { theta: 0.62, phi: 1.24, radius: 7.1, look: [0.05, 0.12, 0.52] },
  lens: { theta: 0.06, phi: 1.44, radius: 4.35, look: [0.08, -0.02, 1.15] },
  top: { theta: 0.32, phi: 0.34, radius: 5.8, look: [0.02, 0.72, 0.1] },
  side: { theta: 1.56, phi: 1.38, radius: 5.2, look: [0.15, 0.05, 0.3] },
};

export const ORBIT_LIMITS = {
  phiMin: 0.22,
  phiMax: Math.PI * 0.56,
  radiusMin: 3.2,
  radiusMax: 13,
} as const;

export interface OrbitState {
  theta: number;
  phi: number;
  radius: number;
  targetTheta: number;
  targetPhi: number;
  targetRadius: number;
  lookAt: THREE.Vector3;
  targetLookAt: THREE.Vector3;
  velTheta: number;
  velPhi: number;
  isDragging: boolean;
}

function createOrbit(): OrbitState {
  const hero = ORBIT_PRESETS.hero;
  return {
    theta: hero.theta,
    phi: hero.phi,
    radius: hero.radius,
    targetTheta: hero.theta,
    targetPhi: hero.phi,
    targetRadius: hero.radius,
    lookAt: new THREE.Vector3(...hero.look),
    targetLookAt: new THREE.Vector3(...hero.look),
    velTheta: 0,
    velPhi: 0,
    isDragging: false,
  };
}

export function initialState(): StudioState {
  return {
    aperture: 2.8,
    focus: 0.35,
    shutterCount: 142,
    capturedFlash: 0,
    afLocked: false,
    flashOpen: false,
    exploded: false,
    lensDetached: false,
    lcdOpen: false,
    hoodOn: true,
    shutterBusy: false,
    switching: false,
  };
}

export interface StudioControllerOptions {
  rig: Rig;
  lcd: LcdSystem;
  audio: StudioAudio;
  /** Fires after discrete UI state changes (toggles, shots, aperture, focus). */
  onStateChange?: (state: StudioState) => void;
  onViewChange?: (view: CameraView) => void;
  onToast?: (message: string) => void;
  /** 0..1 white flash overlay value driven during the shutter sequence. */
  onFlashOverlay?: (opacity: number) => void;
  initial?: Partial<StudioState>;
  /** Skip ambient bob and snap view transitions for reduced-motion visitors. */
  reducedMotion?: boolean;
}

export interface StudioController {
  rig: Rig;
  state: StudioState;
  orbit: OrbitState;
  view: CameraView;
  applyOrbit: (camera: THREE.PerspectiveCamera | THREE.Camera, dt: number) => void;
  applyIdle: (elapsed: number) => void;
  setAperture: (fStop: number) => void;
  setFocus: (focus: number) => void;
  triggerShutter: () => void;
  toggleFlash: () => void;
  toggleExplode: () => void;
  toggleLensDetach: () => void;
  toggleLcd: () => void;
  toggleHood: () => void;
  setView: (view: CameraView) => void;
  swingStrapRings: (power?: number) => void;
  resetToggles: () => void;
  updateLcd: () => void;
  dispose: () => void;
}

/**
 * GSAP choreography + orbit controller for one active rig. Ported from the
 * interaction layer of 3DmodelDSLRcamera.html, minus the model cloning and
 * A/B FX toggles; every tween is killed on `dispose()`.
 */
export function createStudioController({
  rig,
  lcd,
  audio,
  onStateChange,
  onViewChange,
  onToast,
  onFlashOverlay,
  initial,
  reducedMotion = false,
}: StudioControllerOptions): StudioController {
  const state: StudioState = { ...initialState(), ...initial };
  const orbit = createOrbit();
  /** Ambient view tweens snap for reduced-motion visitors. */
  const viewDuration = (seconds: number) => (reducedMotion ? 0.01 : seconds);
  let view: CameraView = "hero";
  let disposed = false;
  const flashProxy = { value: 0 };

  const emit = () => {
    if (!disposed) onStateChange?.({ ...state });
  };

  const lcdSnapshot = () => ({
    aperture: state.aperture,
    focus: state.focus,
    shutterCount: state.shutterCount,
    capturedFlash: state.capturedFlash,
    afLocked: state.afLocked,
  });

  const updateLcd = () => {
    const snapshot = lcdSnapshot();
    lcd.drawRear(rig.key, snapshot);
    if (rig.topLcdMaterial) lcd.drawTop(snapshot);
  };

  const updateApertureBlades = (fStop: number, immediate = false) => {
    const t = Math.max(0, Math.min(1, (fStop - 1.4) / (16 - 1.4)));
    const swing = 0.08 + t * 0.72;
    rig.apertureBlades.forEach((blade) => {
      const target = blade.baseAng - swing;
      if (immediate) {
        blade.pivot.rotation.z = target;
      } else {
        gsap.to(blade.pivot.rotation, {
          z: target,
          duration: 0.25,
          ease: "power2.out",
        });
      }
    });
  };

  const swingStrapRings = (power = 0.55) => {
    rig.strapRings.forEach((ring, index) => {
      gsap.killTweensOf(ring.rotation);
      gsap.fromTo(
        ring.rotation,
        { z: (index === 0 ? -1 : 1) * power },
        { z: 0, duration: 1.5, ease: "elastic.out(1, 0.32)" },
      );
      gsap.fromTo(
        ring.rotation,
        { x: power * 0.6 },
        { x: 0, duration: 1.3, delay: 0.05, ease: "elastic.out(1, 0.35)" },
      );
    });
  };

  const resetToggles = () => {
    state.flashOpen = false;
    state.exploded = false;
    state.lensDetached = false;
    state.lcdOpen = false;
    state.hoodOn = true;
    rig.prismGroup.position.set(0, 0, 0);
    rig.topDeckGroup.position.set(0, 0, 0);
    rig.rearGroup.position.set(0, 0, 0);
    rig.flashPivot.rotation.x = 0;
    rig.lcdPivot.rotation.set(0, 0, 0);
    rig.lcdTilt.rotation.set(0, 0, 0);
    rig.lensGroup.position.z = rig.lensBaseZ;
    rig.lensGroup.rotation.z = 0;
    rig.lensMountPart.position.z = 0;
    rig.lensBarrelPart.position.z = 0;
    rig.lensFocusPart.position.z = 0;
    rig.lensAperturePart.position.z = 0;
    rig.lensOpticsPart.position.z = 0;
    rig.hoodGroup.position.z = 0;
    rig.hoodGroup.visible = true;
    rig.hoodGroup.scale.set(1, 1, 1);
    rig.chassisPivot.scale.set(1, 1, 1);
    rig.shutterButton.position.y = rig.shutterRestY;
    rig.matAfLamp.emissiveIntensity = 0.16;
    rig.matStatusLed.emissiveIntensity = 0.25;
    rig.matFlashBulb.emissiveIntensity = 0;
    rig.afBloom.material.opacity = 0.2;
    rig.ledBloom.material.opacity = 0.25;
    rig.flashBloom.material.opacity = 0;
    flashProxy.value = 0;
    onFlashOverlay?.(0);
  };

  const setView = (next: CameraView) => {
    view = next;
    const preset: ViewPreset =
      next === "rear"
        ? {
            theta: rig.rearLook.theta,
            phi: rig.rearLook.phi,
            radius: rig.rearLook.radius,
            look: rig.rearLook.look,
          }
        : ORBIT_PRESETS[next];
    orbit.velTheta = 0;
    orbit.velPhi = 0;
    gsap.to(orbit, {
      targetTheta: preset.theta,
      targetPhi: preset.phi,
      targetRadius: preset.radius,
      duration: viewDuration(0.95),
      ease: "power3.inOut",
      overwrite: "auto",
    });
    gsap.to(orbit.targetLookAt, {
      x: preset.look[0],
      y: preset.look[1],
      z: preset.look[2],
      duration: viewDuration(0.95),
      ease: "power3.inOut",
      overwrite: "auto",
    });
    if (!disposed) onViewChange?.(view);
  };

  const triggerShutter = () => {
    if (state.shutterBusy || state.switching) return;
    state.shutterBusy = true;
    emit();
    onToast?.(`${rig.title} • Shutter sequence`);

    const flashLevel = state.flashOpen ? 0.95 : 0.35;
    const tl = gsap.timeline({
      onComplete: () => {
        state.shutterBusy = false;
        emit();
      },
    });

    tl.add(() => {
      audio.playAfBeep(rig.key);
      state.afLocked = true;
      updateLcd();
    })
      .to(rig.shutterButton.position, {
        y: rig.shutterRestY - 0.03,
        duration: 0.12,
        ease: "power2.out",
      })
      .to(rig.matAfLamp, { emissiveIntensity: 3.8, duration: 0.12 }, "<")
      .to(rig.afBloom.material, { opacity: 0.92, duration: 0.12 }, "<")
      .to(
        rig.root.position,
        { z: -0.12, y: 0.05, duration: 0.18, ease: "power2.out" },
        "<",
      )
      .to(
        rig.focusRing.rotation,
        {
          z: rig.focusRing.rotation.z + 0.18,
          duration: 0.22,
          ease: "power2.inOut",
        },
        "<",
      )
      .to(rig.shutterButton.position, {
        y: rig.shutterRestY - 0.055,
        duration: 0.05,
        ease: "power4.in",
      })
      .add(() => {
        audio.playShutterClick(rig.key);
        updateApertureBlades(16, true);
        state.shutterCount += 1;
        state.capturedFlash = 0.92;
        updateLcd();
        swingStrapRings(0.62);
        emit();
      })
      .to(rig.chassisPivot.scale, {
        x: 1.032,
        y: 0.968,
        z: 0.965,
        duration: 0.055,
        ease: "power4.out",
      })
      .to(
        rig.root.position,
        { z: 0.16, duration: 0.055, ease: "power4.out" },
        "<",
      )
      .to(
        flashProxy,
        {
          value: flashLevel,
          duration: 0.04,
          ease: "power2.out",
          onUpdate: () => onFlashOverlay?.(flashProxy.value),
        },
        "<",
      )
      .to(
        rig.matFlashBulb,
        { emissiveIntensity: state.flashOpen ? 8 : 0, duration: 0.04 },
        "<",
      )
      .to(
        rig.flashBloom.material,
        { opacity: state.flashOpen ? 0.95 : 0, duration: 0.04 },
        "<",
      )
      .to(rig.ledBloom.material, { opacity: 0.92, duration: 0.06 }, "<")
      .to(rig.matStatusLed, { emissiveIntensity: 4.5, duration: 0.06 }, "<")
      .to(flashProxy, {
        value: 0,
        duration: 0.32,
        ease: "power2.out",
        onUpdate: () => onFlashOverlay?.(flashProxy.value),
      })
      .to(rig.matFlashBulb, { emissiveIntensity: 0, duration: 0.25 }, "<")
      .to(rig.flashBloom.material, { opacity: 0, duration: 0.28 }, "<")
      .to(
        rig.chassisPivot.scale,
        { x: 1, y: 1, z: 1, duration: 0.65, ease: "elastic.out(1.1, 0.38)" },
        "<",
      )
      .to(
        rig.root.position,
        { z: 0, y: 0, duration: 0.55, ease: "elastic.out(1, 0.45)" },
        "<",
      )
      .add(
        () => {
          updateApertureBlades(state.aperture, false);
          gsap.to(state, {
            capturedFlash: 0,
            duration: 0.45,
            onUpdate: updateLcd,
          });
        },
        "<0.06",
      )
      .to(
        rig.shutterButton.position,
        { y: rig.shutterRestY, duration: 0.18, ease: "power2.out" },
        "<0.12",
      )
      .to(rig.matAfLamp, { emissiveIntensity: 0.16, duration: 0.25 }, "<")
      .to(rig.afBloom.material, { opacity: 0.2, duration: 0.25 }, "<")
      .to(
        rig.matStatusLed,
        { emissiveIntensity: 0.25, duration: 0.45 },
        "<0.1",
      )
      .to(rig.ledBloom.material, { opacity: 0.25, duration: 0.45 }, "<")
      .add(() => {
        state.afLocked = false;
        updateLcd();
      });
  };

  const toggleFlash = () => {
    state.flashOpen = !state.flashOpen;
    gsap.to(rig.flashPivot.rotation, {
      x: state.flashOpen ? rig.flashOpenAngle : 0,
      duration: state.flashOpen ? 0.55 : 0.38,
      ease: state.flashOpen ? "back.out(1.8)" : "power3.in",
    });
    swingStrapRings(0.28);
    onToast?.(
      state.flashOpen ? "Scissor-arm flash sprung open" : "Flash closed",
    );
    emit();
  };

  const toggleExplode = () => {
    const o = rig.explodeOffsets;
    state.exploded = !state.exploded;
    const e = state.exploded ? 1 : 0;
    const ease = state.exploded ? "expo.out" : "power3.inOut";
    const dur = 0.85;
    gsap.to(rig.prismGroup.position, {
      y: e * o.prismY,
      duration: dur,
      ease,
      delay: e ? 0.02 : 0.08,
    });
    gsap.to(rig.topDeckGroup.position, {
      y: e * o.topY,
      duration: dur,
      ease,
      delay: e ? 0.06 : 0.04,
    });
    gsap.to(rig.rearGroup.position, { z: e * o.rearZ, duration: dur, ease });
    gsap.to(rig.lensMountPart.position, {
      z: e * o.mZ,
      duration: dur,
      ease,
      delay: e ? 0.04 : 0,
    });
    gsap.to(rig.lensBarrelPart.position, {
      z: e * o.bZ,
      duration: dur,
      ease,
      delay: e ? 0.08 : 0.02,
    });
    gsap.to(rig.lensAperturePart.position, {
      z: e * o.aZ,
      duration: dur,
      ease,
      delay: e ? 0.12 : 0.04,
    });
    gsap.to(rig.lensFocusPart.position, {
      z: e * o.fZ,
      duration: dur,
      ease,
      delay: e ? 0.16 : 0.06,
    });
    gsap.to(rig.lensOpticsPart.position, {
      z: e * o.oZ,
      duration: dur,
      ease,
      delay: e ? 0.2 : 0.08,
    });
    gsap.to(rig.hoodGroup.position, {
      z: e * o.hZ,
      duration: dur,
      ease,
      delay: e ? 0.24 : 0.1,
    });
    gsap.to(orbit, {
      targetRadius: state.exploded
        ? 10.2
        : ORBIT_PRESETS.hero.radius,
      ...(state.exploded ? { targetTheta: 1.05 } : {}),
      duration: viewDuration(0.95),
      ease: "power3.inOut",
      overwrite: "auto",
    });
    onToast?.(
      state.exploded ? "Exploded engineering view" : "Reassembled camera body",
    );
    emit();
  };

  const toggleLensDetach = () => {
    state.lensDetached = !state.lensDetached;
    const tl = gsap.timeline();
    if (state.lensDetached) {
      tl.to(rig.lensGroup.rotation, {
        z: -0.58,
        duration: 0.28,
        ease: "power2.inOut",
      }).to(rig.lensGroup.position, {
        z: rig.lensBaseZ + 1.65,
        duration: 0.65,
        ease: "back.out(1.2)",
      });
      onToast?.("Bayonet lens detached — sensor & gold contacts exposed");
    } else {
      tl.to(rig.lensGroup.position, {
        z: rig.lensBaseZ,
        duration: 0.52,
        ease: "power3.inOut",
      }).to(rig.lensGroup.rotation, {
        z: 0,
        duration: 0.26,
        ease: "back.out(1.7)",
      });
      onToast?.("Lens locked onto bayonet mount");
    }
    swingStrapRings(0.24);
    emit();
  };

  const toggleLcd = () => {
    state.lcdOpen = !state.lcdOpen;
    if (rig.lcdMode === "tilt") {
      gsap.to(rig.lcdPivot.rotation, {
        x: state.lcdOpen ? -0.92 : 0,
        duration: 0.65,
        ease: "back.out(1.35)",
      });
      onToast?.(
        state.lcdOpen ? 'Tilting 3" LCD angled upward' : "LCD folded flush",
      );
    } else {
      gsap.to(rig.lcdPivot.rotation, {
        y: state.lcdOpen ? 2.55 : 0,
        duration: 0.72,
        ease: "power3.inOut",
      });
      gsap.to(rig.lcdTilt.rotation, {
        x: state.lcdOpen ? -0.35 : 0,
        duration: 0.55,
        delay: state.lcdOpen ? 0.18 : 0,
        ease: "back.out(1.4)",
      });
      onToast?.(state.lcdOpen ? "Vari-angle LCD swung open" : "LCD folded flush");
    }
    if (state.lcdOpen) setView("rear");
    emit();
  };

  const toggleHood = () => {
    state.hoodOn = !state.hoodOn;
    if (state.hoodOn) {
      rig.hoodGroup.visible = true;
      gsap.fromTo(
        rig.hoodGroup.scale,
        { x: 0.88, y: 0.88, z: 0.88 },
        { x: 1, y: 1, z: 1, duration: 0.35, ease: "back.out(1.7)" },
      );
      gsap.to(rig.hoodGroup.position, {
        z: state.exploded ? rig.explodeOffsets.hZ : 0,
        duration: 0.4,
        ease: "power3.out",
      });
    } else {
      gsap.to(rig.hoodGroup.position, {
        z: rig.hoodGroup.position.z + 1.2,
        duration: 0.35,
        ease: "power2.in",
        onComplete: () => {
          rig.hoodGroup.visible = false;
        },
      });
    }
    emit();
  };

  const setAperture = (fStop: number) => {
    state.aperture = Math.max(1.4, Math.min(16, fStop));
    updateApertureBlades(state.aperture, false);
    updateLcd();
    emit();
  };

  const setFocus = (focus: number) => {
    state.focus = Math.max(0, Math.min(1, focus));
    gsap.to(rig.focusRing.rotation, {
      z: state.focus * 2.4,
      duration: 0.25,
      ease: "power2.out",
    });
    gsap.to(rig.midLensGlass.position, {
      z: rig.midLensBaseZ + state.focus * 0.24,
      duration: 0.25,
      ease: "power2.out",
    });
    updateLcd();
    emit();
  };

  const applyOrbit = (
    camera: THREE.PerspectiveCamera | THREE.Camera,
    dt: number,
  ) => {
    const step = Math.min(dt, 0.1);
    const frame = step * 60;
    if (!orbit.isDragging) {
      orbit.targetTheta += orbit.velTheta * frame;
      orbit.targetPhi = Math.max(
        ORBIT_LIMITS.phiMin,
        Math.min(ORBIT_LIMITS.phiMax, orbit.targetPhi + orbit.velPhi * frame),
      );
      const decay = Math.pow(0.92, frame);
      orbit.velTheta *= decay;
      orbit.velPhi *= decay;
    }
    const alpha = 1 - Math.exp(-6.8 * step);
    orbit.theta += (orbit.targetTheta - orbit.theta) * alpha;
    orbit.phi += (orbit.targetPhi - orbit.phi) * alpha;
    orbit.radius += (orbit.targetRadius - orbit.radius) * alpha;
    orbit.lookAt.lerp(orbit.targetLookAt, alpha);

    camera.position.set(
      orbit.lookAt.x + orbit.radius * Math.sin(orbit.phi) * Math.sin(orbit.theta),
      orbit.lookAt.y + orbit.radius * Math.cos(orbit.phi),
      orbit.lookAt.z + orbit.radius * Math.sin(orbit.phi) * Math.cos(orbit.theta),
    );
    camera.lookAt(orbit.lookAt);
  };

  const applyIdle = (elapsed: number) => {
    if (reducedMotion) {
      rig.chassisPivot.position.y = 0;
      rig.chassisPivot.rotation.z = 0;
      rig.chassisPivot.rotation.x = 0;
      return;
    }
    if (state.shutterBusy || state.switching) return;
    rig.chassisPivot.position.y = Math.sin(elapsed * 1.45) * 0.04;
    rig.chassisPivot.rotation.z = Math.sin(elapsed * 0.92) * 0.008;
    rig.chassisPivot.rotation.x = Math.cos(elapsed * 0.72) * 0.006;
  };

  /* Initial pose + LCD. */
  updateApertureBlades(state.aperture, true);
  rig.focusRing.rotation.z = state.focus * 2.4;
  rig.midLensGlass.position.z = rig.midLensBaseZ + state.focus * 0.24;
  updateLcd();

  const dispose = () => {
    disposed = true;
    const targets: object[] = [
      orbit,
      orbit.targetLookAt,
      state,
      flashProxy,
      rig.root.position,
      rig.root.rotation,
      rig.root.scale,
      rig.chassisPivot.position,
      rig.chassisPivot.rotation,
      rig.chassisPivot.scale,
      rig.shutterButton.position,
      rig.focusRing.rotation,
      rig.midLensGlass.position,
      rig.matAfLamp,
      rig.matStatusLed,
      rig.matFlashBulb,
      rig.afBloom.material,
      rig.ledBloom.material,
      rig.flashBloom.material,
      rig.flashPivot.rotation,
      rig.prismGroup.position,
      rig.topDeckGroup.position,
      rig.rearGroup.position,
      rig.lensMountPart.position,
      rig.lensBarrelPart.position,
      rig.lensAperturePart.position,
      rig.lensFocusPart.position,
      rig.lensOpticsPart.position,
      rig.hoodGroup.position,
      rig.hoodGroup.scale,
      rig.lensGroup.position,
      rig.lensGroup.rotation,
      rig.lcdPivot.rotation,
      rig.lcdTilt.rotation,
      ...rig.apertureBlades.map((blade) => blade.pivot.rotation),
      ...rig.strapRings.map((ring) => ring.rotation),
    ];
    targets.forEach((target) => gsap.killTweensOf(target));
    rig.root.traverse((obj) => {
      gsap.killTweensOf(obj);
    });
  };

  return {
    rig,
    state,
    orbit,
    get view() {
      return view;
    },
    applyOrbit,
    applyIdle,
    setAperture,
    setFocus,
    triggerShutter,
    toggleFlash,
    toggleExplode,
    toggleLensDetach,
    toggleLcd,
    toggleHood,
    setView,
    swingStrapRings,
    resetToggles,
    updateLcd,
    dispose,
  };
}
