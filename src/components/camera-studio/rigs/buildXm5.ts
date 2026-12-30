import * as THREE from "three";
import type { StudioResources } from "../resources";
import {
  createApertureBandTexture,
  createDialTopTexture,
  createFrontBezelTexture,
  createTextBadgeTexture,
} from "../textures";
import type { Rig } from "../types";
import {
  addLabel,
  addScrew,
  createIrisBlades,
  createRoundedRectShape,
} from "./shared";

/**
 * MODEL C — Fujifilm X-M5 (flat-top vlog body + XF 27mm f/2.8 R WR pancake).
 * Ported 1:1 from `buildFujifilmXM5()` in 3DmodelDSLRcamera.html with an
 * r187-safe material setup and per-instance resource tracking.
 */
export function buildXm5Body(res: StudioResources): Rig {
  const {
    matSilver,
    matLeatherFine,
    matRubberSmooth,
    matChrome,
    matDarkMetal,
    matKnurlMetal,
    matKnurlSilver,
    matRedRing,
    matGold,
    matSensor,
    matGlassMagenta,
    matFujiGlass,
    fresnelTex,
  } = res;

  const matAfLamp = res.mat(
    new THREE.MeshStandardMaterial({
      color: "#6b7280",
      emissive: "#38bdf8",
      emissiveIntensity: 0.14,
      roughness: 0.25,
    }),
  );
  const matStatusLed = res.mat(
    new THREE.MeshStandardMaterial({
      color: "#14532d",
      emissive: "#22c55e",
      emissiveIntensity: 0.28,
    }),
  );
  const matFlashBulb = res.mat(
    new THREE.MeshStandardMaterial({
      map: fresnelTex,
      color: "#f3f4f6",
      emissive: "#fffbeb",
      emissiveIntensity: 0.0,
      roughness: 0.18,
    }),
  );

  const root = new THREE.Group();
  const chassisPivot = new THREE.Group();
  root.add(chassisPivot);
  const bodyGroup = new THREE.Group();
  chassisPivot.add(bodyGroup);

  /* Compact flat-top rangefinder body wrapped in pebbled black leatherette */
  const midGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(2.74, 1.18, 0.15), {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.045,
    bevelSegments: 5,
  });
  midGeo.center();
  const midBody = new THREE.Mesh(midGeo, matLeatherFine);
  midBody.position.set(0, -0.04, 0.0);
  midBody.castShadow = true;
  midBody.receiveShadow = true;
  bodyGroup.add(midBody);

  /* Brushed silver flat top deck plate (signature X-M5 — no EVF hump) */
  const topPlateGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(2.78, 0.82, 0.15), {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.038,
    bevelSize: 0.038,
    bevelSegments: 5,
  });
  topPlateGeo.center();
  const topPlate = new THREE.Mesh(topPlateGeo, matSilver);
  topPlate.rotation.x = Math.PI / 2;
  topPlate.position.set(0, 0.72, 0.0);
  topPlate.castShadow = true;
  topPlate.receiveShadow = true;
  bodyGroup.add(topPlate);

  /* Brushed silver bottom plate + battery hatch & tripod socket */
  const botPlateGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(2.78, 0.82, 0.15), {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.032,
    bevelSegments: 5,
  });
  botPlateGeo.center();
  const botPlate = new THREE.Mesh(botPlateGeo, matSilver);
  botPlate.rotation.x = Math.PI / 2;
  botPlate.position.set(0, -0.74, 0.0);
  botPlate.castShadow = true;
  bodyGroup.add(botPlate);

  const batDoor = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.02, 0.58), matDarkMetal);
  batDoor.position.set(-0.84, -0.848, 0.02);
  bodyGroup.add(batDoor);
  const tripodMount = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 24), matChrome);
  tripodMount.position.set(0.08, -0.845, 0.02);
  bodyGroup.add(tripodMount);
  const tripodThread = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.045, 16),
    res.mat(new THREE.MeshBasicMaterial({ color: "#050608" })),
  );
  tripodThread.position.set(0.08, -0.85, 0.02);
  bodyGroup.add(tripodThread);

  /* Minimal sculpted front grip ridge */
  const gripGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.46, 0.24, 0.11), {
    depth: 1.18,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 4,
  });
  gripGeo.center();
  const gripMesh = new THREE.Mesh(gripGeo, matLeatherFine);
  gripMesh.rotation.x = Math.PI / 2;
  gripMesh.position.set(-1.04, -0.04, 0.42);
  gripMesh.castShadow = true;
  bodyGroup.add(gripMesh);

  /* Front command dial */
  const frontDial = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.09, 32), matKnurlMetal);
  frontDial.rotation.x = Math.PI / 2;
  frontDial.position.set(-1.02, 0.48, 0.44);
  bodyGroup.add(frontDial);

  /* Front FUJIFILM & X-M5 badges */
  const fujiLogoTex = res.tex(
    createTextBadgeTexture("FUJIFILM", "#18181b", "700 62px Inter, sans-serif", 520, 100),
  );
  const fujiLogo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.14),
    res.mat(new THREE.MeshBasicMaterial({ map: fujiLogoTex, transparent: true })),
  );
  fujiLogo.position.set(0.02, 0.72, 0.452);
  bodyGroup.add(fujiLogo);

  const modelBadgeTex = res.tex(
    createTextBadgeTexture("X-M5", "#18181b", "700 58px Inter, sans-serif", 340, 100),
  );
  const modelBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.44, 0.12),
    res.mat(new THREE.MeshBasicMaterial({ map: modelBadgeTex, transparent: true })),
  );
  modelBadge.position.set(0.98, 0.72, 0.452);
  bodyGroup.add(modelBadge);

  /* AF lamp & lens release */
  const afLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.05, 18), matAfLamp);
  afLamp.rotation.x = Math.PI / 2;
  afLamp.position.set(-0.74, 0.42, 0.42);
  bodyGroup.add(afLamp);
  const releaseBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.082, 0.08, 22), matSilver);
  releaseBtn.rotation.x = Math.PI / 2;
  releaseBtn.position.set(-0.82, -0.4, 0.42);
  bodyGroup.add(releaseBtn);

  /* Side I/O flap & iconic front-edge 3.5mm mic jack ring */
  const ioDoor = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.86, 0.44), matRubberSmooth);
  ioDoor.position.set(1.42, -0.06, 0.02);
  bodyGroup.add(ioDoor);
  const micRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 10, 24), matChrome);
  micRing.rotation.y = Math.PI / 2;
  micRing.position.set(-1.425, 0.36, 0.04);
  bodyGroup.add(micRing);

  /* Chassis micro-screws */
  (
    [
      [-1.22, 0.72, 0.43],
      [1.22, 0.72, 0.43],
      [-1.22, -0.74, 0.43],
      [1.22, -0.74, 0.43],
    ] as const
  ).forEach(([x, y, z]) => addScrew(res, bodyGroup, x, y, z, Math.PI / 2, 0, 0, matChrome));

  /* Strap lugs & swinging D-rings */
  const strapRings: THREE.Group[] = [];
  [-1.45, 1.45].forEach((xPos) => {
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.11, 16), matChrome);
    lug.rotation.z = Math.PI / 2;
    lug.position.set(xPos, 0.48, 0.02);
    bodyGroup.add(lug);
    const ringPivot = new THREE.Group();
    ringPivot.position.set(xPos > 0 ? xPos + 0.055 : xPos - 0.055, 0.48, 0.02);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 10, 24), matChrome);
    ring.position.y = -0.095;
    ring.rotation.y = Math.PI / 2;
    ringPivot.add(ring);
    bodyGroup.add(ringPivot);
    strapRings.push(ringPivot);
  });

  /* X-mount flange & X-Trans 4 APS-C sensor */
  const mirrorBox = new THREE.Group();
  mirrorBox.position.set(0.02, -0.04, 0.38);
  bodyGroup.add(mirrorBox);
  const mountFlange = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.078, 16, 64), matChrome);
  mountFlange.position.z = 0.06;
  mirrorBox.add(mountFlange);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    addScrew(
      res,
      mirrorBox,
      Math.cos(a) * 0.72,
      Math.sin(a) * 0.72,
      0.14,
      Math.PI / 2,
      0,
      0,
      matDarkMetal,
    );
  }
  const chamberBg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 0.2, 32),
    res.mat(new THREE.MeshStandardMaterial({ color: "#050608", roughness: 0.92 })),
  );
  chamberBg.rotation.x = Math.PI / 2;
  chamberBg.position.z = -0.04;
  mirrorBox.add(chamberBg);
  const sensorMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.5), matSensor);
  sensorMesh.position.z = 0.075;
  mirrorBox.add(sensorMesh);
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI * 0.78 + (i / 9) * Math.PI * 0.56;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.038, 10), matGold);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(Math.cos(ang) * 0.64, Math.sin(ang) * 0.64, 0.105);
    mirrorBox.add(pin);
  }

  /* Hot-shoe + clip-on retro silver mini flash that flips open */
  const prismGroup = new THREE.Group();
  chassisPivot.add(prismGroup);
  const hotShoe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.46), matChrome);
  hotShoe.position.set(0.02, 0.92, -0.04);
  prismGroup.add(hotShoe);
  [-0.2, 0.2].forEach((dx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.065, 0.44), matChrome);
    rail.position.set(0.02 + dx, 0.95, -0.04);
    prismGroup.add(rail);
  });
  (
    [
      [0, -0.04, 0.034],
      [-0.075, 0.04, 0.016],
      [0.075, 0.04, 0.016],
    ] as const
  ).forEach(([px, pz, r]) => {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.03, 12), matGold);
    pin.position.set(0.02 + px, 0.95, pz);
    prismGroup.add(pin);
  });

  const flashPivot = new THREE.Group();
  flashPivot.position.set(0.02, 0.96, 0.08);
  prismGroup.add(flashPivot);
  const flashCap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.34), matSilver);
  flashCap.position.set(0, 0.04, 0.04);
  flashPivot.add(flashCap);
  const flashBulb = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.045), matFlashBulb);
  flashBulb.position.set(0, -0.01, 0.19);
  flashPivot.add(flashBulb);

  /* Symmetrical top deck: film simulation dial + 3-mic array + mode dial */
  const topDeckGroup = new THREE.Group();
  chassisPivot.add(topDeckGroup);

  // Signature film simulation dial
  const filmDialGroup = new THREE.Group();
  filmDialGroup.position.set(0.94, 0.98, -0.02);
  topDeckGroup.add(filmDialGroup);
  filmDialGroup.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.2, 56), matKnurlMetal),
  );
  const filmTopTex = res.tex(
    createDialTopTexture(
      ["PROV", "VELV", "AST", "CC", "RA", "CN", "NN", "ACRO", "FS1", "FS2", "C"],
      "#181a1f",
      "#f3f4f6",
      { C: "#f87171", RA: "#38bdf8", CC: "#fbbf24" },
    ),
  );
  const filmTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.27, 0.02, 56),
    res.mat(
      new THREE.MeshStandardMaterial({
        map: filmTopTex,
        roughness: 0.34,
        metalness: 0.55,
      }),
    ),
  );
  filmTop.position.y = 0.105;
  filmDialGroup.add(filmTop);

  // Iconic 3-capsule built-in directional microphone array
  const micPlate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.02, 0.14), matDarkMetal);
  micPlate.position.set(0.02, 0.915, 0.26);
  topDeckGroup.add(micPlate);
  const micHoleMat = res.mat(new THREE.MeshBasicMaterial({ color: "#050608" }));
  const micHoleGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.025, 8);
  for (let m = 0; m < 3; m++) {
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const hole = new THREE.Mesh(micHoleGeo, micHoleMat);
        hole.position.set(-0.14 + m * 0.15 + c * 0.028, 0.92, 0.24 + r * 0.036);
        topDeckGroup.add(hole);
      }
    }
  }

  // PASM + VLOG + MOV mode dial
  const modeDialGroup = new THREE.Group();
  modeDialGroup.position.set(-0.78, 0.98, -0.02);
  topDeckGroup.add(modeDialGroup);
  modeDialGroup.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.2, 56), matKnurlMetal),
  );
  const modeTopTex = res.tex(
    createDialTopTexture(
      ["P", "S", "A", "M", "AUTO", "VLOG", "MOV", "C1", "C2"],
      "#181a1f",
      "#f3f4f6",
      { VLOG: "#38bdf8", MOV: "#f87171", AUTO: "#4ade80" },
    ),
  );
  const modeTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.02, 56),
    res.mat(
      new THREE.MeshStandardMaterial({
        map: modeTopTex,
        roughness: 0.34,
        metalness: 0.55,
      }),
    ),
  );
  modeTop.position.y = 0.105;
  modeDialGroup.add(modeTop);

  // Shutter button + red video REC button
  const shutterBase = new THREE.Group();
  shutterBase.position.set(-1.12, 0.92, 0.22);
  topDeckGroup.add(shutterBase);
  shutterBase.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.07, 32), matKnurlSilver),
  );
  const shutterButton = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.095, 0.09, 32),
    matChrome,
  );
  shutterButton.position.y = 0.06;
  shutterBase.add(shutterButton);

  const recBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.06, 20), matRedRing);
  recBtn.position.set(-0.92, 0.94, 0.26);
  topDeckGroup.add(recBtn);

  /* Rear panel: side-flip vari-angle 3" LCD + focus joystick + labeled buttons */
  const rearGroup = new THREE.Group();
  chassisPivot.add(rearGroup);
  const lcdPivot = new THREE.Group();
  lcdPivot.position.set(1.22, -0.06, -0.43);
  rearGroup.add(lcdPivot);
  const lcdTilt = new THREE.Group();
  lcdPivot.add(lcdTilt);
  const lcdHousing = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.18, 0.07), matDarkMetal);
  lcdHousing.position.set(-0.94, 0, -0.03);
  lcdHousing.castShadow = true;
  lcdTilt.add(lcdHousing);
  const lcdMaterial = res.mat(
    new THREE.MeshBasicMaterial({
      map: res.lcd.rearTex.xm5,
      toneMapped: false,
      fog: false,
    }),
  );
  const rearLcdMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.04), lcdMaterial);
  rearLcdMesh.rotation.y = Math.PI;
  rearLcdMesh.position.set(-0.94, 0, -0.068);
  lcdTilt.add(rearLcdMesh);

  const joystickBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.11, 0.06, 24),
    matDarkMetal,
  );
  joystickBase.rotation.x = Math.PI / 2;
  joystickBase.position.set(-0.98, 0.22, -0.43);
  rearGroup.add(joystickBase);
  const joystickTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.044, 0.095, 20),
    matKnurlMetal,
  );
  joystickTip.rotation.x = Math.PI / 2;
  joystickTip.position.set(-0.98, 0.22, -0.47);
  rearGroup.add(joystickTip);

  (
    [
      [-0.96, 0.48, "Q"],
      [-0.96, -0.1, "MENU"],
      [-0.96, -0.38, "DISP"],
      [-1.24, 0.22, "PLAY"],
    ] as const
  ).forEach(([bx, by, lbl]) => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.06, 0.065, 18), matDarkMetal);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(bx, by, -0.43);
    rearGroup.add(btn);
    addLabel(res, rearGroup, lbl, bx, by + 0.088, -0.45, 0.18, 0.056);
  });
  const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 12), matStatusLed);
  statusLed.position.set(-0.78, 0.56, -0.43);
  rearGroup.add(statusLed);

  /* Compact Fujinon XF 27mm f/2.8 R WR pancake lens + mini metal hood */
  const lensGroup = new THREE.Group();
  lensGroup.position.set(0.02, -0.04, 0.44);
  chassisPivot.add(lensGroup);

  const lensMountPart = new THREE.Group();
  const lensBarrelPart = new THREE.Group();
  const lensFocusPart = new THREE.Group();
  const lensAperturePart = new THREE.Group();
  const lensOpticsPart = new THREE.Group();
  const hoodGroup = new THREE.Group();
  lensGroup.add(
    lensMountPart,
    lensBarrelPart,
    lensFocusPart,
    lensAperturePart,
    lensOpticsPart,
    hoodGroup,
  );

  const lensMount = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.74, 0.16, 64), matChrome);
  lensMount.rotation.x = Math.PI / 2;
  lensMount.position.z = 0.06;
  lensMountPart.add(lensMount);
  const alignDot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), matRedRing);
  alignDot.position.set(0, 0.75, 0.11);
  lensMountPart.add(alignDot);

  // Ultra-slim engraved aperture ring
  const apertureBandTex = res.tex(createApertureBandTexture());
  const apertureRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.75, 0.24, 64),
    res.mat(
      new THREE.MeshStandardMaterial({
        map: apertureBandTex,
        roughness: 0.3,
        metalness: 0.8,
        bumpMap: res.matKnurlMetal.bumpMap ?? undefined,
        bumpScale: 0.022,
      }),
    ),
  );
  apertureRing.rotation.x = Math.PI / 2;
  apertureRing.position.z = 0.26;
  apertureRing.castShadow = true;
  lensBarrelPart.add(apertureRing);

  // Slim fine-knurled focus ring
  const focusRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.77, 0.77, 0.26, 64),
    matKnurlMetal,
  );
  focusRing.rotation.x = Math.PI / 2;
  focusRing.position.z = 0.52;
  focusRing.castShadow = true;
  lensFocusPart.add(focusRing);

  const frontRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.068, 16, 64), matDarkMetal);
  frontRim.position.z = 0.68;
  lensFocusPart.add(frontRim);

  const frontBezelTex = res.tex(
    createFrontBezelTexture("FUJINON ASPHERICAL", "XF 27mm 1:2.8 R WR  Ø39"),
  );
  const frontBezel = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.66, 64),
    res.mat(new THREE.MeshBasicMaterial({ map: frontBezelTex, transparent: true })),
  );
  frontBezel.position.z = 0.685;
  lensFocusPart.add(frontBezel);

  const baffleMat = res.mat(new THREE.MeshStandardMaterial({ color: "#0b0c10", roughness: 0.92 }));
  for (let i = 0; i < 2; i++) {
    const b = new THREE.Mesh(new THREE.TorusGeometry(0.58 - i * 0.04, 0.01, 8, 56), baffleMat);
    b.position.z = 0.64 - i * 0.05;
    lensBarrelPart.add(b);
  }

  const innerTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.52, 0.64, 48, 1, true),
    res.mat(
      new THREE.MeshStandardMaterial({
        color: "#050608",
        side: THREE.BackSide,
        roughness: 0.94,
      }),
    ),
  );
  innerTube.rotation.x = Math.PI / 2;
  innerTube.position.z = 0.36;
  lensBarrelPart.add(innerTube);

  const apertureBlades = createIrisBlades(res, lensAperturePart, 7, 0.48, 0.38, 0.28, 0.48);

  const frontLensGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.76, 40, 28, 0, Math.PI * 2, 0, 0.65),
    matFujiGlass,
  );
  frontLensGlass.rotation.x = Math.PI / 2;
  frontLensGlass.position.z = 0.14;
  lensOpticsPart.add(frontLensGlass);
  const midLensGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.54, 32, 20, 0, Math.PI * 2, 0, 0.7),
    matGlassMagenta,
  );
  midLensGlass.rotation.x = -Math.PI / 2;
  midLensGlass.position.z = 0.94;
  lensOpticsPart.add(midLensGlass);
  const glint = new THREE.Mesh(
    new THREE.CircleGeometry(0.36, 28),
    res.mat(new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.14 })),
  );
  glint.position.z = 0.58;
  lensOpticsPart.add(glint);

  // Compact screw-in matte metal pancake hood
  const hoodRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.68, 0.26, 56, 1, true),
    res.mat(
      new THREE.MeshStandardMaterial({
        color: "#14161b",
        roughness: 0.42,
        metalness: 0.78,
        side: THREE.DoubleSide,
      }),
    ),
  );
  hoodRing.rotation.x = Math.PI / 2;
  hoodRing.position.z = 0.84;
  hoodGroup.add(hoodRing);
  const hoodLip = new THREE.Mesh(new THREE.TorusGeometry(0.71, 0.024, 10, 56), matDarkMetal);
  hoodLip.position.z = 0.97;
  hoodGroup.add(hoodLip);

  return {
    key: "xm5",
    title: "FUJIFILM X-M5",
    subtitle: "XF 27mm f/2.8 R WR • Vlog Silver",
    lcdLabel: "Flip LCD",
    apertureLabel: "Aperture Iris (7 Blades)",
    root,
    chassisPivot,
    prismGroup,
    topDeckGroup,
    rearGroup,
    flashPivot,
    lcdPivot,
    lcdTilt,
    shutterButton,
    shutterRestY: 0.06,
    lensGroup,
    lensBaseZ: 0.44,
    lensMountPart,
    lensBarrelPart,
    lensFocusPart,
    lensAperturePart,
    lensOpticsPart,
    hoodGroup,
    focusRing,
    midLensGlass,
    midLensBaseZ: 0.94,
    apertureBlades,
    strapRings,
    matAfLamp,
    matStatusLed,
    matFlashBulb,
    // Filled in by buildRig once bloom sprites exist.
    afBloom: null as unknown as THREE.Sprite,
    ledBloom: null as unknown as THREE.Sprite,
    flashBloom: null as unknown as THREE.Sprite,
    lcdMaterial,
    flashOpenAngle: -1.02,
    explodeOffsets: {
      prismY: 0.64,
      topY: 0.44,
      rearZ: -0.68,
      mZ: 0.44,
      bZ: 0.88,
      aZ: 1.32,
      fZ: 1.72,
      oZ: 2.1,
      hZ: 2.55,
    },
    lcdMode: "flip",
    rearLook: { theta: 2.95, phi: 1.32, radius: 5.5, look: [0.0, 0.04, -0.25] },
  };
}
