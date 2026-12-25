import type { VRM } from '@pixiv/three-vrm';
import * as THREE from 'three';

interface MToonLikeMaterial extends THREE.Material {
  map?: THREE.Texture | null;
  shadeMultiplyTexture?: THREE.Texture | null;
  emissive?: THREE.Color;
  emissiveMap?: THREE.Texture | null;
  emissiveIntensity?: number;
  shadeColorFactor?: THREE.Color;
  shadingShiftFactor?: number;
  shadingToonyFactor?: number;
  giEqualizationFactor?: number;
  outlineLightingMixFactor?: number;
  metalness?: number;
  roughness?: number;
}

const WARM_WHITE = new THREE.Color(0xffffff);
const WARM_EMISSIVE = new THREE.Color(0xfffaf2);

/**
 * Normalizes VRM character materials (especially VRM 0.x MToon shaders) so characters
 * never turn pitch-black or "cave-dark" indoors, under canopies, in Sadra Hall, or at night.
 *
 * Root cause fixed: `@pixiv/three-vrm`'s MToonMaterial ignores `scene.environment` IBL,
 * defaults to harsh `shadingToonyFactor ≈ 0.90–0.94` + low indirect GI (`gi = 0.10`),
 * and self-shadows aggressively under building eaves and booths.
 */
export function normalizeVrmLighting(vrm: VRM, options?: { emissiveFloor?: number }): void {
  const emissiveFloor = options?.emissiveFloor ?? 0.34;
  const seen = new Set<THREE.Material>();

  vrm.scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    // Prevent harsh self-shadowing / roof-eave blackout across anime/chibi faces and outfits
    obj.receiveShadow = false;
    obj.castShadow = true;

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const rawMat of mats) {
      if (!rawMat || seen.has(rawMat)) continue;
      seen.add(rawMat);
      const mat = rawMat as MToonLikeMaterial;

      if (mat.map) {
        mat.map.colorSpace = THREE.SRGBColorSpace;
        mat.map.needsUpdate = true;
      }
      if (mat.shadeMultiplyTexture) {
        mat.shadeMultiplyTexture.colorSpace = THREE.SRGBColorSpace;
        mat.shadeMultiplyTexture.needsUpdate = true;
      }

      const isMToon =
        'shadingToonyFactor' in mat || 'shadeColorFactor' in mat || 'giEqualizationFactor' in mat;

      if (isMToon) {
        // Soften brutal hard shadow cutoffs & wrap light generously around faces/limbs
        if (typeof mat.shadingToonyFactor === 'number') {
          mat.shadingToonyFactor = Math.min(mat.shadingToonyFactor, 0.42);
        }
        if (typeof mat.shadingShiftFactor === 'number') {
          mat.shadingShiftFactor = Math.max(mat.shadingShiftFactor, 0.32);
        }
        // Maximize even indirect light fill so back/side faces never drop to black
        if (typeof mat.giEqualizationFactor === 'number') {
          mat.giEqualizationFactor = Math.max(mat.giEqualizationFactor, 0.92);
        }
        // Lift dark toon shadow tint cleanly toward warm neutral white
        if (mat.shadeColorFactor instanceof THREE.Color) {
          mat.shadeColorFactor.lerp(WARM_WHITE, 0.56);
        }
        if (typeof mat.outlineLightingMixFactor === 'number') {
          mat.outlineLightingMixFactor = 0.85;
        }
        // Clean textured self-illumination floor keeps VRMs vivid inside booths, Sadra, & at night
        if (mat.emissive instanceof THREE.Color) {
          mat.emissive.copy(WARM_EMISSIVE);
          if (mat.map && !mat.emissiveMap) {
            mat.emissiveMap = mat.map;
          }
          mat.emissiveIntensity = Math.max(mat.emissiveIntensity ?? 0, emissiveFloor);
        }
        mat.needsUpdate = true;
      } else if (mat instanceof THREE.MeshStandardMaterial) {
        mat.metalness = Math.min(mat.metalness, 0.14);
        mat.roughness = Math.max(mat.roughness, 0.58);
        mat.emissive.copy(WARM_EMISSIVE);
        if (mat.map && !mat.emissiveMap) {
          mat.emissiveMap = mat.map;
        }
        mat.emissiveIntensity = Math.max(mat.emissiveIntensity, emissiveFloor * 0.72);
        mat.needsUpdate = true;
      }
    }
  });
}
