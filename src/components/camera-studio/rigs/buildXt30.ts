import * as THREE from "three";
import type { StudioResources } from "../resources";
import {
  createApertureBandTexture,
  createDialTopTexture,
  createFrontBezelTexture,
  createLensBandTexture,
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
 * MODEL B — Fujifilm X-T30 II (silver & black + XF 35mm f/1.4 R + vented hood).
 * Ported 1:1 from `buildFujifilmXT30II()` in 3DmodelDSLRcamera.html.
 */
export function buildXt30Body(res: StudioResources): Rig {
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
      emissive: "#f59e0b",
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

  /* Pebbled black leatherette mid-body */
  const midGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(2.96, 1.32, 0.16), {
    depth: 0.74,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 5,
  });
  midGeo.center();
  const midBody = new THREE.Mesh(midGeo, matLeatherFine);
  midBody.position.set(0, -0.04, 0.0);
  midBody.castShadow = true;
  midBody.receiveShadow = true;
  bodyGroup.add(midBody);

  /* Brushed silver top deck plate */
  const topPlateGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(3.0, 0.86, 0.16), {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.04,
    bevelSegments: 5,
  });
  topPlateGeo.center();
  const topPlate = new THREE.Mesh(topPlateGeo, matSilver);
  topPlate.rotation.x = Math.PI / 2;
  topPlate.position.set(0, 0.8, 0.0);
  topPlate.castShadow = true;
  topPlate.receiveShadow = true;
  bodyGroup.add(topPlate);

  /* Brushed silver bottom plate + battery/SD door seam & lock latch */
  const botPlateGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(3.0, 0.86, 0.16), {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.035,
    bevelSegments: 5,
  });
  botPlateGeo.center();
  const botPlate = new THREE.Mesh(botPlateGeo, matSilver);
  botPlate.rotation.x = Math.PI / 2;
  botPlate.position.set(0, -0.82, 0.0);
  botPlate.castShadow = true;
  bodyGroup.add(botPlate);
  const batDoor = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.02, 0.62), matDarkMetal);
  batDoor.position.set(-0.92, -0.942, 0.02);
  bodyGroup.add(batDoor);
  const batLatch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.18), matChrome);
  batLatch.position.set(-0.56, -0.945, 0.02);
  bodyGroup.add(batLatch);

  const tripodMount = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 24), matChrome);
  tripodMount.position.set(0, -0.94, 0.02);
  bodyGroup.add(tripodMount);
  const tripodThread = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16),
    res.mat(new THREE.MeshBasicMaterial({ color: "#050608" })),
  );
  tripodThread.position.set(0, -0.945, 0.02);
  bodyGroup.add(tripodThread);

  /* Side rubber I/O port door seam (USB-C / Micro HDMI / 2.5mm mic) */
  const ioDoor = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.92, 0.48), matRubberSmooth);
  ioDoor.position.set(1.53, -0.08, 0.02);
  bodyGroup.add(ioDoor);
  const ioSeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.9, 0.015),
    res.mat(new THREE.MeshBasicMaterial({ color: "#050608" })),
  );
  ioSeam.position.set(1.53, -0.08, 0.24);
  bodyGroup.add(ioSeam);

  /* Tiny chassis micro-screws */
  (
    [
      [-1.34, 0.8, 0.46],
      [1.34, 0.8, 0.46],
      [-1.34, -0.82, 0.46],
      [1.34, -0.82, 0.46],
    ] as const
  ).forEach(([x, y, z]) => addScrew(res, bodyGroup, x, y, z, Math.PI / 2, 0, 0, matChrome));
  addScrew(res, bodyGroup, 1.54, 0.46, 0.26, 0, 0, Math.PI / 2, matChrome);
  addScrew(res, bodyGroup, -1.54, 0.46, 0.26, 0, 0, Math.PI / 2, matChrome);

  /* Minimal sculpted ergonomic front grip bump */
  const gripShape = new THREE.Shape();
  gripShape.moveTo(-0.28, -0.26);
  gripShape.quadraticCurveTo(-0.32, 0.18, -0.05, 0.28);
  gripShape.quadraticCurveTo(0.24, 0.3, 0.28, -0.02);
  gripShape.quadraticCurveTo(0.28, -0.28, -0.28, -0.26);
  const gripGeo = new THREE.ExtrudeGeometry(gripShape, {
    depth: 1.32,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 5,
  });
  gripGeo.center();
  const gripMesh = new THREE.Mesh(gripGeo, matLeatherFine);
  gripMesh.rotation.x = Math.PI / 2;
  gripMesh.position.set(-1.12, -0.04, 0.48);
  gripMesh.castShadow = true;
  bodyGroup.add(gripMesh);

  const frontDial = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 36), matKnurlMetal);
  frontDial.position.set(-1.1, 0.56, 0.48);
  frontDial.rotation.x = Math.PI / 2;
  bodyGroup.add(frontDial);

  /* S / C / M focus mode selector lever */
  const focusLeverBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.13, 0.07, 20),
    matSilver,
  );
  focusLeverBase.rotation.x = Math.PI / 2;
  focusLeverBase.position.set(1.06, -0.46, 0.44);
  bodyGroup.add(focusLeverBase);
  const focusLeverTab = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.06), matDarkMetal);
  focusLeverTab.position.set(1.06, -0.38, 0.48);
  focusLeverTab.rotation.z = -0.32;
  bodyGroup.add(focusLeverTab);

  const afLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.05, 18), matAfLamp);
  afLamp.rotation.x = Math.PI / 2;
  afLamp.position.set(-0.78, 0.48, 0.44);
  bodyGroup.add(afLamp);
  const releaseBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.09, 24), matSilver);
  releaseBtn.rotation.x = Math.PI / 2;
  releaseBtn.position.set(-0.88, -0.46, 0.44);
  bodyGroup.add(releaseBtn);

  const badgeTex = res.tex(
    createTextBadgeTexture("X-T30 II", "#1e293b", "700 58px Inter, sans-serif", 420, 100),
  );
  const modelBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.14),
    res.mat(new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true })),
  );
  modelBadge.position.set(1.02, 0.78, 0.475);
  bodyGroup.add(modelBadge);

  /* Strap lugs & rings */
  const strapRings: THREE.Group[] = [];
  [-1.56, 1.56].forEach((xPos) => {
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 16), matChrome);
    lug.rotation.z = Math.PI / 2;
    lug.position.set(xPos, 0.56, 0.02);
    bodyGroup.add(lug);
    const ringPivot = new THREE.Group();
    ringPivot.position.set(xPos > 0 ? xPos + 0.06 : xPos - 0.06, 0.56, 0.02);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.016, 10, 24), matChrome);
    ring.position.y = -0.1;
    ring.rotation.y = Math.PI / 2;
    ringPivot.add(ring);
    bodyGroup.add(ringPivot);
    strapRings.push(ringPivot);
  });

  /* X-mount flange, 4 screws & APS-C sensor */
  const mirrorBox = new THREE.Group();
  mirrorBox.position.set(0.06, -0.04, 0.4);
  bodyGroup.add(mirrorBox);
  const mountFlange = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.082, 16, 64), matChrome);
  mountFlange.position.z = 0.07;
  mirrorBox.add(mountFlange);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    addScrew(
      res,
      mirrorBox,
      Math.cos(a) * 0.76,
      Math.sin(a) * 0.76,
      0.155,
      Math.PI / 2,
      0,
      0,
      matDarkMetal,
    );
  }
  const chamberBg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.22, 32),
    res.mat(new THREE.MeshStandardMaterial({ color: "#050608", roughness: 0.92 })),
  );
  chamberBg.rotation.x = Math.PI / 2;
  chamberBg.position.z = -0.04;
  mirrorBox.add(chamberBg);
  const sensorMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.52), matSensor);
  sensorMesh.position.z = 0.08;
  mirrorBox.add(sensorMesh);
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI * 0.78 + (i / 9) * Math.PI * 0.56;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 10), matGold);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(Math.cos(ang) * 0.68, Math.sin(ang) * 0.68, 0.11);
    mirrorBox.add(pin);
  }

  /* Silver retro EVF hump + scissor-arm pop-up flash */
  const prismGroup = new THREE.Group();
  chassisPivot.add(prismGroup);
  const prismShape = new THREE.Shape();
  prismShape.moveTo(-0.72, 0);
  prismShape.lineTo(-0.56, 0.44);
  prismShape.lineTo(-0.36, 0.56);
  prismShape.lineTo(0.36, 0.56);
  prismShape.lineTo(0.56, 0.44);
  prismShape.lineTo(0.72, 0);
  prismShape.closePath();
  const prismGeo = new THREE.ExtrudeGeometry(prismShape, {
    depth: 0.8,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.045,
    bevelSegments: 5,
  });
  prismGeo.center();
  const prismMesh = new THREE.Mesh(prismGeo, matSilver);
  prismMesh.position.set(0.06, 1.24, -0.02);
  prismMesh.castShadow = true;
  prismGroup.add(prismMesh);

  const fujiLogoTex = res.tex(
    createTextBadgeTexture("FUJIFILM", "#18181b", "700 66px Inter, sans-serif", 540, 100),
  );
  const fujiLogo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.16),
    res.mat(new THREE.MeshBasicMaterial({ map: fujiLogoTex, transparent: true })),
  );
  fujiLogo.position.set(0.06, 1.24, 0.435);
  prismGroup.add(fujiLogo);

  const hotShoe = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.48), matChrome);
  hotShoe.position.set(0.06, 1.56, -0.06);
  prismGroup.add(hotShoe);
  [-0.21, 0.21].forEach((dx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.46), matChrome);
    rail.position.set(0.06 + dx, 1.59, -0.06);
    prismGroup.add(rail);
  });
  (
    [
      [0, -0.06, 0.036],
      [-0.08, 0.03, 0.018],
      [0.08, 0.03, 0.018],
    ] as const
  ).forEach(([px, pz, r]) => {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.03, 14), matGold);
    pin.position.set(0.06 + px, 1.59, pz);
    prismGroup.add(pin);
  });

  const flashPivot = new THREE.Group();
  flashPivot.position.set(0.06, 1.44, 0.22);
  prismGroup.add(flashPivot);
  const flashCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.11, 0.36), matSilver);
  flashCap.position.set(0, 0.07, 0.14);
  flashPivot.add(flashCap);
  const flashArmL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.28, 0.05), matChrome);
  flashArmL.position.set(-0.28, -0.03, 0.05);
  flashArmL.rotation.x = 0.25;
  flashPivot.add(flashArmL);
  const flashArmR = flashArmL.clone();
  flashArmR.position.x = 0.28;
  flashPivot.add(flashArmR);
  const flashCrossL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.25, 0.045), matDarkMetal);
  flashCrossL.position.set(-0.28, -0.03, 0.1);
  flashCrossL.rotation.x = -0.35;
  flashPivot.add(flashCrossL);
  const flashCrossR = flashCrossL.clone();
  flashCrossR.position.x = 0.28;
  flashPivot.add(flashCrossR);
  const flashBulb = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.05), matFlashBulb);
  flashBulb.position.set(0, -0.02, 0.28);
  flashPivot.add(flashBulb);

  /* Signature top plate dials */
  const topDeckGroup = new THREE.Group();
  chassisPivot.add(topDeckGroup);

  const driveDialGroup = new THREE.Group();
  driveDialGroup.position.set(1.06, 1.07, -0.02);
  topDeckGroup.add(driveDialGroup);
  driveDialGroup.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.19, 56), matKnurlMetal),
  );
  const driveTopTex = res.tex(
    createDialTopTexture(
      ["S", "CL", "CH", "BKT", "MOV", "ADV", "PAN"],
      "#181a1f",
      "#f3f4f6",
      { MOV: "#f87171" },
    ),
  );
  const driveTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.27, 0.02, 56),
    res.mat(
      new THREE.MeshStandardMaterial({ map: driveTopTex, roughness: 0.36, metalness: 0.55 }),
    ),
  );
  driveTop.position.y = 0.1;
  driveDialGroup.add(driveTop);

  const ssDialGroup = new THREE.Group();
  ssDialGroup.position.set(-0.78, 1.09, -0.04);
  topDeckGroup.add(ssDialGroup);
  ssDialGroup.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.22, 56), matKnurlMetal),
  );
  const ssTopTex = res.tex(
    createDialTopTexture(
      ["A", "4000", "2000", "1000", "500", "250", "125", "60", "T", "B"],
      "#181a1f",
      "#f3f4f6",
      { A: "#f87171", B: "#fbbf24" },
    ),
  );
  const ssTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.29, 0.02, 56),
    res.mat(new THREE.MeshStandardMaterial({ map: ssTopTex, roughness: 0.34, metalness: 0.55 })),
  );
  ssTop.position.y = 0.115;
  ssDialGroup.add(ssTop);

  const expDialGroup = new THREE.Group();
  expDialGroup.position.set(-1.32, 1.07, -0.08);
  topDeckGroup.add(expDialGroup);
  expDialGroup.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.19, 48), matKnurlMetal),
  );
  const expTopTex = res.tex(
    createDialTopTexture(
      ["0", "+1", "+2", "+3", "C", "-3", "-2", "-1"],
      "#181a1f",
      "#f3f4f6",
      { C: "#f87171" },
    ),
  );
  const expTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.02, 48),
    res.mat(new THREE.MeshStandardMaterial({ map: expTopTex, roughness: 0.36, metalness: 0.55 })),
  );
  expTop.position.y = 0.1;
  expDialGroup.add(expTop);

  /* Classic threaded shutter release + concave crimson soft-release button */
  const shutterBase = new THREE.Group();
  shutterBase.position.set(-1.02, 1.02, 0.26);
  topDeckGroup.add(shutterBase);
  shutterBase.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 36), matKnurlSilver),
  );
  const shutterButton = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.105, 0.1, 36),
    matRedRing,
  );
  shutterButton.position.y = 0.075;
  shutterBase.add(shutterButton);
  const softRing = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.008, 8, 32), matChrome);
  softRing.rotation.x = Math.PI / 2;
  softRing.position.y = 0.052;
  shutterButton.add(softRing);

  const autoLever = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.18), matChrome);
  autoLever.position.set(-0.56, 1.04, 0.16);
  topDeckGroup.add(autoLever);

  /* Rear panel: eyecup + diopter + rear command dial + tilting LCD + joystick */
  const rearGroup = new THREE.Group();
  chassisPivot.add(rearGroup);
  const eyecup = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.44, 0.18), matRubberSmooth);
  eyecup.position.set(0.06, 1.06, -0.48);
  rearGroup.add(eyecup);
  const evfGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.28),
    res.mat(
      new THREE.MeshPhysicalMaterial({
        color: "#0f172a",
        roughness: 0.06,
        metalness: 0.9,
        clearcoat: 1,
      }),
    ),
  );
  evfGlass.rotation.y = Math.PI;
  evfGlass.position.set(0.06, 1.06, -0.575);
  rearGroup.add(evfGlass);
  const rearCmdDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.08, 32),
    matKnurlMetal,
  );
  rearCmdDial.rotation.x = Math.PI / 2;
  rearCmdDial.position.set(-1.14, 0.68, -0.44);
  rearGroup.add(rearCmdDial);

  const lcdPivot = new THREE.Group();
  lcdPivot.position.set(0.28, -0.62, -0.44);
  rearGroup.add(lcdPivot);
  const lcdTilt = new THREE.Group();
  lcdPivot.add(lcdTilt);
  const lcdHousing = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.24, 0.07), matDarkMetal);
  lcdHousing.position.set(0, 0.62, -0.04);
  lcdHousing.castShadow = true;
  lcdTilt.add(lcdHousing);
  const lcdMaterial = res.mat(
    new THREE.MeshBasicMaterial({
      map: res.lcd.rearTex.xt30,
      toneMapped: false,
      fog: false,
    }),
  );
  const rearLcdMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), lcdMaterial);
  rearLcdMesh.rotation.y = Math.PI;
  rearLcdMesh.position.set(0, 0.62, -0.08);
  lcdTilt.add(rearLcdMesh);

  const joystickBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.12, 0.06, 24),
    matDarkMetal,
  );
  joystickBase.rotation.x = Math.PI / 2;
  joystickBase.position.set(-0.98, 0.18, -0.44);
  rearGroup.add(joystickBase);
  const joystickTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.045, 0.1, 20),
    matKnurlMetal,
  );
  joystickTip.rotation.x = Math.PI / 2;
  joystickTip.position.set(-0.98, 0.18, -0.48);
  rearGroup.add(joystickTip);

  (
    [
      [-0.96, 0.44, "Q"],
      [-0.96, -0.14, "MENU"],
      [-0.96, -0.44, "DISP"],
      [-1.26, 0.18, "AEL"],
    ] as const
  ).forEach(([bx, by, lbl]) => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.066, 0.07, 18), matDarkMetal);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(bx, by, -0.44);
    rearGroup.add(btn);
    addLabel(res, rearGroup, lbl, bx, by + 0.095, -0.46, 0.2, 0.06);
  });
  const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), matStatusLed);
  statusLed.position.set(-0.82, 0.64, -0.44);
  rearGroup.add(statusLed);

  /* Fujinon XF 35mm f/1.4 R lens + engraved aperture ring + vented hood */
  const lensGroup = new THREE.Group();
  lensGroup.position.set(0.06, -0.04, 0.48);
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

  const lensMount = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.2, 64), matChrome);
  lensMount.rotation.x = Math.PI / 2;
  lensMount.position.z = 0.08;
  lensMountPart.add(lensMount);
  const alignDot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), matRedRing);
  alignDot.position.set(0, 0.79, 0.13);
  lensMountPart.add(alignDot);

  // Engraved aperture ring
  const apertureBandTex = res.tex(createApertureBandTexture());
  const apertureRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.81, 0.8, 0.34, 64),
    res.mat(
      new THREE.MeshStandardMaterial({
        map: apertureBandTex,
        roughness: 0.32,
        metalness: 0.78,
        bumpMap: matKnurlMetal.bumpMap ?? undefined,
        bumpScale: 0.025,
      }),
    ),
  );
  apertureRing.rotation.x = Math.PI / 2;
  apertureRing.position.z = 0.34;
  apertureRing.castShadow = true;
  lensBarrelPart.add(apertureRing);

  const lensBandTex = res.tex(
    createLensBandTexture(
      "FUJINON  ASPHERICAL  SUPER EBC   XF 35mm 1:1.4 R   Ø52",
      "#38bdf8",
      "XF",
    ),
  );
  const lensTextBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.815, 0.815, 0.22, 64, 1, true),
    res.mat(
      new THREE.MeshStandardMaterial({
        map: lensBandTex,
        roughness: 0.38,
        metalness: 0.48,
      }),
    ),
  );
  lensTextBand.rotation.x = Math.PI / 2;
  lensTextBand.rotation.z = -Math.PI / 2;
  lensTextBand.position.z = 1.06;
  lensBarrelPart.add(lensTextBand);

  const focusRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.825, 0.825, 0.44, 64),
    matKnurlMetal,
  );
  focusRing.rotation.x = Math.PI / 2;
  focusRing.position.z = 0.74;
  focusRing.castShadow = true;
  lensFocusPart.add(focusRing);
  const frontRim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.072, 16, 64), matDarkMetal);
  frontRim.position.z = 1.22;
  lensFocusPart.add(frontRim);

  // Concentric baffle rings + front bezel text
  const baffleMat = res.mat(new THREE.MeshStandardMaterial({ color: "#0b0c10", roughness: 0.92 }));
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.TorusGeometry(0.7 - i * 0.036, 0.011, 8, 64), baffleMat);
    b.position.z = 1.18 - i * 0.055;
    lensBarrelPart.add(b);
  }
  const frontBezelTex = res.tex(
    createFrontBezelTexture(
      "FUJINON ASPHERICAL LENS",
      "SUPER EBC  f=35mm 1:1.4  Ø52",
    ),
  );
  const frontBezel = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.74, 64),
    res.mat(new THREE.MeshBasicMaterial({ map: frontBezelTex, transparent: true })),
  );
  frontBezel.position.z = 1.225;
  lensFocusPart.add(frontBezel);

  const innerTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.62, 1.12, 48, 1, true),
    res.mat(
      new THREE.MeshStandardMaterial({
        color: "#050608",
        side: THREE.BackSide,
        roughness: 0.94,
      }),
    ),
  );
  innerTube.rotation.x = Math.PI / 2;
  innerTube.position.z = 0.68;
  lensBarrelPart.add(innerTube);

  const apertureBlades = createIrisBlades(res, lensAperturePart, 7, 0.56, 0.44, 0.34, 0.76);

  const frontLensGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 40, 28, 0, Math.PI * 2, 0, 0.68),
    matFujiGlass,
  );
  frontLensGlass.rotation.x = Math.PI / 2;
  frontLensGlass.position.z = 0.36;
  lensOpticsPart.add(frontLensGlass);
  const midLensGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 36, 22, 0, Math.PI * 2, 0, 0.72),
    matGlassMagenta,
  );
  midLensGlass.rotation.x = -Math.PI / 2;
  midLensGlass.position.z = 1.48;
  lensOpticsPart.add(midLensGlass);
  const rearLensGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 28, 18, 0, Math.PI * 2, 0, 0.78),
    matGlassMagenta,
  );
  rearLensGlass.rotation.x = Math.PI / 2;
  rearLensGlass.position.z = 0.04;
  lensOpticsPart.add(rearLensGlass);
  const glint = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 32),
    res.mat(new THREE.MeshBasicMaterial({ color: "#10b981", transparent: true, opacity: 0.16 })),
  );
  glint.position.z = 1.0;
  lensOpticsPart.add(glint);

  /* Authentic vented rectangular metal hood (open side-rail cutouts) */
  const hoodMat = res.mat(
    new THREE.MeshStandardMaterial({ color: "#14161b", roughness: 0.42, metalness: 0.78 }),
  );
  const hoodRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.83, 0.81, 0.18, 56, 1, true),
    res.mat(
      new THREE.MeshStandardMaterial({
        color: "#16181d",
        roughness: 0.45,
        metalness: 0.75,
        side: THREE.DoubleSide,
      }),
    ),
  );
  hoodRing.rotation.x = Math.PI / 2;
  hoodRing.position.z = 1.32;
  hoodGroup.add(hoodRing);

  const frontTop = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.1, 0.14), hoodMat);
  frontTop.position.set(0, 0.66, 1.78);
  hoodGroup.add(frontTop);
  const frontBot = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.1, 0.14), hoodMat);
  frontBot.position.set(0, -0.66, 1.78);
  hoodGroup.add(frontBot);
  const frontL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.42, 0.14), hoodMat);
  frontL.position.set(-0.83, 0, 1.78);
  hoodGroup.add(frontL);
  const frontR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.42, 0.14), hoodMat);
  frontR.position.set(0.83, 0, 1.78);
  hoodGroup.add(frontR);
  (
    [
      [-0.81, 0.64],
      [0.81, 0.64],
      [-0.81, -0.64],
      [0.81, -0.64],
    ] as const
  ).forEach(([cx, cy]) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.36), hoodMat);
    strut.position.set(cx, cy, 1.54);
    hoodGroup.add(strut);
  });

  return {
    key: "xt30",
    title: "FUJIFILM X-T30 II",
    subtitle: "XF 35mm f/1.4 R • Silver Edition",
    lcdLabel: "Tilt LCD",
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
    shutterRestY: 0.075,
    lensGroup,
    lensBaseZ: 0.48,
    lensMountPart,
    lensBarrelPart,
    lensFocusPart,
    lensAperturePart,
    lensOpticsPart,
    hoodGroup,
    focusRing,
    midLensGlass,
    midLensBaseZ: 1.48,
    apertureBlades,
    strapRings,
    matAfLamp,
    matStatusLed,
    matFlashBulb,
    afBloom: null as unknown as THREE.Sprite,
    ledBloom: null as unknown as THREE.Sprite,
    flashBloom: null as unknown as THREE.Sprite,
    lcdMaterial,
    flashOpenAngle: -0.96,
    explodeOffsets: {
      prismY: 0.72,
      topY: 0.46,
      rearZ: -0.72,
      mZ: 0.48,
      bZ: 1.0,
      aZ: 1.5,
      fZ: 1.98,
      oZ: 2.45,
      hZ: 3.0,
    },
    lcdMode: "tilt",
    rearLook: { theta: 3.05, phi: 1.32, radius: 5.8, look: [0.0, 0.05, -0.3] },
  };
}
