import type { ThreeElements } from '@react-three/fiber';
import { forwardRef, useCallback, useMemo } from 'react';
import * as THREE from 'three';

type MetalMaterialProps = Omit<ThreeElements['meshPhysicalMaterial'], 'ref'> & {
  uGrainScale?: number;
  uGrainIntensity?: number;
  uRoughness?: number;
  uMetalness?: number;
  uHeightMap?: THREE.Texture | null;
  uEngraveIntensity?: number;
};

export const MetalMaterial = forwardRef<THREE.MeshPhysicalMaterial, MetalMaterialProps>(
  function MetalMaterial(
    {
      color = '#99eaff',
      uGrainScale = 100,
      uGrainIntensity = 0.4,
      uRoughness = 0.4,
      uMetalness = 0.9,
      uHeightMap = null,
      uEngraveIntensity = 0,
      ...materialProps
    },
    ref,
  ) {
    const uniforms = useMemo(
      () => ({
        uGrainScale: { value: uGrainScale },
        uGrainIntensity: { value: uGrainIntensity },
        uHeightMap: { value: uHeightMap },
        uEngraveIntensity: { value: uEngraveIntensity },
      }),
      [uEngraveIntensity, uGrainIntensity, uGrainScale, uHeightMap],
    );

    const onBeforeCompile = useCallback(
      (shader: THREE.WebGLProgramParametersWithUniforms) => {
        Object.assign(shader.uniforms, uniforms);

        shader.vertexShader = `
          varying vec3 vWorldPosition;
          varying vec2 vEngraveUv;
          varying vec3 vObjectNormal;
          ${shader.vertexShader}
        `.replace(
          '#include <worldpos_vertex>',
          `
          #include <worldpos_vertex>
          vWorldPosition = worldPosition.xyz;
          vEngraveUv = uv;
          vObjectNormal = normal;
          `,
        );

        shader.fragmentShader = `
          uniform float uGrainScale;
          uniform float uGrainIntensity;
          uniform sampler2D uHeightMap;
          uniform float uEngraveIntensity;
          varying vec3 vWorldPosition;
          varying vec2 vEngraveUv;
          varying vec3 vObjectNormal;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float noise(vec2 p) {
            vec2 i = floor(p); vec2 f = fract(p);
            float a = hash(i);
            float b = hash(i + vec2(1.0, 0.0));
            float c = hash(i + vec2(0.0, 1.0));
            float d = hash(i + vec2(1.0, 1.0));
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
          }
          float fbm(vec2 p) {
            float v = 0.0; float a = 0.5;
            for (int i = 0; i < 3; ++i) {
              v += a * noise(p);
              p = p * 2.0 + vec2(10.0);
              a *= 0.5;
            }
            return v;
          }

          ${shader.fragmentShader}
        `
          .replace(
            '#include <map_fragment>',
            `
            #include <map_fragment>
            vec2 metalUv = vWorldPosition.xy * uGrainScale;
            float n = fbm(metalUv);
            diffuseColor.rgb *= (0.95 + n * 0.1);

            if (uEngraveIntensity > 0.0 && vObjectNormal.z > 0.5) {
              float h = texture2D(uHeightMap, vEngraveUv).r;
              diffuseColor.rgb *= mix(1.0, 0.7 + h * 0.3, uEngraveIntensity);
            }
            `,
          )
          .replace(
            '#include <normal_fragment_begin>',
            `
            #include <normal_fragment_begin>
            vec2 metalUvNorm = vWorldPosition.xy * uGrainScale;
            float eps = 0.01;
            float nx = noise(metalUvNorm + vec2(eps, 0.0)) - noise(metalUvNorm - vec2(eps, 0.0));
            float ny = noise(metalUvNorm + vec2(0.0, eps)) - noise(metalUvNorm - vec2(0.0, eps));
            vec3 grainNormal = vec3(nx, ny, 0.0) * uGrainIntensity;

            if (uEngraveIntensity > 0.0 && vObjectNormal.z > 0.5) {
              float hEps = 0.005;
              float hx = texture2D(uHeightMap, vEngraveUv + vec2(hEps, 0.0)).r - texture2D(uHeightMap, vEngraveUv - vec2(hEps, 0.0)).r;
              float hy = texture2D(uHeightMap, vEngraveUv + vec2(0.0, hEps)).r - texture2D(uHeightMap, vEngraveUv - vec2(0.0, hEps)).r;
              grainNormal += vec3(hx, hy, 0.0) * uEngraveIntensity * 10.0;
            }

            normal = normalize(normal + grainNormal);
            `,
          );
      },
      [uniforms],
    );

    return (
      <meshPhysicalMaterial
        ref={ref}
        color={color}
        roughness={uRoughness}
        metalness={uMetalness}
        onBeforeCompile={onBeforeCompile}
        {...materialProps}
      />
    );
  },
);
