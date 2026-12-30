import * as THREE from "three";
import type { StudioResources } from "../resources";
import { createButtonLabelTexture } from "../textures";
import type { ApertureBlade } from "../types";

/** Rounded-rectangle extrusion outline used by all three chassis. */
export function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function addScrew(
  res: StudioResources,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  mat: THREE.Material = res.matChrome,
): THREE.Group {
  const screwGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.016, 12);
  const slotGeo = new THREE.BoxGeometry(0.032, 0.008, 0.007);
  const slotMat = new THREE.MeshBasicMaterial({ color: "#111" });
  res.trackGeometry(screwGeo);
  res.trackGeometry(slotGeo);
  res.mat(slotMat);

  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(rx, ry, rz);
  g.add(new THREE.Mesh(screwGeo, mat));
  const slot = new THREE.Mesh(slotGeo, slotMat);
  slot.position.y = 0.009;
  g.add(slot);
  parent.add(g);
  return g;
}

export function addLabel(
  res: StudioResources,
  parent: THREE.Object3D,
  txt: string,
  x: number,
  y: number,
  z: number,
  w = 0.24,
  h = 0.072,
  color = "#d1d5db",
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(w, h);
  const texture = res.tex(createButtonLabelTexture(txt, color));
  const material = res.mat(
    new THREE.MeshBasicMaterial({ map: texture, transparent: true }),
  );
  res.trackGeometry(geo);
  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.y = Math.PI;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function createIrisBlades(
  res: StudioResources,
  parentGroup: THREE.Object3D,
  count: number,
  radius: number,
  bladeW: number,
  bladeH: number,
  zPos: number,
): ApertureBlade[] {
  const blades: ApertureBlade[] = [];
  const geo = new THREE.BoxGeometry(bladeW, bladeH, 0.018);
  const mat = res.mat(
    new THREE.MeshStandardMaterial({
      color: "#0f1014",
      roughness: 0.62,
      metalness: 0.45,
    }),
  );
  res.trackGeometry(geo);
  for (let i = 0; i < count; i++) {
    const pivot = new THREE.Group();
    const ang = (i / count) * Math.PI * 2;
    pivot.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, zPos);
    pivot.rotation.z = ang + Math.PI / 2;
    const blade = new THREE.Mesh(geo, mat);
    blade.position.set(-bladeW * 0.35, -bladeH * 0.42, 0);
    pivot.add(blade);
    parentGroup.add(pivot);
    blades.push({ pivot, baseAng: ang + Math.PI / 2 });
  }
  return blades;
}

/** Real 3D CNC-machined knurl teeth around a lens focus ring (InstancedMesh). */
export function addInstancedKnurlRing(
  res: StudioResources,
  parent: THREE.Object3D,
  radius: number,
  zCenter: number,
  width: number,
  count: number,
  toothW = 0.024,
  toothH = 0.018,
  color = "#1b1d24",
): THREE.InstancedMesh {
  const geo = new THREE.BoxGeometry(toothW, toothH, width);
  const mat = res.mat(
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.34,
      metalness: 0.72,
    }),
  );
  res.trackGeometry(geo);
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const d = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    d.position.set(Math.cos(a) * radius, Math.sin(a) * radius, zCenter);
    d.rotation.set(0, 0, a + Math.PI / 2);
    d.scale.set(1, 1, 1);
    d.updateMatrix();
    inst.setMatrixAt(i, d.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  parent.add(inst);
  return inst;
}

/** Soft radial additive halo sprite around LEDs / flash bulbs. */
export function addBloomSprite(
  res: StudioResources,
  parent: THREE.Object3D,
  tex: THREE.Texture,
  x: number,
  y: number,
  z: number,
  scale = 0.38,
  opacity = 0.35,
): THREE.Sprite {
  const mat = res.mat(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const sp = new THREE.Sprite(mat);
  sp.position.set(x, y, z);
  sp.scale.set(scale, scale, 1);
  parent.add(sp);
  return sp;
}

/** Collect every geometry reachable from a rig so `resources.dispose()` frees them. */
export function trackRigGeometries(res: StudioResources, root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      res.trackGeometry(mesh.geometry);
    }
  });
}
