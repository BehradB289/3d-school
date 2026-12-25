import * as THREE from 'three';
import type { SchoolMaterials } from './materials';

const UP_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * Creates a clean tubular cylinder segment connecting two exact 3D points.
 */
export function createRailSegment(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number,
  mat: THREE.Material
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP_AXIS, dir.normalize());
  mesh.castShadow = true;
  return mesh;
}

/**
 * Builds an accurate multi-post tubular staircase or landing railing (zero floating pipes).
 */
export function createStairRailing(
  startVec: THREE.Vector3,
  endVec: THREE.Vector3,
  railHeight: number,
  numPosts: number,
  mat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const top1 = startVec.clone().add(new THREE.Vector3(0, railHeight, 0));
  const top2 = endVec.clone().add(new THREE.Vector3(0, railHeight, 0));
  const mid1 = startVec.clone().add(new THREE.Vector3(0, railHeight * 0.52, 0));
  const mid2 = endVec.clone().add(new THREE.Vector3(0, railHeight * 0.52, 0));
  g.add(createRailSegment(top1, top2, 0.032, mat));
  g.add(createRailSegment(mid1, mid2, 0.02, mat));
  for (let i = 0; i <= numPosts; i++) {
    const t = i / numPosts;
    const base = new THREE.Vector3().lerpVectors(startVec, endVec, t);
    const top = base.clone().add(new THREE.Vector3(0, railHeight, 0));
    g.add(createRailSegment(base, top, 0.022, mat));
  }
  return g;
}

/**
 * Builds a true 3D framed barred school window (outer frame, sill, reflective glass, vertical security bars)
 * mounted cleanly proud of a brick facade with zero Z-fighting.
 */
export function createFramedBarredWindow(
  width: number,
  height: number,
  M: SchoolMaterials,
  barCount = 7
): THREE.Group {
  const g = new THREE.Group();
  const frameT = 0.07;
  const depth = 0.1;

  // Glass backing pane (strictly in front of masonry at local z = +0.02)
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(width - frameT, height - frameT), M.windowGlass);
  glass.position.z = 0.022;
  g.add(glass);

  // Outer perimeter white aluminum frame (4 distinct bars)
  const topF = new THREE.Mesh(new THREE.BoxGeometry(width, frameT, depth), M.whiteMetal);
  topF.position.set(0, height / 2 - frameT / 2, depth / 2);
  g.add(topF);

  const botF = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, frameT + 0.02, depth + 0.04), M.stoneCurb);
  botF.position.set(0, -height / 2 + frameT / 2, depth / 2 + 0.01);
  g.add(botF);

  const leftF = new THREE.Mesh(new THREE.BoxGeometry(frameT, height, depth), M.whiteMetal);
  leftF.position.set(-width / 2 + frameT / 2, 0, depth / 2);
  g.add(leftF);

  const rightF = new THREE.Mesh(new THREE.BoxGeometry(frameT, height, depth), M.whiteMetal);
  rightF.position.set(width / 2 - frameT / 2, 0, depth / 2);
  g.add(rightF);

  // Horizontal transom bar
  const midBar = new THREE.Mesh(new THREE.BoxGeometry(width - frameT * 2, 0.04, 0.04), M.whiteMetal);
  midBar.position.set(0, 0.02, 0.065);
  g.add(midBar);

  // Vertical security bars
  const innerW = width - frameT * 2;
  const barGeo = new THREE.BoxGeometry(0.026, height - frameT * 2, 0.026);
  for (let i = 1; i <= barCount; i++) {
    const bx = -innerW / 2 + (i / (barCount + 1)) * innerW;
    const bar = new THREE.Mesh(barGeo, M.whiteMetal);
    bar.position.set(bx, 0, 0.085);
    g.add(bar);
  }

  return g;
}

/**
 * Creates a wall-mounted split AC condenser unit with fan grille and L-brackets.
 * Local origin is flush against the wall at Z = 0, extending outward to +Z (0.38m).
 */
export function createACUnit(M: SchoolMaterials): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.62, 0.36),
    [M.acSide, M.acSide, M.acSide, M.acSide, M.acFront, M.acSide]
  );
  box.position.set(0, 0, 0.2);
  box.castShadow = true;
  g.add(box);

  [-0.3, 0.3].forEach((bx) => {
    const horiz = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.4), M.whiteMetal);
    horiz.position.set(bx, -0.33, 0.2);
    g.add(horiz);
    const vert = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.04), M.whiteMetal);
    vert.position.set(bx, -0.47, 0.02);
    g.add(vert);
  });

  return g;
}

