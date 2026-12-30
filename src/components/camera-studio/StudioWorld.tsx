"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Bloom,
  EffectComposer,
  ToneMapping,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { gsap } from "gsap";
import type * as THREE from "three";
import { createStudioResources } from "./resources";
import { buildRig } from "./rigs";
import {
  createStudioController,
  initialState,
  ORBIT_LIMITS,
  type StudioController,
} from "./controller";
import { createObsidianStage, type StudioStageHandle } from "./studioStage";
import type { StudioAudio } from "./audio";
import type {
  CameraView,
  Rig,
  RigKey,
  StudioQuality,
  StudioState,
} from "./types";

export interface StudioApi {
  setLightAngle: (deg: number) => void;
  setAperture: (fStop: number) => void;
  setFocus: (focus: number) => void;
  setView: (view: CameraView) => void;
  triggerShutter: () => void;
  toggleFlash: () => void;
  toggleExplode: () => void;
  toggleLensDetach: () => void;
  toggleLcd: () => void;
  toggleHood: () => void;
}

interface StudioWorldProps {
  rigKey: RigKey;
  quality: StudioQuality;
  audio: StudioAudio;
  apiRef: RefObject<StudioApi | null>;
  onState: (state: StudioState) => void;
  onView: (view: CameraView) => void;
  onToast: (message: string) => void;
  onFlash: (opacity: number) => void;
  onReady?: () => void;
  reducedMotion?: boolean;
}

interface OrbitSnapshot {
  theta: number;
  phi: number;
  radius: number;
  targetTheta: number;
  targetPhi: number;
  targetRadius: number;
  lookAt: THREE.Vector3;
  targetLookAt: THREE.Vector3;
}

interface ActiveRig {
  rig: Rig;
  controller: StudioController;
}

/**
 * R3F scene for the Rates 3D studio: obsidian turntable stage, one active
 * procedural rig (built on demand from the shared resource pool), GSAP
 * controller, orbit drag and post-processing on the high tier only.
 */
