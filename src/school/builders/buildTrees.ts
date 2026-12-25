import * as THREE from 'three';
import { createContactShadow } from '../geometryHelpers';
import type { SchoolMaterials } from '../materials';
import type { SchoolTextures } from '../textures';

type TreeType = 'green' | 'orange' | 'autumn' | 'cypress' | 'magenta';

export function buildTrees(scene: THREE.Scene, T: SchoolTextures, M: SchoolMaterials): void {
  const group = new THREE.Group();
  group.name = 'campus_trees';

  const leafMats: Record<TreeType, THREE.MeshStandardMaterial> = {
    green: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.leafGreen,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.85,
    }),
    orange: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.leafOrange,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.85,
    }),
    autumn: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.leafAutumn,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.85,
    }),
    cypress: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.leafCypress,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.88,
    }),
    magenta: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.leafMagenta,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.85,
    }),
  };

  // Shared base unit plane geometry scaled per cluster (minimal GPU memory!)
  const unitPlane = new THREE.PlaneGeometry(1, 1);

  function addLeafCluster(
    parent: THREE.Group,
    cx: number,
    cy: number,
    cz: number,
    size: number,
    mat: THREE.Material
  ) {
    for (let k = 0; k < 3; k++) {
      const card = new THREE.Mesh(unitPlane, mat);
      card.scale.set(size, size, 1);
      card.position.set(cx, cy, cz);
      card.rotation.y = (k / 3) * Math.PI + cx * 0.7 + cy * 0.35;
      card.rotation.x = (k - 1) * 0.28;
      card.castShadow = true;
      card.receiveShadow = true;
      parent.add(card);
    }
  }

  /**
   * Builds a composite multi-branch organic tree with bottom-center pivot grounded at baseY
   * and a soft dappled ground shadow decal beneath it.
   */
  function createOrganicTree(
    x: number,
    z: number,
    baseY: number,
    scale: number,
    type: TreeType,
    canopyBiasX = 0,
    canopyBiasZ = 0
  ) {
    const g = new THREE.Group();
    g.position.set(x, baseY, z);
    const mat = leafMats[type];

    // Soft dappled shadow disc on ground beneath tree (huge visual depth even without dynamic shadows!)
    if (baseY <= 0.05) {
      const shadow = createContactShadow(2.3 * scale, 2.3 * scale, M);
      shadow.position.set(canopyBiasX * 0.45, 0.026, canopyBiasZ * 0.45);
      g.add(shadow);
    }

    const trunkH = 2.55 * scale;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1 * scale, 0.185 * scale, trunkH, 9),
      M.bark
    );
    trunk.position.y = trunkH / 2;
    trunk.rotation.z = ((x * 13 + z * 7) % 5 - 2) * 0.014;
    trunk.castShadow = true;
    g.add(trunk);

    // 4 Diverging Secondary Limbs for Natural Shiraz Plane/Citrus Silhouette
    for (let b = 0; b < 4; b++) {
      const ang = (b / 4) * Math.PI * 2 + x * 0.37;
      const limbLen = (1.25 + (b % 2) * 0.28) * scale;
      const br = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042 * scale, 0.085 * scale, limbLen, 6),
        M.bark
      );
      br.position.set(
        Math.cos(ang) * 0.34 * scale + canopyBiasX * 0.16,
        trunkH + 0.34 * scale,
        Math.sin(ang) * 0.34 * scale + canopyBiasZ * 0.16
      );
      br.rotation.z = -Math.cos(ang) * 0.44;
      br.rotation.x = Math.sin(ang) * 0.44;
      g.add(br);
    }

    // Layered Asymmetric Organic Foliage Crown (biased cleanly away from nearby walls)
    const offsets: Array<[number, number, number, number]> = [
      [0, 3.65, 0, 3.05],
      [0.88, 3.12, 0.46, 2.25],
      [-0.82, 3.24, 0.54, 2.2],
      [0.4, 3.02, -0.86, 2.15],
      [-0.58, 3.35, -0.72, 2.1],
      [0.24, 4.38, -0.18, 2.2],
      [-0.28, 4.18, 0.32, 1.95],
    ];
    offsets.forEach(([ox, oy, oz, sz]) => {
      addLeafCluster(
        g,
        ox * scale + canopyBiasX,
        oy * scale,
        oz * scale + canopyBiasZ,
        sz * scale,
        mat
      );
    });

    group.add(g);
  }

  const cypressCoreMat = new THREE.MeshStandardMaterial({
    color: 0x1b4628,
    roughness: 0.94,
    metalness: 0.0,
  });

  function createShirazCypress(x: number, z: number, height: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const shadow = createContactShadow(1.65, 1.65, M);
    shadow.position.set(0, 0.026, 0);
    g.add(shadow);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.22, height * 0.34, 8),
      M.bark
    );
    trunk.position.y = height * 0.17;
    trunk.castShadow = true;
    g.add(trunk);

    // Subtle recessed evergreen core cone prevents gaps near the narrow spire tip
    const crownH = height - 1.35;
    const core = new THREE.Mesh(
      new THREE.ConeGeometry(Math.min(0.68, height * 0.068), crownH, 10),
      cypressCoreMat
    );
    core.position.y = 1.35 + crownH / 2;
    core.castShadow = true;
    g.add(core);

    const tiers = Math.max(12, Math.round(height * 1.85));
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const y = 1.45 + t * (height - 1.65);
      const w = (1.0 - Math.pow(t, 1.35)) * Math.min(2.05, height * 0.24) + 0.44;
      addLeafCluster(g, 0, y, 0, w, leafMats.cypress);
    }
    group.add(g);
  }

  // 1. Two Iconic Tall Shiraz Cypresses in front of Main Building (Z = -19.1, clear of Z = -20.6 wall & Z = -17.6 benches!)
  createShirazCypress(7.8, -19.1, 13.8);
  createShirazCypress(12.4, -19.1, 14.8);

  // 2. Three Sour-Orange Trees in the North-South Basement Citrus Planter (X = -11.82, Z = -23.1, -21.6, -20.1)
  createOrganicTree(-11.82, -23.1, 0.5, 0.72, 'orange', -0.25, 0);
  createOrganicTree(-11.82, -21.6, 0.5, 0.78, 'orange', -0.25, 0);
  createOrganicTree(-11.82, -20.1, 0.5, 0.74, 'orange', -0.25, 0);

  // 3. Trees in the Narrow Soil Strip behind the North Ivy Fence (seen in Photo 29 & 30)
  createOrganicTree(-18.8, -23.25, 0.28, 0.95, 'autumn', 0, 0.1);
  createOrganicTree(-23.2, -23.25, 0.28, 0.92, 'orange', 0, 0.1);

  // 4. Mosque Flanking Cypress Shrubs & Vibrant Purple Bougainvillea (clear of stairs Z: 16.8..19.4 & walls!)
  createShirazCypress(-24.45, 20.1, 4.1);
  createShirazCypress(-24.45, 16.25, 4.1);
  const boug = new THREE.Group();
  boug.position.set(-23.9, 0, 15.85);
  addLeafCluster(boug, 0, 1.4, 0, 1.95, leafMats.magenta);
  addLeafCluster(boug, 0.22, 2.45, -0.15, 1.7, leafMats.magenta);
  addLeafCluster(boug, -0.05, 3.35, 0.1, 1.45, leafMats.magenta);
  group.add(boug);

  // 5. Courtyard Green Trees along Main Building & Sour-Orange Trees in High School Curb Bed
  createOrganicTree(10.0, -19.1, 0, 0.8, 'green', 0, 0.35);
  createOrganicTree(15.2, -19.1, 0, 0.84, 'green', 0, 0.35);
  createOrganicTree(18.7, -19.1, 0, 0.88, 'green', 0, 0.35);
  createOrganicTree(27.4, -18.0, 0.22, 0.78, 'orange', 0, 0.32);
  createOrganicTree(29.4, -18.0, 0.22, 0.82, 'orange', -0.25, 0.32);

  // 6. Tall Golden Autumn Plane Trees along East Perimeter Wall (strictly in open gaps between benches, zero bench/wall clipping!)
  [-13.0, -10.2, -8.0, -4.15, 0.0].forEach((tz, i) => {
    createOrganicTree(30.25, tz, 0, 1.16 + (i % 2) * 0.16, 'autumn', -0.58, 0);
  });

  // Sour-Orange & Green Trees in the East Soil Strip South of Stone Drinking Fountain (X = 30.35, Z = 13.6 & 14.9 — ZERO fountain clipping!)
  createOrganicTree(30.35, 13.6, 0.18, 0.88, 'orange', -0.5, 0);
  createOrganicTree(30.35, 14.9, 0.18, 0.82, 'green', -0.5, 0);

  // 7. Golden Autumn Trees along West Wall (X = -25.4, clear of hedge -25.8 & wall -26.8, canopy biased East!)
  [-19.2, -12.6, -6.2, 0.4, 6.8].forEach((tz, i) => {
    createOrganicTree(-25.4, tz, 0, 1.15 + (i % 2) * 0.18, 'autumn', 0.55, 0);
  });

  // 8. Autumn Trees along South Wall (strictly clear of restroom alcoves, benches & conexes!)
  createOrganicTree(-18.85, 21.55, 0, 1.04, 'autumn', 0, -0.45);
  createOrganicTree(-14.65, 21.65, 0, 1.06, 'autumn', 0, -0.45);
  createOrganicTree(-6.2, 21.65, 0, 1.04, 'autumn', 0, -0.45);
  createOrganicTree(-0.45, 21.65, 0, 1.02, 'autumn', 0, -0.45);
  // Large Tall Autumn Tree rising cleanly BEHIND South Wall behind the conexes (seen in Photos 11 & 12!)
  createOrganicTree(17.5, 27.6, 0, 1.55, 'autumn', 0, 0);

  // 9. Courtyard Trees planted cleanly inside the Recessed West Soil Bed of the SE Veranda (open sightline to awnings & Tech sign!)
  createOrganicTree(23.4, 16.9, 0.32, 0.96, 'autumn', -0.25, 0);
  createOrganicTree(23.4, 24.3, 0.32, 0.82, 'orange', -0.22, 0);

  scene.add(group);
}
