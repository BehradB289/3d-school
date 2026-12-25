import * as THREE from 'three';
import type { SchoolMaterials } from '../materials';
import type { SchoolTextures } from '../textures';

export interface GroundBuildResult {
  walkableGround: THREE.Mesh;
  targetRing: THREE.Mesh;
}

export function buildGround(scene: THREE.Scene, T: SchoolTextures, M: SchoolMaterials): GroundBuildResult {
  const group = new THREE.Group();
  group.name = 'campus_ground';

  // Helper to build a horizontal ground plane with a crisp L-shaped cutout covering BOTH the exterior
  // basement stairwell (X: -13.55..-10.50, Z: -26.45..-24.45) AND the Basement Central Hall behind
  // the glass sliding doors (X: -10.50..-1.85, Z: northCutZ..-21.85) so zero ground turf ever slices inside!
  const makeCutoutGroundGeo = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    tileW: number,
    tileD: number,
    northCutZ: number
  ): THREE.ShapeGeometry => {
    // Shape sits in XY; after rotateX(-PI/2), shape (x, y) maps to world (x, 0, -y) -> so y = -z!
    const shape = new THREE.Shape();
    shape.moveTo(minX, -maxZ);
    shape.lineTo(maxX, -maxZ);
    shape.lineTo(maxX, -minZ);
    shape.lineTo(minX, -minZ);
    shape.closePath();

    // Hole covers exterior stairs (X: -13.55..-10.50, Z: -26.55..-24.55),
    // Basement Central Hall (X: -10.50..+2.85, Z: northCutZ..-24.45),
    // and SE Alcove (X: -0.30..+2.85, Z: -24.45..-21.95) so zero ground turf ever slices inside!
    const hole = new THREE.Path();
    hole.moveTo(-13.55, 24.55);
    hole.lineTo(-10.5, 24.55);
    hole.lineTo(-10.5, 24.45);
    hole.lineTo(-0.3, 24.45);
    hole.lineTo(-0.3, 21.95);
    hole.lineTo(2.85, 21.95);
    hole.lineTo(2.85, -northCutZ);
    hole.lineTo(-10.5, -northCutZ);
    hole.lineTo(-10.5, 26.55);
    hole.lineTo(-13.55, 26.55);
    hole.closePath();
    shape.holes.push(hole);

    const geo = new THREE.ShapeGeometry(shape);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - minX) / tileW, (pos.getY(i) + maxZ) / tileD);
    }
    uv.needsUpdate = true;
    geo.rotateX(-Math.PI / 2);
    return geo;
  };

  // Extended surrounding Shiraz urban ground plane beneath the campus so horizon never shows void
  const outerGround = new THREE.Mesh(
    makeCutoutGroundGeo(-168, 172, -170, 170, 340, 340, -36.85),
    new THREE.MeshStandardMaterial({ color: 0xb9b4a8, roughness: 0.95, metalness: 0 })
  );
  outerGround.position.set(0, -0.06, 0);
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Main Walkable Artificial Green Turf Yard (covers X: -28.0..32.0, Z: -27.85..26.65 with clean stairwell & basement cutout!)
  const yardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.turf,
    bumpMap: T.turfBump,
    bumpScale: 0.015,
    roughness: 0.92,
    metalness: 0.0,
  });
  const walkableGround = new THREE.Mesh(
    makeCutoutGroundGeo(-28.0, 32.0, -27.85, 26.65, 60, 54.5, -27.65),
    yardMat
  );
  walkableGround.position.set(0, 0, 0);
  walkableGround.receiveShadow = true;
  group.add(walkableGround);

  // Use explicit polygonOffset & clean vertical spacing so sports courts & red stripes NEVER Z-fight
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.redTurf,
    roughness: 0.88,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  function addRedStripe(x: number, z: number, w: number, d: number) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), redMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.022, z);
    m.receiveShadow = true;
    group.add(m);
  }

  // --- WEST ZONE: FUTSAL PITCH ---
  const futsalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.futsalCourt,
    roughness: 0.9,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const futsalMesh = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 30.8), futsalMat);
  futsalMesh.rotation.x = -Math.PI / 2;
  futsalMesh.position.set(-16.7, 0.02, -1.2);
  futsalMesh.receiveShadow = true;
  group.add(futsalMesh);

  // Non-overlapping Red Track Borders around Futsal Pitch
  addRedStripe(-7.95, -1.2, 1.3, 30.8);
  addRedStripe(-16.7, -17.25, 18.8, 1.3);
  addRedStripe(-17.4, 14.85, 20.2, 1.3);

  // --- EAST ZONE: BASKETBALL COURT ---
  const bballMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.basketballCourt,
    roughness: 0.82,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const bballMesh = new THREE.Mesh(new THREE.PlaneGeometry(14.8, 29.6), bballMat);
  bballMesh.rotation.x = -Math.PI / 2;
  bballMesh.position.set(12.0, 0.02, 0.0);
  bballMesh.receiveShadow = true;
  group.add(bballMesh);

  addRedStripe(3.95, 0.0, 1.3, 29.6);
  addRedStripe(20.05, 0.0, 1.3, 29.6);

  // --- CENTER ZONE: CRISP WHITE VOLLEYBALL COURT MARKINGS (Centered at X = -2.0, Z = 1.5) ---
  const vLineMat = new THREE.MeshBasicMaterial({
    color: 0xf4f8fb,
    transparent: true,
    opacity: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const addVLine = (x: number, z: number, w: number, d: number) => {
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(w, d), vLineMat);
    ln.rotation.x = -Math.PI / 2;
    ln.position.set(x, 0.023, z);
    group.add(ln);
  };
  const vCx = -2.0;
  const vCz = 1.5;
  const vW = 7.8;
  const vL = 15.2;
  const lw = 0.085;
  // Sidelines (West & East)
  addVLine(vCx - vW / 2, vCz, lw, vL);
  addVLine(vCx + vW / 2, vCz, lw, vL);
  // Endlines (North & South)
  addVLine(vCx, vCz - vL / 2, vW + lw, lw);
  addVLine(vCx, vCz + vL / 2, vW + lw, lw);
  // Center line directly under net + 2.6m attack lines
  addVLine(vCx, vCz, vW, lw);
  addVLine(vCx, vCz - 2.6, vW, lw * 0.85);
  addVLine(vCx, vCz + 2.6, vW, lw * 0.85);

  // --- NORTH-WEST PAVED CONCRETE CORRIDOR & BASEMENT LANDING (Matching Photos 21, 23, 29) ---
  // Paved concrete corridor from X = -26.8 to X = -14.2 along NW Wing (Z: -27.1..-24.2)
  const backCorridor = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.04, 2.9), M.concrete);
  backCorridor.position.set(-20.5, 0.02, -25.65);
  backCorridor.receiveShadow = true;
  group.add(backCorridor);

  // Expansion joint grooves on concrete corridor
  const jointMat = new THREE.MeshBasicMaterial({ color: 0x8f887d });
  for (let jx = -25.6; jx <= -15.4; jx += 2.05) {
    const jl = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.044, 2.88), jointMat);
    jl.position.set(jx, 0.021, -25.65);
    group.add(jl);
  }

  // Dark-green top approach mat right at the top of the Basement Entrance descending stairs (X: -14.2..-13.55)
  const basementMat = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.04, 2.9),
    new THREE.MeshStandardMaterial({ color: 0x244a32, roughness: 0.92 })
  );
  basementMat.position.set(-13.86, 0.02, -25.65);
  basementMat.receiveShadow = true;
  group.add(basementMat);

  // Gray stone threshold curb at south edge of basement landing (seen in Photo 23)
  const threshCurb = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.12, 0.24), M.stoneCurb);
  threshCurb.position.set(-14.65, 0.06, -24.1);
  threshCurb.receiveShadow = true;
  group.add(threshCurb);

  // Click-to-Walk Target Indicator Ring
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const targetRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.48, 28), ringMat);
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.05;
  group.add(targetRing);

  // --- INSTANCED SCATTERED AUTUMN LEAVES (1 Draw Call! Clustered naturally near trees & curbs) ---
  const leafCount = 260;
  const leafGeo = new THREE.PlaneGeometry(0.17, 0.15);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  const leafPalette = [
    new THREE.Color(0xc4862c),
    new THREE.Color(0x9b5b1e),
    new THREE.Color(0xdca73e),
    new THREE.Color(0x7c4a1c),
    new THREE.Color(0xb66a22),
  ];
  const dummy = new THREE.Object3D();
  let seed = 42091;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let placed = 0;
  const treeDriftCenters: Array<[number, number, number]> = [
    [28.5, -6.0, 4.5],
    [28.5, 4.0, 4.5],
    [27.5, 13.0, 4.5],
    [21.5, 18.0, 4.5],
    [4.0, 21.5, 4.5],
    [-8.0, 21.6, 5.5],
    [-16.0, 21.5, 4.5],
    [-23.8, -8.0, 4.5],
    [-23.8, 4.0, 4.5],
    [27.5, -15.5, 3.5],
  ];

  // 140 leaves drifted naturally beneath autumn trees & perimeter curbs
  for (let i = 0; i < 140 && placed < leafCount; i++) {
    const [cx, cz, rad] = treeDriftCenters[i % treeDriftCenters.length];
    const ang = nextRand() * Math.PI * 2;
    const dist = Math.sqrt(nextRand()) * rad;
    const lx = Math.max(-25.2, Math.min(30.4, cx + Math.cos(ang) * dist));
    const lz = Math.max(-21.0, Math.min(22.4, cz + Math.sin(ang) * dist));
    if (lx > 23.2 && lz > 15.6) continue;
    dummy.position.set(lx, 0.032, lz);
    dummy.rotation.set(-Math.PI / 2, 0, nextRand() * Math.PI * 2);
    const sc = 0.72 + nextRand() * 0.7;
    dummy.scale.set(sc, sc, 1);
    dummy.updateMatrix();
    leafInst.setMatrixAt(placed, dummy.matrix);
    leafInst.setColorAt(placed, leafPalette[placed % leafPalette.length]);
    placed++;
  }

  // Remaining wind-blown leaves across the courtyard
  for (let i = 0; i < 240 && placed < leafCount; i++) {
    const lx = -24 + nextRand() * 52;
    const lz = -20 + nextRand() * 41;
    if (lx > 4.6 && lx < 19.4 && lz > -14.5 && lz < 14.5 && nextRand() > 0.14) continue;
    if (lx > 23.0 && lz > 15.5) continue;
    if (lx < -23.0 && lz > 11.0) continue;
    dummy.position.set(lx, 0.032, lz);
    dummy.rotation.set(-Math.PI / 2, 0, nextRand() * Math.PI * 2);
    const sc = 0.7 + nextRand() * 0.65;
    dummy.scale.set(sc, sc, 1);
    dummy.updateMatrix();
    leafInst.setMatrixAt(placed, dummy.matrix);
    leafInst.setColorAt(placed, leafPalette[placed % leafPalette.length]);
    placed++;
  }
  leafInst.count = placed;
  leafInst.instanceMatrix.needsUpdate = true;
  if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
  leafInst.computeBoundingSphere();
  group.add(leafInst);

  scene.add(group);
  return { walkableGround, targetRing };
}
