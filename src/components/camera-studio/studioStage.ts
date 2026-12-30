import * as THREE from "three";
import type { StudioResources } from "./resources";
import {
  createShadowDiscTexture,
  createStudioEnvTexture,
  createTurntableTexture,
} from "./textures";
import type { StudioQuality } from "./types";

export interface StudioStageHandle {
  group: THREE.Group;
  keyLight: THREE.DirectionalLight;
  setLightAngle: (deg: number) => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

interface DustSeed {
  x: number;
  y: number;
  z: number;
  scale: number;
  speed: number;
  phase: number;
}

/** Small deterministic PRNG so dust/bokeh layout is stable between mounts. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createVolumetricCone(
  res: StudioResources,
  colorHex: string,
  topR: number,
  botR: number,
  height: number,
  opacityVal: number,
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(topR, botR, height, 32, 1, true);
  geo.translate(0, -height / 2, 0);
  res.trackGeometry(geo);
  const material = res.mat(
    new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(colorHex) },
        uOpacity: { value: opacityVal },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float fresnel = pow(abs(dot(vNormal, vViewDir)), 1.85);
          float vertical = smoothstep(0.0, 0.55, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
          float shimmer = 0.88 + 0.12 * sin(uTime * 1.4 + vUv.y * 8.0);
          float alpha = fresnel * vertical * uOpacity * shimmer;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  return new THREE.Mesh(geo, material);
}

/**
 * Obsidian turntable studio from 3DmodelDSLRcamera.html — rebuilt lean:
 * one shared environment probe, no mirrored rig clones, tiered dust/plinth
 * resolution and a single shadow-casting key light.
 */
export function createObsidianStage(
  res: StudioResources,
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  quality: StudioQuality,
): StudioStageHandle {
  const low = quality === "low";
  const group = new THREE.Group();
  group.name = "obsidian-studio";

  const background = new THREE.Color("#07090d");
  scene.background = background;
  scene.fog = new THREE.FogExp2("#07090d", 0.042);

  /* Environment probe (PMREM from the procedural softbox equirect). */
  const envTex = createStudioEnvTexture();
  const pmrem = new THREE.PMREMGenerator(gl);
  const envRT = pmrem.fromEquirectangular(envTex);
  envTex.dispose();
  pmrem.dispose();
  scene.environment = envRT.texture;
  scene.environmentIntensity = 1.0;

  /* Lighting */
  const ambient = new THREE.AmbientLight("#92a8cc", 0.34);
  group.add(ambient);

  const keyLight = new THREE.DirectionalLight("#fff5e4", 2.55);
  keyLight.position.set(5, 6.5, 6);
  keyLight.castShadow = true;
  const shadowSize = low ? 512 : 1024;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.radius = 4;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.camera.left = -4.8;
  keyLight.shadow.camera.right = 4.8;
  keyLight.shadow.camera.top = 4.8;
  keyLight.shadow.camera.bottom = -4.8;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 26;
  group.add(keyLight);

  const fillLight = new THREE.DirectionalLight("#a7c7ff", 0.98);
  fillLight.position.set(-6, 2.5, 4);
  group.add(fillLight);

  const rimLight = new THREE.DirectionalLight("#7dd3fc", 2.15);
  rimLight.position.set(-3, 5, -6);
  group.add(rimLight);

  const accentLight = new THREE.PointLight("#ef4444", 0.72, 6.5);
  accentLight.position.set(1.8, 0.3, 2.9);
  group.add(accentLight);

  /* Glossy obsidian-slate turntable plinth */
  const plinthGeo = new THREE.CylinderGeometry(3.4, 3.56, 0.12, low ? 48 : 72);
  res.trackGeometry(plinthGeo);
  const turntableTex = res.tex(createTurntableTexture());
  const plinthMat = res.mat(
    new THREE.MeshPhysicalMaterial({
      map: turntableTex,
      roughness: 0.18,
      metalness: 0.58,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.9,
    }),
  );
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = -1.7;
  plinth.receiveShadow = true;
  group.add(plinth);

  const underGeo = new THREE.CylinderGeometry(3.52, 3.64, 0.08, low ? 40 : 72);
  res.trackGeometry(underGeo);
  const underMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: "#050609",
      roughness: 0.92,
      metalness: 0.1,
    }),
  );
  const underFloor = new THREE.Mesh(underGeo, underMat);
  underFloor.position.y = -3.35;
  group.add(underFloor);

  /* Instanced machined perimeter bolts around the plinth bezel. */
  const boltCount = low ? 16 : 24;
  const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.028, 6);
  res.trackGeometry(boltGeo);
  const boltMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: "#9ca3af",
      roughness: 0.22,
      metalness: 0.95,
    }),
  );
  const plinthBolts = new THREE.InstancedMesh(boltGeo, boltMat, boltCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < boltCount; i++) {
    const a = (i / boltCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 3.3, -1.635, Math.sin(a) * 3.3);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    plinthBolts.setMatrixAt(i, dummy.matrix);
  }
  plinthBolts.instanceMatrix.needsUpdate = true;
  group.add(plinthBolts);

  const ringGeo = new THREE.TorusGeometry(3.42, 0.015, 10, 96);
  res.trackGeometry(ringGeo);
  const ringMat = res.mat(
    new THREE.MeshStandardMaterial({
      color: "#4b5563",
      roughness: 0.25,
      metalness: 0.92,
    }),
  );
  const plinthRing = new THREE.Mesh(ringGeo, ringMat);
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.y = -1.64;
  group.add(plinthRing);

  const shadowGeo = new THREE.PlaneGeometry(5.6, 4.4);
  res.trackGeometry(shadowGeo);
  const shadowMat = res.mat(
    new THREE.MeshBasicMaterial({
      map: res.tex(createShadowDiscTexture()),
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    }),
  );
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.set(0, -1.632, 0.3);
  group.add(shadowDisc);

  /* Volumetric light cones with a gentle shimmer. */
  const keyBeam = createVolumetricCone(res, "#ffe7c2", 0.45, 3.6, 8.6, low ? 0.11 : 0.15);
  keyBeam.position.set(5, 6.5, 6);
  keyBeam.lookAt(0, -0.5, 0);
  keyBeam.rotateX(-Math.PI / 2);
  group.add(keyBeam);

  const rimBeam = createVolumetricCone(res, "#7dd3fc", 0.38, 3.2, 8.2, low ? 0.09 : 0.13);
  rimBeam.position.set(-3, 5, -6);
  rimBeam.lookAt(0, -0.2, 0);
  rimBeam.rotateX(-Math.PI / 2);
  group.add(rimBeam);
  const keyBeamMat = keyBeam.material as THREE.ShaderMaterial;
  const rimBeamMat = rimBeam.material as THREE.ShaderMaterial;

  /* Instanced floating bokeh dust orbs. */
  const dustCount = low ? 32 : 72;
  const rand = seeded(1337);
  const dustGeo = new THREE.SphereGeometry(0.024, 6, 6);
  res.trackGeometry(dustGeo);
  const dustMat = res.mat(
    new THREE.MeshBasicMaterial({
      color: "#dbeafe",
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  const dustPoints = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
  dustPoints.frustumCulled = false;
  const dustSeeds: DustSeed[] = [];
  for (let i = 0; i < dustCount; i++) {
    const s: DustSeed = {
      x: (rand() - 0.5) * 9.2,
      y: (rand() - 0.25) * 4.8,
      z: (rand() - 0.5) * 9.2,
      scale: 0.4 + rand() * 1.15,
      speed: 0.28 + rand() * 0.55,
      phase: rand() * Math.PI * 2,
    };
    dustSeeds.push(s);
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(s.scale);
    dummy.updateMatrix();
    dustPoints.setMatrixAt(i, dummy.matrix);
  }
  dustPoints.instanceMatrix.needsUpdate = true;
  group.add(dustPoints);

  scene.add(group);

  const update = (elapsed: number) => {
    keyBeamMat.uniforms.uTime.value = elapsed;
    rimBeamMat.uniforms.uTime.value = elapsed * 0.85;
    for (let i = 0; i < dustCount; i++) {
      const s = dustSeeds[i];
      dummy.position.set(
        s.x + Math.sin(elapsed * s.speed + s.phase) * 0.18,
        s.y + Math.cos(elapsed * s.speed * 0.7 + s.phase) * 0.14,
        s.z + Math.cos(elapsed * s.speed * 0.5 + s.phase) * 0.15,
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(s.scale * (0.85 + 0.15 * Math.sin(elapsed * 1.6 + s.phase)));
      dummy.updateMatrix();
      dustPoints.setMatrixAt(i, dummy.matrix);
    }
    dustPoints.instanceMatrix.needsUpdate = true;
  };

  const setLightAngle = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    keyLight.position.set(Math.sin(rad) * 7.8, 6.2, Math.cos(rad) * 7.8);
    keyBeam.position.copy(keyLight.position);
    keyBeam.lookAt(0, -0.5, 0);
    keyBeam.rotateX(-Math.PI / 2);
  };

  const dispose = () => {
    scene.remove(group);
    if (scene.environment === envRT.texture) scene.environment = null;
    if (scene.background === background) scene.background = null;
    scene.fog = null;
    envRT.dispose();
  };

  return { group, keyLight, setLightAngle, update, dispose };
}
