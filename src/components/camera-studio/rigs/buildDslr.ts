import * as THREE from "three";
import type { StudioResources } from "../resources";
import {
  createDialTopTexture,
  createDistanceScaleTexture,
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
 * MODEL A — AURA-X1 DSLR (50mm f/1.4 DG HSM, pentaprism, pop-up flash, flip LCD).
 * Ported 1:1 from `buildAuraDSLR()` in 3DmodelDSLRcamera.html. On this site it
 * is a preview-only studio piece, never a rentable product.
 */
export function buildDslrBody(res: StudioResources): Rig {
  const {
    matBody,
    matLeather,
    matRubber,
    matRubberSmooth,
    matChrome,
    matDarkMetal,
    matKnurlMetal,
    matRedRing,
    matGold,
    matSensor,
    matGlassOuter,
    matGlassMagenta,
    fresnelTex,
  } = res;

  const matAfLamp = res.mat(
    new THREE.MeshStandardMaterial({
      color: "#7f1d1d",
      emissive: "#ef4444",
      emissiveIntensity: 0.18,
      roughness: 0.25,
    }),
  );
  const matStatusLed = res.mat(
    new THREE.MeshStandardMaterial({
      color: "#14532d",
      emissive: "#22c55e",
      emissiveIntensity: 0.25,
    }),
  );
  const matFlashBulb = res.mat(
    new THREE.MeshStandardMaterial({
      map: fresnelTex,
      color: "#eef2f6",
      emissive: "#fffbeb",
      emissiveIntensity: 0.0,
      roughness: 0.2,
    }),
  );

  const root = new THREE.Group();
  const chassisPivot = new THREE.Group();
  root.add(chassisPivot);
  const bodyGroup = new THREE.Group();
  chassisPivot.add(bodyGroup);

  /* Core magnesium chassis */
  const mainBodyGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(3.15, 2.02, 0.24), {
    depth: 1.12,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.08,
    bevelSegments: 6,
  });
  mainBodyGeo.center();
  const mainBodyMesh = new THREE.Mesh(mainBodyGeo, matBody);
  mainBodyMesh.castShadow = true;
  mainBodyMesh.receiveShadow = true;
  bodyGroup.add(mainBodyMesh);

  const frontSkin = new THREE.Mesh(new THREE.BoxGeometry(2.86, 1.48, 0.06), matLeather);
  frontSkin.position.set(0, -0.06, 0.64);
  bodyGroup.add(frontSkin);

  /* Ergonomic handgrip */
  const gripShape = new THREE.Shape();
  gripShape.moveTo(-0.42, -0.46);
  gripShape.quadraticCurveTo(-0.48, 0.45, -0.1, 0.56);
  gripShape.quadraticCurveTo(0.45, 0.64, 0.5, 0.02);
  gripShape.quadraticCurveTo(0.52, -0.58, -0.42, -0.46);
  const gripGeo = new THREE.ExtrudeGeometry(gripShape, {
    depth: 1.94,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.07,
    bevelSegments: 6,
  });
  gripGeo.center();
  const gripMesh = new THREE.Mesh(gripGeo, matLeather);
  gripMesh.rotation.x = Math.PI / 2;
  gripMesh.position.set(-1.14, -0.02, 0.72);
  gripMesh.castShadow = true;
  bodyGroup.add(gripMesh);

  const gripStripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.85, 0.16), matRedRing);
  gripStripe.position.set(-0.98, 0.25, 1.18);
  gripStripe.rotation.z = -0.16;
  bodyGroup.add(gripStripe);

  /* Front command dial recessed into grip top */
  const frontCmdDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.12, 36),
    matKnurlMetal,
  );
  frontCmdDial.rotation.x = Math.PI / 2;
  frontCmdDial.position.set(-1.14, 0.62, 1.06);
  bodyGroup.add(frontCmdDial);

  /* Left flank rubber I/O port doors (MIC / HDMI / USB-C) */
  const portDoor1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.05, 0.62), matRubberSmooth);
  portDoor1.position.set(1.66, -0.08, 0.04);
  bodyGroup.add(portDoor1);
  const seamMat = res.mat(new THREE.MeshBasicMaterial({ color: "#050608" }));
  const portSeam = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.015, 0.6), seamMat);
  portSeam.position.set(1.66, 0.02, 0.04);
  bodyGroup.add(portSeam);
  const portTab = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.14), matDarkMetal);
  portTab.position.set(1.67, -0.5, 0.2);
  bodyGroup.add(portTab);

  /* Right flank SD card door seam & latch */
  const sdDoor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.18, 0.52), matLeather);
  sdDoor.position.set(-1.66, -0.16, 0.02);
  bodyGroup.add(sdDoor);
  const sdSeam = new THREE.Mesh(new THREE.BoxGeometry(0.065, 1.18, 0.018), seamMat);
  sdSeam.position.set(-1.66, -0.16, 0.28);
  bodyGroup.add(sdSeam);

  /* Precision micro-screws across chassis */
  (
    [
      [-1.4, -0.94, 0.56],
      [1.4, -0.94, 0.56],
      [-1.4, -0.94, -0.56],
      [1.4, -0.94, -0.56],
    ] as const
  ).forEach(([x, y, z]) => addScrew(res, bodyGroup, x, y, z, Math.PI / 2, 0, 0));
  addScrew(res, bodyGroup, 1.66, 0.56, 0.34, 0, 0, Math.PI / 2);
  addScrew(res, bodyGroup, 1.66, -0.78, -0.26, 0, 0, Math.PI / 2);
  addScrew(res, bodyGroup, -1.66, 0.56, -0.34, 0, 0, Math.PI / 2);

  /* Baseplate + tripod socket + battery hatch seam */
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.09, 1.1), matDarkMetal);
  basePlate.position.set(0, -1.08, 0.02);
  bodyGroup.add(basePlate);
  const tripodMount = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.045, 24), matChrome);
  tripodMount.position.set(0, -1.13, 0.02);
  bodyGroup.add(tripodMount);
  const tripodThread = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 16), seamMat);
  tripodThread.position.set(0, -1.135, 0.02);
  bodyGroup.add(tripodThread);
  const batDoor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.02, 0.68), matBody);
  batDoor.position.set(-0.98, -1.125, 0.04);
  bodyGroup.add(batDoor);

  /* Front controls: AF lamp, IR window, DOF preview, lens release */
  const afLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.06, 20), matAfLamp);
  afLamp.rotation.x = Math.PI / 2;
  afLamp.position.set(-0.76, 0.56, 0.66);
  bodyGroup.add(afLamp);
  const irWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.08, 0.05),
    res.mat(
      new THREE.MeshStandardMaterial({ color: "#1c0b14", roughness: 0.1, metalness: 0.85 }),
    ),
  );
  irWin.position.set(-0.88, 0.12, 0.68);
  bodyGroup.add(irWin);
  const dofBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.06, 0.08, 20),
    matDarkMetal,
  );
  dofBtn.rotation.x = Math.PI / 2;
  dofBtn.position.set(-0.82, -0.58, 0.66);
  bodyGroup.add(dofBtn);

  const releaseBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.11, 0.11, 24),
    matChrome,
  );
  releaseBtn.rotation.x = Math.PI / 2;
  releaseBtn.position.set(0.95, -0.28, 0.66);
  bodyGroup.add(releaseBtn);
  const releaseGuard = new THREE.Mesh(
    new THREE.TorusGeometry(0.13, 0.028, 12, 24),
    matDarkMetal,
  );
  releaseGuard.position.set(0.95, -0.28, 0.66);
  bodyGroup.add(releaseGuard);

  /* Strap lugs & swinging rings */
  const strapRings: THREE.Group[] = [];
  [-1.66, 1.66].forEach((xPos) => {
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 16), matChrome);
    lug.rotation.z = Math.PI / 2;
    lug.position.set(xPos, 0.62, 0.05);
    bodyGroup.add(lug);
    const ringPivot = new THREE.Group();
    ringPivot.position.set(xPos > 0 ? xPos + 0.07 : xPos - 0.07, 0.62, 0.05);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 10, 24), matChrome);
    ring.position.y = -0.11;
    ring.rotation.y = Math.PI / 2;
    ringPivot.add(ring);
    bodyGroup.add(ringPivot);
    strapRings.push(ringPivot);
  });

  /* Mirror box, sensor & bayonet flange screws */
  const mirrorBox = new THREE.Group();
  mirrorBox.position.set(0.12, -0.02, 0.62);
  bodyGroup.add(mirrorBox);
  const mountFlange = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.095, 16, 64), matChrome);
  mountFlange.position.z = 0.08;
  mirrorBox.add(mountFlange);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    addScrew(
      res,
      mirrorBox,
      Math.cos(a) * 0.84,
      Math.sin(a) * 0.84,
      0.175,
      Math.PI / 2,
      0,
      0,
      matDarkMetal,
    );
  }
  const chamberBg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 0.24, 32),
    res.mat(new THREE.MeshStandardMaterial({ color: "#050608", roughness: 0.92 })),
  );
  chamberBg.rotation.x = Math.PI / 2;
  chamberBg.position.z = -0.03;
  mirrorBox.add(chamberBg);
  const sensorMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.62), matSensor);
  sensorMesh.position.z = 0.095;
  mirrorBox.add(sensorMesh);
  for (let i = 0; i < 8; i++) {
    const ang = -Math.PI * 0.75 + (i / 7) * Math.PI * 0.52;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 10), matGold);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(Math.cos(ang) * 0.75, Math.sin(ang) * 0.75, 0.13);
    mirrorBox.add(pin);
  }

  /* Pentaprism, hot shoe TTL pins, speaker grille & scissor-arm pop-up flash */
  const prismGroup = new THREE.Group();
  chassisPivot.add(prismGroup);
  const prismShape = new THREE.Shape();
  prismShape.moveTo(-0.76, 0);
  prismShape.lineTo(-0.48, 0.64);
  prismShape.lineTo(0.48, 0.64);
  prismShape.lineTo(0.76, 0);
  prismShape.closePath();
  const prismGeo = new THREE.ExtrudeGeometry(prismShape, {
    depth: 1.04,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 5,
  });
  prismGeo.center();
  const prismMesh = new THREE.Mesh(prismGeo, matBody);
  prismMesh.position.set(0.12, 1.32, 0.06);
  prismMesh.castShadow = true;
  prismGroup.add(prismMesh);

  const auraTex = res.tex(createTextBadgeTexture("AURA"));
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.23),
    res.mat(new THREE.MeshBasicMaterial({ map: auraTex, transparent: true })),
  );
  badge.position.set(0.12, 1.24, 0.665);
  prismGroup.add(badge);

  // Machined hot shoe with 5 TTL electronic pins
  const hotShoeBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.56), matChrome);
  hotShoeBase.position.set(0.12, 1.72, -0.02);
  prismGroup.add(hotShoeBase);
  [-0.24, 0.24].forEach((dx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.54), matChrome);
    rail.position.set(0.12 + dx, 1.76, -0.02);
    prismGroup.add(rail);
  });
  (
    [
      [0, -0.02, 0.04],
      [-0.09, 0.08, 0.02],
      [0.09, 0.08, 0.02],
      [-0.09, -0.1, 0.02],
      [0.09, -0.1, 0.02],
    ] as const
  ).forEach(([px, pz, r]) => {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.04, 14), matGold);
    pin.position.set(0.12 + px, 1.755, pz);
    prismGroup.add(pin);
  });

  // Pop-up flash with scissor linkage arms + Fresnel diffuser lens
  const flashPivot = new THREE.Group();
  flashPivot.position.set(0.12, 1.56, 0.34);
  prismGroup.add(flashPivot);
  const flashCap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.48), matBody);
  flashCap.position.set(0, 0.08, 0.18);
  flashPivot.add(flashCap);
  const flashArmL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.06), matChrome);
  flashArmL.position.set(-0.34, -0.04, 0.08);
  flashArmL.rotation.x = 0.22;
  flashPivot.add(flashArmL);
  const flashArmR = flashArmL.clone();
  flashArmR.position.x = 0.34;
  flashPivot.add(flashArmR);
  const flashCrossL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 0.05), matDarkMetal);
  flashCrossL.position.set(-0.34, -0.04, 0.12);
  flashCrossL.rotation.x = -0.35;
  flashPivot.add(flashCrossL);
  const flashCrossR = flashCrossL.clone();
  flashCrossR.position.x = 0.34;
  flashPivot.add(flashCrossR);
  const flashBulb = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.05), matFlashBulb);
  flashBulb.position.set(0, -0.02, 0.36);
  flashPivot.add(flashBulb);

  /* Top deck */
  const topDeckGroup = new THREE.Group();
  chassisPivot.add(topDeckGroup);
  // Speaker pinhole grille
  const holeMat = res.mat(new THREE.MeshBasicMaterial({ color: "#050608" }));
  const holeGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.02, 8);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const hole = new THREE.Mesh(holeGeo, holeMat);
      hole.position.set(0.72 + c * 0.055, 1.11, 0.4 + r * 0.055);
      topDeckGroup.add(hole);
    }
  }

  const modeDialGroup = new THREE.Group();
  modeDialGroup.position.set(1.06, 1.18, 0.06);
  topDeckGroup.add(modeDialGroup);
  const modeSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 0.24, 56),
    matKnurlMetal,
  );
  modeSkirt.castShadow = true;
  modeDialGroup.add(modeSkirt);
  const modeTopTex = res.tex(
    createDialTopTexture(
      ["M", "S", "A", "P", "AUTO", "C1", "C2", "SCN", "MOV"],
      "#1b1d22",
      "#f3f4f6",
      { AUTO: "#4ade80", MOV: "#f87171" },
    ),
  );
  const modeTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.31, 0.02, 56),
    res.mat(new THREE.MeshStandardMaterial({ map: modeTopTex, roughness: 0.36, metalness: 0.55 })),
  );
  modeTop.position.y = 0.12;
  modeDialGroup.add(modeTop);
  const modePin = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 24), matChrome);
  modePin.position.y = 0.135;
  modeDialGroup.add(modePin);

  const topLcdFrame = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.05, 0.38), matDarkMetal);
  topLcdFrame.position.set(-0.88, 1.09, 0.02);
  topDeckGroup.add(topLcdFrame);
  const topLcdMaterial = res.mat(
    new THREE.MeshBasicMaterial({
      map: res.lcd.topLcdTex,
      toneMapped: false,
      fog: false,
    }),
  );
  const topLcdScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.3), topLcdMaterial);
  topLcdScreen.rotation.x = -Math.PI / 2;
  topLcdScreen.position.set(-0.88, 1.12, 0.02);
  topDeckGroup.add(topLcdScreen);
  const topLcdGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.32),
    res.mat(
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.1,
        roughness: 0.04,
        clearcoat: 1,
      }),
    ),
  );
  topLcdGlass.rotation.x = -Math.PI / 2;
  topLcdGlass.position.set(-0.88, 1.126, 0.02);
  topDeckGroup.add(topLcdGlass);

  const shutterBase = new THREE.Group();
  shutterBase.position.set(-1.14, 0.96, 0.94);
  shutterBase.rotation.x = 0.55;
  topDeckGroup.add(shutterBase);
  shutterBase.add(
    new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.09, 32), matDarkMetal),
  );
  const shutterButton = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.12, 32),
    matChrome,
  );
  shutterButton.position.y = 0.055;
  shutterBase.add(shutterButton);

  const recBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.07, 20), matRedRing);
  recBtn.position.set(-0.78, 1.13, 0.42);
  topDeckGroup.add(recBtn);
  const isoDial = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.16, 40), matKnurlMetal);
  isoDial.position.set(-1.26, 1.14, -0.18);
  topDeckGroup.add(isoDial);

  /* Rear panel: eyecup + diopter wheel + labeled buttons + articulating LCD */
  const rearGroup = new THREE.Group();
  chassisPivot.add(rearGroup);
  const eyecup = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.24), matRubberSmooth);
  eyecup.position.set(0.12, 1.14, -0.66);
  rearGroup.add(eyecup);
  const evfGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.32),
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
  evfGlass.position.set(0.12, 1.14, -0.785);
  rearGroup.add(evfGlass);
  const diopterWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.06, 20),
    matKnurlMetal,
  );
  diopterWheel.rotation.x = Math.PI / 2;
  diopterWheel.position.set(-0.28, 1.16, -0.64);
  rearGroup.add(diopterWheel);

  // Sculpted rubber rear thumb rest
  const thumbRest = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.12), matRubber);
  thumbRest.position.set(-1.12, 0.72, -0.66);
  rearGroup.add(thumbRest);

  const lcdPivot = new THREE.Group();
  lcdPivot.position.set(1.32, -0.12, -0.64);
  rearGroup.add(lcdPivot);
  const lcdTilt = new THREE.Group();
  lcdPivot.add(lcdTilt);
  const lcdHousing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.24, 0.09), matDarkMetal);
  lcdHousing.position.set(-0.92, 0, -0.04);
  lcdHousing.castShadow = true;
  lcdTilt.add(lcdHousing);
  const lcdMaterial = res.mat(
    new THREE.MeshBasicMaterial({
      map: res.lcd.rearTex.dslr,
      toneMapped: false,
      fog: false,
    }),
  );
  const rearLcdMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.06), lcdMaterial);
  rearLcdMesh.rotation.y = Math.PI;
  rearLcdMesh.position.set(-0.92, 0, -0.092);
  lcdTilt.add(rearLcdMesh);

  const dpad = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.08, 36), matKnurlMetal);
  dpad.rotation.x = Math.PI / 2;
  dpad.position.set(-0.98, -0.26, -0.65);
  rearGroup.add(dpad);
  const dpadCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.11, 24), matBody);
  dpadCenter.rotation.x = Math.PI / 2;
  dpadCenter.position.set(-0.98, -0.26, -0.66);
  rearGroup.add(dpadCenter);

  (
    [
      [-0.98, 0.42, "Q"],
      [-1.32, 0.42, "MENU"],
      [-0.98, 0.14, "INFO"],
      [-0.64, -0.68, "PLAY"],
      [-1.32, -0.68, "DEL"],
    ] as const
  ).forEach(([bx, by, lbl]) => {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.08, 20), matDarkMetal);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(bx, by, -0.65);
    rearGroup.add(btn);
    addLabel(res, rearGroup, lbl, bx, by + 0.105, -0.665, 0.2, 0.062);
  });
  const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), matStatusLed);
  statusLed.position.set(-1.32, -0.36, -0.66);
  rearGroup.add(statusLed);

  /* 50mm f/1.4 Pro lens with distance scale, concentric baffles & bezel text */
  const lensGroup = new THREE.Group();
  lensGroup.position.set(0.12, -0.02, 0.7);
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

  const lensMount = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.88, 0.22, 64), matChrome);
  lensMount.rotation.x = Math.PI / 2;
  lensMount.position.z = 0.08;
  lensMountPart.add(lensMount);
  const alignDot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), matRedRing);
  alignDot.position.set(0, 0.89, 0.14);
  lensMountPart.add(alignDot);

  const barrelRear = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.88, 0.54, 64),
    matDarkMetal,
  );
  barrelRear.rotation.x = Math.PI / 2;
  barrelRear.position.z = 0.44;
  barrelRear.castShadow = true;
  lensBarrelPart.add(barrelRear);

  // Distance scale window with glass cover
  const distTex = res.tex(createDistanceScaleTexture());
  const distWindow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.935, 0.935, 0.22, 32, 1, true, -0.5, 1.0),
    res.mat(new THREE.MeshBasicMaterial({ map: distTex })),
  );
  distWindow.rotation.x = Math.PI / 2;
  distWindow.rotation.y = Math.PI / 2;
  distWindow.position.z = 0.56;
  lensBarrelPart.add(distWindow);
  const distGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.942, 0.942, 0.23, 32, 1, true, -0.51, 1.02),
    res.mat(
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.16,
        roughness: 0.05,
        clearcoat: 1,
      }),
    ),
  );
  distGlass.rotation.x = Math.PI / 2;
  distGlass.rotation.y = Math.PI / 2;
  distGlass.position.z = 0.56;
  lensBarrelPart.add(distGlass);

  const lensBandTex = res.tex(
    createLensBandTexture(
      "AURA  50mm  1:1.4  DG  HSM  •  Ø67  •  ASPHERICAL",
      "#f59e0b",
      "PRO",
    ),
  );
  const lensTextBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.945, 0.945, 0.24, 64, 1, true),
    res.mat(
      new THREE.MeshStandardMaterial({
        map: lensBandTex,
        roughness: 0.42,
        metalness: 0.45,
      }),
    ),
  );
  lensTextBand.rotation.x = Math.PI / 2;
  lensTextBand.rotation.z = -Math.PI / 2;
  lensTextBand.position.z = 1.44;
  lensBarrelPart.add(lensTextBand);

  // Dual AF/MF + IS ON/OFF toggle switches
  const switchBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.3), matBody);
  switchBox.position.set(0.9, 0.04, 0.46);
  lensBarrelPart.add(switchBox);
  [0.14, -0.06].forEach((sy) => {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.08), matChrome);
    tab.position.set(0.92, sy, 0.46);
    lensBarrelPart.add(tab);
  });

  const focusRing = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.62, 64), matRubber);
  focusRing.rotation.x = Math.PI / 2;
  focusRing.position.z = 1.02;
  focusRing.castShadow = true;
  lensFocusPart.add(focusRing);
  const redRing = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.032, 14, 64), matRedRing);
  redRing.position.z = 1.62;
  lensFocusPart.add(redRing);
  const frontRim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.085, 16, 64), matDarkMetal);
  frontRim.position.z = 1.72;
  lensFocusPart.add(frontRim);

  // Concentric anti-reflection baffle rings inside front rim
  const baffleMat = res.mat(new THREE.MeshStandardMaterial({ color: "#0b0c10", roughness: 0.92 }));
  for (let i = 0; i < 4; i++) {
    const baffle = new THREE.Mesh(
      new THREE.TorusGeometry(0.8 - i * 0.035, 0.012, 8, 64),
      baffleMat,
    );
    baffle.position.z = 1.68 - i * 0.06;
    lensBarrelPart.add(baffle);
  }

  // Forward-facing printed lens bezel ring
  const frontBezelTex = res.tex(
    createFrontBezelTexture("AURA 50mm 1:1.4 DG HSM", "Ø67mm  ASPHERICAL"),
  );
  const frontBezel = new THREE.Mesh(
    new THREE.RingGeometry(0.64, 0.85, 64),
    res.mat(new THREE.MeshBasicMaterial({ map: frontBezelTex, transparent: true })),
  );
  frontBezel.position.z = 1.725;
  lensFocusPart.add(frontBezel);

  const innerTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.79, 0.72, 1.56, 48, 1, true),
    res.mat(
      new THREE.MeshStandardMaterial({
        color: "#050608",
        side: THREE.BackSide,
        roughness: 0.94,
      }),
    ),
  );
  innerTube.rotation.x = Math.PI / 2;
  innerTube.position.z = 0.92;
  lensBarrelPart.add(innerTube);

  const apertureBlades = createIrisBlades(res, lensAperturePart, 9, 0.66, 0.46, 0.34, 1.02);

  // Multi-coated optical meniscus elements (emerald + magenta AR glints)
  const frontLensGlass = new THREE.Mesh(
    new THREE.SphereGeometry(1.12, 48, 32, 0, Math.PI * 2, 0, 0.68),
    matGlassOuter,
  );
  frontLensGlass.rotation.x = Math.PI / 2;
  frontLensGlass.position.z = 0.62;
  lensOpticsPart.add(frontLensGlass);
  const midLensGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.82, 40, 24, 0, Math.PI * 2, 0, 0.72),
    matGlassMagenta,
  );
  midLensGlass.rotation.x = -Math.PI / 2;
  midLensGlass.position.z = 1.98;
  lensOpticsPart.add(midLensGlass);
  const rearLensGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 32, 20, 0, Math.PI * 2, 0, 0.78),
    matGlassMagenta,
  );
  rearLensGlass.rotation.x = Math.PI / 2;
  rearLensGlass.position.z = 0.04;
  lensOpticsPart.add(rearLensGlass);
  const glint = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 32),
    res.mat(new THREE.MeshBasicMaterial({ color: "#10b981", transparent: true, opacity: 0.14 })),
  );
  glint.position.z = 1.38;
  lensOpticsPart.add(glint);

  const hoodBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.99, 0.96, 0.24, 64, 1, true),
    res.mat(
      new THREE.MeshStandardMaterial({
        color: "#14161a",
        roughness: 0.55,
        metalness: 0.35,
        side: THREE.DoubleSide,
      }),
    ),
  );
  hoodBase.rotation.x = Math.PI / 2;
  hoodBase.position.z = 1.84;
  hoodGroup.add(hoodBase);
  const petalMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: "#15171c",
      roughness: 0.58,
      metalness: 0.3,
      side: THREE.DoubleSide,
    }),
  );
  [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((ang, idx) => {
    const span = idx % 2 === 0 ? 1.04 : 0.72;
    const height = idx % 2 === 0 ? 0.54 : 0.36;
    const petal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.09, 0.99, height, 24, 1, true, ang - span / 2, span),
      petalMat,
    );
    petal.rotation.x = Math.PI / 2;
    petal.position.z = 1.96 + height / 2;
    hoodGroup.add(petal);
  });

  return {
    key: "dslr",
    title: "AURA-X1 DSLR",
    subtitle: "50mm f/1.4 • Studio Preview",
    lcdLabel: "Flip LCD",
    apertureLabel: "Aperture Iris (9 Blades)",
    root,
    chassisPivot,
    prismGroup,
    topDeckGroup,
    rearGroup,
    flashPivot,
    lcdPivot,
    lcdTilt,
    shutterButton,
    shutterRestY: 0.055,
    lensGroup,
    lensBaseZ: 0.7,
    lensMountPart,
    lensBarrelPart,
    lensFocusPart,
    lensAperturePart,
    lensOpticsPart,
    hoodGroup,
    focusRing,
    midLensGlass,
    midLensBaseZ: 1.88,
    apertureBlades,
    strapRings,
    matAfLamp,
    matStatusLed,
    matFlashBulb,
    afBloom: null as unknown as THREE.Sprite,
    ledBloom: null as unknown as THREE.Sprite,
    flashBloom: null as unknown as THREE.Sprite,
    lcdMaterial,
    topLcdMaterial,
    flashOpenAngle: -0.92,
    explodeOffsets: {
      prismY: 0.78,
      topY: 0.52,
      rearZ: -0.78,
      mZ: 0.55,
      bZ: 1.15,
      aZ: 1.75,
      fZ: 2.25,
      oZ: 2.75,
      hZ: 3.35,
    },
    lcdMode: "flip",
    rearLook: { theta: 2.95, phi: 1.32, radius: 6.1, look: [0.0, 0.1, -0.4] },
  };
}