export default function StudioWorld({
  rigKey,
  quality,
  audio,
  apiRef,
  onState,
  onView,
  onToast,
  onFlash,
  onReady,
  reducedMotion = false,
}: StudioWorldProps) {
  const { gl, scene } = useThree();

  const callbacksRef = useRef({
    onState,
    onView,
    onToast,
    onFlash,
    onReady,
    reducedMotion,
  });
  const audioRef = useRef(audio);

  const resources = useMemo(() => createStudioResources(quality), [quality]);
  const activeRef = useRef<ActiveRig | null>(null);
  const stageRef = useRef<StudioStageHandle | null>(null);
  const latestKeyRef = useRef(rigKey);
  const latestStateRef = useRef<StudioState>(initialState());
  const switchRef = useRef<(key: RigKey) => void>(() => {});
  const introTlRef = useRef<gsap.core.Timeline | null>(null);

  /* Keep the imperative callbacks/latest props fresh without touching refs in render. */
  useEffect(() => {
    callbacksRef.current = {
      onState,
      onView,
      onToast,
      onFlash,
      onReady,
      reducedMotion,
    };
    audioRef.current = audio;
    latestKeyRef.current = rigKey;
  });

  useEffect(() => {
    let disposed = false;
    const exitTweens = new Set<gsap.core.Timeline>();

    const stage = createObsidianStage(resources, gl, scene, quality);
    stageRef.current = stage;
    stage.setLightAngle(42);
    const withController =
      (run: (controller: StudioController) => void) => () => {
        const active = activeRef.current;
        if (active) run(active.controller);
      };
    apiRef.current = {
      setLightAngle: stage.setLightAngle,
      setAperture: (fStop) => activeRef.current?.controller.setAperture(fStop),
      setFocus: (focus) => activeRef.current?.controller.setFocus(focus),
      setView: (view) => activeRef.current?.controller.setView(view),
      triggerShutter: withController((controller) => controller.triggerShutter()),
      toggleFlash: withController((controller) => controller.toggleFlash()),
      toggleExplode: withController((controller) => controller.toggleExplode()),
      toggleLensDetach: withController((controller) =>
        controller.toggleLensDetach(),
      ),
      toggleLcd: withController((controller) => controller.toggleLcd()),
      toggleHood: withController((controller) => controller.toggleHood()),
    };

    const mountRig = (
      key: RigKey,
      options: { initial?: Partial<StudioState>; delay?: number; fromOrbit?: OrbitSnapshot } = {},
    ) => {
      const rig = buildRig(key, resources);
      scene.add(rig.root);

      // Start the new camera above the plinth so the entrance can drop it in.
      // It stays visible from the first frame: if GSAP's ticker is throttled
      // (background tab, software GPU) the rig is still there instead of an
      // empty stage.
      rig.root.position.set(0, 1.3, 0);
      rig.root.rotation.set(-0.14, 0.8, 0);
      rig.root.scale.set(0.84, 0.84, 0.84);
      rig.root.visible = true;

      const calm = callbacksRef.current.reducedMotion;
      const controller = createStudioController({
        rig,
        lcd: resources.lcd,
        audio: audioRef.current,
        initial: options.initial,
        reducedMotion: calm,
        onStateChange: (snapshot) => {
          latestStateRef.current = snapshot;
          if (!disposed) callbacksRef.current.onState(snapshot);
        },
        onViewChange: (view) => {
          if (!disposed) callbacksRef.current.onView(view);
        },
        onToast: (message) => {
          if (!disposed) callbacksRef.current.onToast(message);
        },
        onFlashOverlay: (opacity) => {
          if (!disposed) callbacksRef.current.onFlash(opacity);
        },
      });

      if (options.fromOrbit) {
        const src = options.fromOrbit;
        const orbit = controller.orbit;
        orbit.theta = src.theta;
        orbit.phi = src.phi;
        orbit.radius = src.radius;
        orbit.targetTheta = src.targetTheta;
        orbit.targetPhi = src.targetPhi;
        orbit.targetRadius = src.targetRadius;
        orbit.lookAt.copy(src.lookAt);
        orbit.targetLookAt.copy(src.targetLookAt);
      }
      controller.setView("hero");
      latestStateRef.current = { ...controller.state };
      callbacksRef.current.onState({ ...controller.state });
      activeRef.current = { rig, controller };

      introTlRef.current?.kill();
      if (calm) {
        rig.root.visible = true;
        rig.root.position.set(0, 0, 0);
        rig.root.rotation.set(0, 0, 0);
        rig.root.scale.set(1, 1, 1);
        introTlRef.current = null;
        if (!disposed) callbacksRef.current.onReady?.();
        return;
      }
      const intro = gsap.timeline({
        delay: options.delay ?? 0.05,
        onStart: () => {
          controller.swingStrapRings(0.55);
        },
        onComplete: () => {
          if (introTlRef.current === intro) introTlRef.current = null;
          if (!disposed) callbacksRef.current.onReady?.();
        },
      });
      intro
        .to(rig.root.position, {
          y: 0,
          duration: 0.85,
          ease: "elastic.out(1, 0.52)",
        })
        .to(
          rig.root.rotation,
          { x: 0, y: 0, duration: 0.9, ease: "expo.out" },
          "<",
        )
        .to(
          rig.root.scale,
          { x: 1, y: 1, z: 1, duration: 0.7, ease: "back.out(1.5)" },
          "<",
        );
      introTlRef.current = intro;
    };

    const switchTo = (nextKey: RigKey) => {
      const previous = activeRef.current;
      if (!previous || previous.rig.key === nextKey) return;

      const previousState = { ...previous.controller.state };
      const orbit = previous.controller.orbit;
      const snapshot: OrbitSnapshot = {
        theta: orbit.theta,
        phi: orbit.phi,
        radius: orbit.radius,
        targetTheta: orbit.targetTheta,
        targetPhi: orbit.targetPhi,
        targetRadius: orbit.targetRadius,
        lookAt: orbit.lookAt.clone(),
        targetLookAt: orbit.targetLookAt.clone(),
      };

      previous.controller.dispose();
      activeRef.current = null;
      introTlRef.current?.kill();
      introTlRef.current = null;

      const oldRoot = previous.rig.root;
      gsap.killTweensOf(oldRoot.position);
      gsap.killTweensOf(oldRoot.rotation);
      gsap.killTweensOf(oldRoot.scale);
      oldRoot.visible = true;

      const calm = callbacksRef.current.reducedMotion;
      if (calm) {
        scene.remove(oldRoot);
      } else {
        const exit = gsap.timeline({
          onComplete: () => {
            scene.remove(oldRoot);
            exitTweens.delete(exit);
          },
        });
        exitTweens.add(exit);
        exit
          .to(oldRoot.rotation, { y: -0.95, duration: 0.36, ease: "power2.in" })
          .to(
            oldRoot.position,
            { y: -1.1, duration: 0.36, ease: "power2.in" },
            "<",
          )
          .to(
            oldRoot.scale,
            { x: 0.72, y: 0.72, z: 0.72, duration: 0.36, ease: "power2.in" },
            "<",
          );
      }

      mountRig(nextKey, {
        initial: {
          aperture: previousState.aperture,
          focus: previousState.focus,
          shutterCount: previousState.shutterCount,
        },
        delay: calm ? 0 : 0.3,
        fromOrbit: snapshot,
      });
    };

    switchRef.current = switchTo;
    mountRig(latestKeyRef.current, { delay: 0.05, initial: latestStateRef.current });

    /* ---- Orbit pointer controls (no wheel hijack; page scroll stays natural) ---- */
    const el = gl.domElement;
    let pointerId: number | null = null;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (event: PointerEvent) => {
      const active = activeRef.current;
      if (!active) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      pointerId = event.pointerId;
      lastX = event.clientX;
      lastY = event.clientY;
      active.controller.orbit.isDragging = true;
      active.controller.orbit.velTheta = 0;
      active.controller.orbit.velPhi = 0;
      try {
        el.setPointerCapture(event.pointerId);
      } catch {
        /* pointer capture is best-effort */
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      const active = activeRef.current;
      if (!active || pointerId !== event.pointerId) return;
      const orbit = active.controller.orbit;
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      orbit.targetTheta -= dx * 0.0068;
      orbit.targetPhi = Math.max(
        ORBIT_LIMITS.phiMin,
        Math.min(ORBIT_LIMITS.phiMax, orbit.targetPhi - dy * 0.0062),
      );
      orbit.velTheta = -dx * 0.004;
      orbit.velPhi = dy * 0.003;
    };

    const endDrag = (event: PointerEvent) => {
      const active = activeRef.current;
      if (pointerId !== event.pointerId) return;
      pointerId = null;
      if (active) active.controller.orbit.isDragging = false;
      try {
        el.releasePointerCapture(event.pointerId);
      } catch {
        /* already released */
      }
    };

    const onDoubleClick = () => {
      activeRef.current?.controller.setView("hero");
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("dblclick", onDoubleClick);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);

    return () => {
      disposed = true;
      switchRef.current = () => {};
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("dblclick", onDoubleClick);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);

      introTlRef.current?.kill();
      introTlRef.current = null;
      exitTweens.forEach((tl) => tl.kill());
      exitTweens.clear();

      const current = activeRef.current;
      if (current) {
        current.controller.dispose();
        scene.remove(current.rig.root);
        activeRef.current = null;
      }
      apiRef.current = null;
      stageRef.current = null;
      stage.dispose();
      resources.dispose();
    };
    // apiRef is a stable ref object; scene/gl are stable R3F singletons.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resources]);

  useEffect(() => {
    switchRef.current(rigKey);
  }, [rigKey]);

  useFrame((frameState, delta) => {
    const active = activeRef.current;
    if (active) {
      active.controller.applyOrbit(frameState.camera, delta);
      active.controller.applyIdle(frameState.clock.elapsedTime);
    }
    stageRef.current?.update(frameState.clock.elapsedTime);
  });

  if (quality === "high") {
    return (
      <EffectComposer multisampling={4} enableNormalPass={false}>
        <Bloom
          intensity={0.62}
          luminanceThreshold={0.82}
          luminanceSmoothing={0.22}
          mipmapBlur
          radius={0.62}
        />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    );
  }
  return null;
}