/**
 * Adds a subtle radial contact shadow disc directly on the turf beneath grounded props.
 */
export function createContactShadow(radiusX: number, radiusZ: number, M: SchoolMaterials, y = 0.016): THREE.Mesh {
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 20), M.contactShadow);
  disc.rotation.x = -Math.PI / 2;
  disc.scale.set(radiusX, radiusZ, 1);
  disc.position.y = y;
  return disc;
}

/**
 * Builds an exact-fitting single-draw-call soccer/futsal goal net (top roof, sloped back, and
 * exact trapezoidal left/right side panels) with meter-proportional UVs so every net cell is
 * a crisp uniform square and zero geometry ever protrudes outside the goal frame.
 *
 * Local coordinate convention:
 * - Front mouth plane is at Z = 0, facing +Z
 * - Top-back edge is at Z = -topDepth, Y = h
 * - Bottom-back ground edge is at Z = -botDepth, Y = 0.04
 */
export function createGoalNetGeometry(
  w: number,
  h: number,
  topDepth: number,
  botDepth: number,
  tileMeters = 0.48
): THREE.BufferGeometry {
  const hw = w / 2;
  const y0 = 0.04;
  const positions: number[] = [];
  const uvs: number[] = [];

  const pushQuad = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
    ua: [number, number],
    ub: [number, number],
    uc: [number, number],
    ud: [number, number]
  ) => {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    uvs.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud);
  };

  // 1. Top Horizontal Net Panel (Z: 0 -> -topDepth at Y = h)
  if (topDepth > 0.01) {
    const uW = w / tileMeters;
    const uD = topDepth / tileMeters;
    pushQuad(
      [-hw, h, 0],
      [hw, h, 0],
      [hw, h, -topDepth],
      [-hw, h, -topDepth],
      [0, 0],
      [uW, 0],
      [uW, uD],
      [0, uD]
    );
  }

  // 2. Sloped Back Net Panel (from Y=h, Z=-topDepth down to Y=y0, Z=-botDepth)
  const backLen = Math.hypot(h - y0, botDepth - topDepth);
  const uBackW = w / tileMeters;
  const uBackH = backLen / tileMeters;
  pushQuad(
    [-hw, h, -topDepth],
    [hw, h, -topDepth],
    [hw, y0, -botDepth],
    [-hw, y0, -botDepth],
    [0, uBackH],
    [uBackW, uBackH],
    [uBackW, 0],
    [0, 0]
  );

  // 3. Left (-hw) & Right (+hw) Exact Trapezoidal Side Panels (zero overhang past rear strut!)
  const uTopD = topDepth / tileMeters;
  const uBotD = botDepth / tileMeters;
  const uH = (h - y0) / tileMeters;

  // Left side (X = -hw)
  pushQuad(
    [-hw, y0, 0],
    [-hw, y0, -botDepth],
    [-hw, h, -topDepth],
    [-hw, h, 0],
    [0, 0],
    [uBotD, 0],
    [uTopD, uH],
    [0, uH]
  );

  // Right side (X = +hw)
  pushQuad(
    [hw, y0, 0],
    [hw, y0, -botDepth],
    [hw, h, -topDepth],
    [hw, h, 0],
    [0, 0],
    [uBotD, 0],
    [uTopD, uH],
    [0, uH]
  );

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds a single invisible, raycastable InstancedMesh of seat hitboxes for any zone's
 * chairs or benches (`colorWrite: false` + `depthWrite: false` = zero pixel cost!).
 */
export function buildSeatHitboxMesh(
  seats: Array<{ x: number; y: number; z: number; yaw: number }>,
  name = 'seat_hitboxes'
): THREE.InstancedMesh {
  const geo = new THREE.BoxGeometry(0.68, 0.92, 0.68);
  const mat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  });
  const count = Math.max(1, seats.length);
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.name = name;
  inst.count = seats.length;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < seats.length; i++) {
    const s = seats[i];
    dummy.position.set(s.x, s.y + 0.48, s.z);
    dummy.rotation.set(0, s.yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  inst.computeBoundingBox();
  inst.computeBoundingSphere();
  return inst;
}
