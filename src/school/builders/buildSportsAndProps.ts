import * as THREE from 'three';
import {
  buildSeatHitboxMesh,
  createContactShadow,
  createGoalNetGeometry,
  createRailSegment,
} from '../geometryHelpers';
import type { SchoolMaterials } from '../materials';
import type { SeatPoint } from '../types';

export interface SportsAndPropsResult {
  seats: SeatPoint[];
  seatHitboxMesh: THREE.InstancedMesh | null;
}

export function buildSportsAndProps(scene: THREE.Scene, M: SchoolMaterials): SportsAndPropsResult {
  const group = new THREE.Group();
  group.name = 'sports_and_furniture';
  const seats: SeatPoint[] = [];

  // =========================================================================
  // A. TWO ORANGE-PADDED FUTSAL GOALS (Exact match to Photos 18, 22, 27, 29)
  // =========================================================================
  function createFutsalGoal(x: number, z: number, rotY: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const w = 3.05;
    const h = 2.02;
    const topD = 0.34;
    const botD = 1.05;

    [-w / 2, w / 2].forEach((px) => {
      // Front orange-padded upright post
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, h, 8), M.orangePad);
      post.position.set(px, h / 2, 0);
      post.castShadow = true;
      g.add(post);

      // Top horizontal depth arm (Z: 0 -> -topD), sloped rear support strut, and bottom ground runner
      g.add(createRailSegment(new THREE.Vector3(px, h, 0), new THREE.Vector3(px, h, -topD), 0.036, M.whiteMetal));
      g.add(createRailSegment(new THREE.Vector3(px, h, -topD), new THREE.Vector3(px, 0.04, -botD), 0.036, M.whiteMetal));
      g.add(createRailSegment(new THREE.Vector3(px, 0.04, 0), new THREE.Vector3(px, 0.04, -botD), 0.036, M.orangePad));
    });

    // Front orange-padded crossbar
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, w + 0.1, 8), M.orangePad);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, h, 0);
    crossbar.castShadow = true;
    g.add(crossbar);

    // Top-rear net support bar & bottom-rear ground anchor bar
    const topBackBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, w, 8), M.whiteMetal);
    topBackBar.rotation.z = Math.PI / 2;
    topBackBar.position.set(0, h, -topD);
    g.add(topBackBar);

    const backBar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, w, 8), M.whiteMetal);
    backBar.rotation.z = Math.PI / 2;
    backBar.position.set(0, 0.04, -botD);
    g.add(backBar);

    // Exact-fit single-mesh square-grid goal net (top, sloped back, and exact trapezoidal sides — zero overhang!)
    const netMesh = new THREE.Mesh(createGoalNetGeometry(w - 0.04, h - 0.02, topD, botD, 0.44), M.netWhite);
    g.add(netMesh);

    group.add(g);
  }

  createFutsalGoal(-16.7, -16.8, 0);
  createFutsalGoal(-16.7, 14.4, Math.PI);

  // =========================================================================
  // B. TWO BASKETBALL HOOPS (Matching Photo 17 & 20)
  // =========================================================================
  function createBasketballHoop(x: number, z: number, rotY: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    [-0.65, 0.65].forEach((px) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 2.0, 10), M.redPipe);
      pad.position.set(px, 1.0, 0);
      pad.castShadow = true;
      g.add(pad);

      const up = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 2.0, 8), M.whiteMetal);
      up.position.set(px, 2.95, 0);
      up.castShadow = true;
      g.add(up);

      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 8), M.whiteMetal);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(px, 3.62, 0.55);
      g.add(arm);
    });

    const cross = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.08), M.redPipe);
    cross.position.set(0, 2.0, 0);
    g.add(cross);

    // Backboard with red shooter's square outline
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 1.18, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xeaf0f6, roughness: 0.22, metalness: 0.14 })
    );
    board.position.set(0, 3.55, 1.12);
    board.castShadow = true;
    g.add(board);

    const boardBorder = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.02), M.redPipe);
    boardBorder.position.set(0, 3.35, 1.155);
    g.add(boardBorder);
    const boardInner = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.4, 0.025),
      new THREE.MeshStandardMaterial({ color: 0xeaf0f6, roughness: 0.22 })
    );
    boardInner.position.set(0, 3.35, 1.16);
    g.add(boardInner);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 18), M.orangePad);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 3.12, 1.38);
    g.add(rim);

    const hoopNetGeo = new THREE.CylinderGeometry(0.23, 0.14, 0.44, 14, 1, true);
    const hoopUv = hoopNetGeo.attributes.uv;
    for (let i = 0; i < hoopUv.count; i++) {
      hoopUv.setXY(i, hoopUv.getX(i) * 3.0, hoopUv.getY(i) * 1.4);
    }
    const hoopNet = new THREE.Mesh(hoopNetGeo, M.netWhite);
    hoopNet.position.set(0, 2.9, 1.38);
    g.add(hoopNet);

    group.add(g);
  }

  createBasketballHoop(12.0, -15.1, 0);
  createBasketballHoop(12.0, 15.1, Math.PI);

  // =========================================================================
  // C. EAST MINI-TENNIS NET (Center courtyard kept completely open for Exhibition Plaza!)
  // =========================================================================
  const eastNetGroup = new THREE.Group();
  eastNetGroup.position.set(25.2, 0, 0.0);
  [-1.95, 1.95].forEach((ex) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.15, 8), M.whiteMetal);
    post.position.set(ex, 0.575, 0);
    eastNetGroup.add(post);
  });
  const eastNetGeo = new THREE.PlaneGeometry(3.86, 0.72);
  const eUv = eastNetGeo.attributes.uv;
  for (let i = 0; i < eUv.count; i++) {
    eUv.setXY(i, eUv.getX(i) * 9.0, eUv.getY(i) * 1.8);
  }
  const eastNetMesh = new THREE.Mesh(eastNetGeo, M.netWhite);
  eastNetMesh.position.set(0, 0.76, 0);
  eastNetGroup.add(eastNetMesh);
  const eastTape = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.04, 0.02), M.whiteMetal);
  eastTape.position.set(0, 1.12, 0);
  eastNetGroup.add(eastTape);
  group.add(eastNetGroup);

  // =========================================================================
  // D. TWO PARALLEL BLUE PING-PONG TABLES (Matching Photos 7 & 14)
  // =========================================================================
  function createPingPongTable(x: number, z: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const topMat = new THREE.MeshStandardMaterial({ color: 0x165ab5, roughness: 0.34, metalness: 0.06 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x7b201e, roughness: 0.62 });

    const top = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.08, 1.52), topMat);
    top.position.y = 0.77;
    top.castShadow = true;
    top.receiveShadow = true;
    g.add(top);

    const lineMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(2.72, 0.025), lineMat);
    centerLine.rotation.x = -Math.PI / 2;
    centerLine.position.y = 0.816;
    g.add(centerLine);

    // Strictly centered Table-Tennis Net & Clamps
    const ppNetGeo = new THREE.PlaneGeometry(1.56, 0.145);
    const ppUv = ppNetGeo.attributes.uv;
    for (let i = 0; i < ppUv.count; i++) {
      ppUv.setXY(i, ppUv.getX(i) * 10.0, ppUv.getY(i) * 1.1);
    }
    const ppNetMesh = new THREE.Mesh(ppNetGeo, M.netDark);
    ppNetMesh.rotation.y = Math.PI / 2;
    ppNetMesh.position.set(0, 0.885, 0);
    g.add(ppNetMesh);

    const ppNetTape = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 1.58), M.whiteMetal);
    ppNetTape.position.set(0, 0.955, 0);
    g.add(ppNetTape);

    [-0.78, 0.78].forEach((pz) => {
      const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.19, 8), M.darkMetal);
      clamp.position.set(0, 0.88, pz);
      g.add(clamp);
    });

    // Sculpted Maroon Hourglass Pedestals
    [-0.78, 0.78].forEach((lx) => {
      const baseFlare = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 1.14), legMat);
      baseFlare.position.set(lx, 0.11, 0);
      baseFlare.castShadow = true;
      g.add(baseFlare);
      const waist = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.36, 0.56), legMat);
      waist.position.set(lx, 0.39, 0);
      waist.castShadow = true;
      g.add(waist);
      const topFlare = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 1.04), legMat);
      topFlare.position.set(lx, 0.64, 0);
      g.add(topFlare);
    });

    g.add(createContactShadow(1.65, 1.0, M));
    group.add(g);
  }

  // Positioned cleanly in front of the middle Blue Conex (X = 12.55, Z = 23.85)
  createPingPongTable(12.55, 17.5);
  createPingPongTable(12.55, 20.1);

  // =========================================================================
  // E. COLORFUL 3-SEATER SCHOOL BENCHES & TRASH BINS (Zero Wall Clipping!)
  // =========================================================================
  const seatMatCache = new Map<number, THREE.MeshStandardMaterial>();
  function getSeatMat(colorHex: number): THREE.MeshStandardMaterial {
    let m = seatMatCache.get(colorHex);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.4, metalness: 0.15 });
      seatMatCache.set(colorHex, m);
    }
    return m;
  }

  function createBench(x: number, z: number, rotY: number, colorHex: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const seatMat = getSeatMat(colorHex);

    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    [-0.6, 0, 0.6].forEach((sx, colIdx) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.065, 0.48), seatMat);
      seat.position.set(sx, 0.46, 0);
      seat.castShadow = true;
      g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.06), seatMat);
      back.position.set(sx, 0.72, -0.22);
      back.rotation.x = -0.14;
      back.castShadow = true;
      g.add(back);

      const wx = x + sx * cosR;
      const wz = z - sx * sinR;
      seats.push({
        id: seats.length,
        row: 0,
        col: colIdx,
        side: 'north',
        x: wx,
        y: 0,
        z: wz,
        aisleX: wx + sinR * 0.95,
        aisleZ: wz + cosR * 0.95,
        yaw: rotY + Math.PI,
        label: 'نیمکت حیاط مدرسه پسرانه',
        sitEyeHeight: 1.04,
        triggersPortal: false,
      });
    });

    // Crossbar & legs
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.05, 0.05), M.whiteMetal);
    bar.position.set(0, 0.36, 0);
    g.add(bar);
    [-0.68, 0.68].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.42), M.whiteMetal);
      leg.position.set(lx, 0.22, 0);
      g.add(leg);
    });

    g.add(createContactShadow(1.05, 0.45, M));
    group.add(g);
  }

  // Main Building Front & Futsal North Benches (clearly spaced away from stairs & walls!)
  createBench(3.1, -14.8, 0, 0xc41c2b);
  createBench(8.4, -17.6, 0, 0xe6a800);
  createBench(11.8, -17.6, 0, 0xe6a800);
  createBench(16.8, -17.6, 0, 0x0694b0);
  createBench(-20.4, -21.2, 0, 0xc41c2b);
  createBench(-18.2, -21.2, 0, 0xe6a800);

  // South Wall, Restrooms & Technology Veranda Benches
  createBench(-17.2, 22.3, Math.PI, 0xc41c2b);
  createBench(-12.6, 22.3, Math.PI, 0xe6a800);
  createBench(-8.2, 22.3, Math.PI, 0x0694b0);
  createBench(-2.6, 22.3, Math.PI, 0xc41c2b);
  createBench(22.15, 19.6, -Math.PI / 2, 0x0694b0);

  // East Wall & High School 2nd Cycle Benches (safely inside East Wall X = 31.1!)
  createBench(29.8, -6.0, -Math.PI / 2, 0x185da3);
  createBench(29.8, -2.2, -Math.PI / 2, 0xe6a800);
  createBench(29.8, 2.2, -Math.PI / 2, 0x185da3);
  createBench(29.8, 4.4, -Math.PI / 2, 0xe6a800);
  createBench(29.8, 6.4, -Math.PI / 2, 0xc41c2b);
  createBench(29.6, -15.6, -0.45, 0x185da3);
  createBench(28.0, -16.2, -0.35, 0xc41c2b);

  // Yard Trash Bins (Blue & Dark Green, clear of benches and walls)
  function createBin(x: number, z: number, col: number) {
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.46 });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.78, 12), mat);
    b.position.set(x, 0.39, z);
    b.castShadow = true;
    group.add(b);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    lid.position.set(x, 0.76, z);
    group.add(lid);
  }

  createBin(-10.4, 22.25, 0x1d4ed8);
  createBin(-16.5, -21.25, 0x166534);
  createBin(6.3, -17.6, 0x166534);
  createBin(30.35, -14.8, 0x1d4ed8);

  const seatHitboxMesh = buildSeatHitboxMesh(seats, 'boys_bench_seat_hitboxes');
  if (seatHitboxMesh) {
    group.add(seatHitboxMesh);
  }

  scene.add(group);
  return { seats, seatHitboxMesh };
}
