import * as THREE from "three";

/**
 * Light refracting through the multi-element lens, projected onto the studio
 * floor in front of the barrel. A thin additive shader — two warped wave
 * fields interfere into bright ribbons that drift very slowly; a warm mustard
 * core fans out into a cool cyan edge. Kept deliberately restrained
 * (opacity ≈ 0.1–0.2) so the camera stays the hero.
 */
export function createLensCausticsMaterial(opacity = 0.16): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: opacity },
      uWarm: { value: new THREE.Color("#e8cf69") },
      uCool: { value: new THREE.Color("#9fd8e0") },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uWarm;
      uniform vec3 uCool;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec2 p = vUv * 2.0 - 1.0;

        // Soft elliptical pool on the floor, fading out well before the quad edge.
        float pool = 1.0 - smoothstep(0.2, 1.0, length(p * vec2(0.92, 1.22)));
        if (pool <= 0.001) discard;

        float t = uTime * 0.2;

        // Domain-warped interference: two crossing wave fields → thin bright ribbons.
        vec2 q = p * vec2(2.35, 2.0);
        q += 0.42 * vec2(sin(q.y * 1.7 + t), cos(q.x * 1.9 - t * 0.8));
        float w1 = sin(q.x * 2.55 + sin(q.y * 2.1 + t * 1.25));
        float w2 = sin(q.y * 3.05 + sin(q.x * 2.65 - t * 1.05));
        float ribbons = pow(clamp(1.0 - abs(w1 * w2), 0.0, 1.0), 6.0);
        float glint = pow(clamp(1.0 - abs(w1 + w2) * 0.5, 0.0, 1.0), 14.0) * 0.65;

        // Warm core → cool rim, drifting a little so it never looks static.
        float warmMix = smoothstep(-0.55, 0.55, p.x * 0.75 - p.y * 0.3 + 0.22 * sin(t * 0.7));
        vec3 col = mix(uWarm, uCool, warmMix);

        // Damp micro-shimmer: a sparse, twinkling dew highlight.
        float cell = hash21(floor(vUv * vec2(180.0, 120.0)) + floor(uTime * 1.6));
        float shimmer = smoothstep(0.994, 1.0, cell) * 0.45;

        float a = (ribbons * 0.72 + glint + shimmer * 0.35) * pool * uOpacity;
        gl_FragColor = vec4(col * a, 1.0);
      }
    `,
  });
}

/** Advance a shader's `uTime` uniform without touching the material in component code. */
export function setCausticsTime(material: THREE.ShaderMaterial, time: number): void {
  const uniform = material.uniforms.uTime as { value: number } | undefined;
  if (uniform) uniform.value = time;
}
