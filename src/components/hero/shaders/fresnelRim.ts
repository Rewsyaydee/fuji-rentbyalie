import * as THREE from "three";

export interface FresnelRimOptions {
  /** cool ivory-blue rim on the top-left contour */
  cool?: string;
  /** warm accent rim on the lens / grip side */
  warm?: string;
  strength?: number;
  /** light-wrap subsurface term (rubber, translucent caps) */
  sssColor?: string;
  sssStrength?: number;
  sssPower?: number;
}

/**
 * Injects a small Fresnel rim term (plus an optional light-wrap "SSS" term)
 * into any MeshStandard / MeshPhysical material via `onBeforeCompile`.
 *
 *   rim = pow(1 − N·V, 4.8)
 *   cool/warm mix driven by the world-space normal, so the cool ivory rim
 *   always sits on the top-left contour and the warm one on the lens side,
 *   whatever the model's scroll rotation is.
 */
export function applyFresnelRim<T extends THREE.MeshStandardMaterial>(
  material: T,
  options: FresnelRimOptions = {},
): T {
  const uniforms = {
    uRimCool: { value: new THREE.Color(options.cool ?? "#dce7f5") },
    uRimWarm: { value: new THREE.Color(options.warm ?? "#f1e4c2") },
    uRimStrength: { value: options.strength ?? 0.9 },
    uSssColor: { value: new THREE.Color(options.sssColor ?? "#e8cf69") },
    uSssStrength: { value: options.sssStrength ?? 0 },
    uSssPower: { value: options.sssPower ?? 2 },
  };

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        varying vec3 vRimPos;
        varying vec3 vRimNormal;`,
      )
      .replace(
        "#include <defaultnormal_vertex>",
        /* glsl */ `#include <defaultnormal_vertex>
        vRimNormal = normalize( mat3( modelMatrix ) * objectNormal );`,
      )
      .replace(
        "#include <project_vertex>",
        /* glsl */ `#include <project_vertex>
        vRimPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        varying vec3 vRimPos;
        varying vec3 vRimNormal;
        uniform vec3 uRimCool;
        uniform vec3 uRimWarm;
        uniform float uRimStrength;
        uniform vec3 uSssColor;
        uniform float uSssStrength;
        uniform float uSssPower;`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        {
          vec3 rimN = normalize( vRimNormal );
          vec3 rimV = normalize( cameraPosition - vRimPos );
          float rimF = pow( 1.0 - clamp( dot( rimN, rimV ), 0.0, 1.0 ), 4.8 );
          float coolMask = smoothstep( -0.2, 0.7, dot( rimN, normalize( vec3( -0.55, 0.75, 0.35 ) ) ) );
          float warmMask = smoothstep( -0.2, 0.7, dot( rimN, normalize( vec3( 0.85, -0.15, 0.45 ) ) ) );
          vec3 rimCol = ( uRimCool * coolMask + uRimWarm * warmMask ) / max( coolMask + warmMask, 0.0001 );
          totalEmissiveRadiance += rimCol * rimF * uRimStrength;

          // Light-wrap: soft scatter on the faces that catch the key light.
          float wrap = pow( clamp( dot( rimN, normalize( vec3( -0.3, 0.8, 0.5 ) ) ), 0.0, 1.0 ), uSssPower );
          totalEmissiveRadiance += uSssColor * wrap * ( 0.35 + 0.65 * rimF ) * uSssStrength;
        }`,
      );
  };

  material.customProgramCacheKey = () =>
    `fresnel-rim-${options.strength ?? 0.9}-${options.sssStrength ?? 0}`;

  return material;
}
