import * as THREE from "three";

/**
 * A cheap volumetric light cone: an open-ended cone mesh with a soft
 * Fresnel edge, a fade along its length and a slow drifting streak.
 * No ray-marching, no extra render targets — pure additive geometry.
 *
 * `height` is the cone's local height (needed to normalise `position.y`).
 */
export function createVolumetricBeamMaterial(
  color: string,
  opacity: number,
  height: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    // Normal alpha blending: the canvas is transparent so the page cream sits
    // *behind* WebGL — an additive beam would paint black there. A pale,
    // partly transparent colour instead reads as a soft shaft over cream.
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uHeight: { value: height },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying float vY;
      void main() {
        vUv = uv;
        vY = position.y;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uHeight;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying float vY;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Faces seen edge-on (the silhouette of the cone) vanish; the body reads soft.
        float soft = pow(abs(dot(N, V)), 1.6);

        // vY runs −h/2 (wide base) → +h/2 (apex): 0 at the base, 1 at the apex.
        float t = clamp(vY / uHeight + 0.5, 0.0, 1.0);
        float along = (1.0 - smoothstep(0.8, 1.0, t)) * (0.2 + 0.8 * smoothstep(0.0, 0.7, t));

        float drift = 0.82 + 0.18 * sin(vUv.x * 28.0 + uTime * 0.3);
        float a = clamp(soft * along * drift * uOpacity, 0.0, 1.0);
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
}
