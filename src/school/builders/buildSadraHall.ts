import * as THREE from 'three';
import { buildSeatHitboxMesh } from '../geometryHelpers';
import type { SchoolMaterials } from '../materials';
import { createSadraProjectorScreen, type SadraProjectorScreen } from '../sadraProjectorCanvas';
import { createSadraActorSquad, type SadraActorSquad } from '../sadraVrmLoader';
import type { SchoolTextures } from '../textures';
import type { LightSlotConfig, SeatPoint } from '../types';

export interface SadraBriefingRig {
  projectorScreen: SadraProjectorScreen;
  whiteboardMat: THREE.MeshStandardMaterial;
  projectorBeamMesh: THREE.Mesh;
  projectorBeamMat: THREE.MeshBasicMaterial;
  projectorLensMat: THREE.MeshStandardMaterial;
  warmCoveMat: THREE.MeshStandardMaterial;
  downlightMat: THREE.MeshStandardMaterial;
  deskScreenMat: THREE.MeshStandardMaterial;
  launchConsoleGroup: THREE.Group;
  launchButtonMesh: THREE.Mesh;
  launchButtonMat: THREE.MeshStandardMaterial;
  launchRingMat: THREE.MeshBasicMaterial;
  actorSquad: SadraActorSquad;
  whiteboardTargetPos: [number, number, number];
}

export interface SadraHallResult {
  group: THREE.Group;
  walkableMeshes: THREE.Object3D[];
  lightConfigs: LightSlotConfig[];
  seats: SeatPoint[];
  seatHitboxMesh: THREE.InstancedMesh | null;
  briefingRig: SadraBriefingRig;
}

/**
 * Builds the Executive Sadra Conference Hall (`سالن جلسات صدرا — 2P13`) faithfully matching Photos 097..100:
 * - Warm walnut wood laminate parquet floor (`X: -30.5..-14.5`, `Z: -41.4..-34.4`, Floor `Y = -1.40m`)
 * - Vertical fluted light-beige wall paneling with dark espresso crown & baseboard
 * - Two-tier stepped Knauf drop ceiling with warm golden perimeter cove glow & 4 rows of round LED downlights
 * - Long 11.6m walnut conference table with 16 executive black leather swivel chairs on chrome 5-star bases,
 *   10 black desk monitors, gooseneck conference microphones, water bottles, cups, tissue boxes & laptop
 * - Perimeter chrome-cantilever visitor chairs with walnut side tables along North & South walls
 * - West Head Wall: Iran & Shiraz University standing flags, framed calligraphy board, portraits & Split AC
 * - East Foot Wall: Whiteboard, ceiling projector, wall clock, gold & blue Persian banners, cream credenza + plants
 * - North Clerestory Wall: 3 horizontal basement windows with rolled blinds, 2 Split AC units & dome CCTV cameras
 */
export function buildSadraHall(
  T: SchoolTextures,
  M: SchoolMaterials
): SadraHallResult {
  const group = new THREE.Group();
  group.name = 'zone_sadra_conference_hall';

  const walkableMeshes: THREE.Object3D[] = [];
  const lightConfigs: LightSlotConfig[] = [];
  const seats: SeatPoint[] = [];

  const FLOOR_Y = -1.4;
  const CEIL_Y = 1.22;
  const WALL_H = CEIL_Y - FLOOR_Y; // 2.62m accurate executive hall clear height

  const MIN_X = -30.6;
  const MAX_X = -14.6;
  const MIN_Z = -43.9;
  const MAX_Z = -36.9;
  const ROOM_W = MAX_X - MIN_X; // 16.0m
  const ROOM_D = MAX_Z - MIN_Z; // 7.0m
  const CX = (MIN_X + MAX_X) / 2; // -22.6
  const CZ = (MIN_Z + MAX_Z) / 2; // -40.4

  // =========================================================================
  // 1. CALIBRATED EXECUTIVE CONFERENCE MATERIALS
  // =========================================================================
  const parquetMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.sadraParquetFloor,
    roughness: 0.36,
    metalness: 0.05,
  });

  const espressoMat = new THREE.MeshStandardMaterial({
    color: 0x2d1e17,
    roughness: 0.48,
    metalness: 0.06,
  });

  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0x8d5f3c,
    map: T.sadraParquetFloor,
    roughness: 0.4,
    metalness: 0.06,
  });

  const walnutDarkMat = new THREE.MeshStandardMaterial({
    color: 0x623f25,
    roughness: 0.46,
    metalness: 0.05,
  });

  const blackLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x1d2024,
    roughness: 0.34,
    metalness: 0.1,
  });

  const ceilingWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f5f7,
    roughness: 0.86,
    metalness: 0.0,
  });

  const troughMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.72,
    metalness: 0.05,
  });

  const warmCoveMat = new THREE.MeshStandardMaterial({
    color: 0xffefc2,
    emissive: 0xffd27a,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });

  const downlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xf0f8ff,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });

  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x132238,
    emissiveIntensity: 0.25,
    roughness: 0.14,
    metalness: 0.42,
  });

  const waterBottleMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.62,
    roughness: 0.08,
    metalness: 0.12,
  });

  const indoorLeafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.leafGreen,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.76,
  });

  const addPanelWall = (length: number, x: number, z: number, rotY: number) => {
    const tex = T.basementVerticalPanel.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, length / 2.2), 1);
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(length, WALL_H),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, roughness: 0.56, metalness: 0.03 })
    );
    wall.position.set(x, FLOOR_Y + WALL_H / 2, z);
    wall.rotation.y = rotY;
    group.add(wall);
  };

  // =========================================================================
  // 2. FLOOR, FOUR WALLS (SPLIT CLEANLY AT ENTRANCE DOOR) & STEPPED KNAUF CEILING
  // =========================================================================
  const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.1, 0.1, ROOM_D + 0.1), parquetMat);
  floor.position.set(CX, FLOOR_Y - 0.05, CZ);
  floor.receiveShadow = true;
  group.add(floor);
  walkableMeshes.push(floor);

  // North Clerestory Wall (Z = -41.4, facing South +Z => rotY = 0)
  addPanelWall(ROOM_W, CX, MIN_Z, 0);
  // West Head Wall (X = -30.5, facing East +X => rotY = Math.PI/2)
  addPanelWall(ROOM_D, MIN_X, CZ, Math.PI / 2);
  // East Foot Wall (X = -14.5, facing West -X => rotY = -Math.PI/2)
  addPanelWall(ROOM_D, MAX_X, CZ, -Math.PI / 2);

  // South Corridor Wall (Z = -36.9, facing North -Z => rotY = Math.PI) split around Sadra Doorway (X: -16.90..-15.50)
  addPanelWall(13.7, -23.75, MAX_Z, Math.PI); // X: -30.6..-16.9
  addPanelWall(0.9, -15.05, MAX_Z, Math.PI); // X: -15.5..-14.6
  // Header above entrance door inside Sadra Hall
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.56, 0.08), espressoMat);
  doorHeader.position.set(-16.2, CEIL_Y - 0.28, MAX_Z - 0.03);
  group.add(doorHeader);
  // Subtle ceiling duct soffit box on South wall near entrance (visible in Photos 097 & 098!)
  const soffitBox = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 0.44), ceilingWhiteMat);
  soffitBox.position.set(-18.4, CEIL_Y - 0.18, MAX_Z - 0.22);
  group.add(soffitBox);

  // Physical dual-rocker wall light switch plate on the West (handle) side of the doorway (X = -17.65)
  const switchPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.16, 0.022),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.38, metalness: 0.05 })
  );
  switchPlate.position.set(-17.65, FLOOR_Y + 1.24, MAX_Z - 0.015);
  group.add(switchPlate);
  [-0.032, 0.032].forEach((ox) => {
    const rocker = new THREE.Mesh(
      new THREE.BoxGeometry(0.044, 0.075, 0.018),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42 })
    );
    rocker.position.set(-17.65 + ox, FLOOR_Y + 1.24, MAX_Z - 0.028);
    rocker.rotation.x = 0.16;
    group.add(rocker);
  });

  // Two-Tier Stepped Knauf Gypsum Drop Ceiling (Exact match to Photos 097..100!)
  const outerCeil = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W + 0.1, 0.08, ROOM_D + 0.1), ceilingWhiteMat);
  outerCeil.position.set(CX, CEIL_Y + 0.04, CZ);
  group.add(outerCeil);

  // Recessed cool-gray outer trough border frame (13.4m x 3.8m)
  const troughSlab = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.04, 3.8), troughMat);
  troughSlab.position.set(CX, CEIL_Y - 0.02, CZ);
  group.add(troughSlab);

  // Central Floating White Knauf Ceiling Island (11.2m x 2.15m dropped by 16cm!)
  const centerIsland = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.14, 2.15), ceilingWhiteMat);
  centerIsland.position.set(CX, CEIL_Y - 0.1, CZ);
  group.add(centerIsland);

  // Warm Golden Indirect Cove LED Glow Ring wrapping around the central floating island!
  const coveLongN = new THREE.Mesh(new THREE.BoxGeometry(11.35, 0.05, 0.06), warmCoveMat);
  coveLongN.position.set(CX, CEIL_Y - 0.06, CZ - 1.1);
  group.add(coveLongN);
  const coveLongS = new THREE.Mesh(new THREE.BoxGeometry(11.35, 0.05, 0.06), warmCoveMat);
  coveLongS.position.set(CX, CEIL_Y - 0.06, CZ + 1.1);
  group.add(coveLongS);
  [-1, 1].forEach((side) => {
    const coveEnd = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 2.24), warmCoveMat);
    coveEnd.position.set(CX + side * 5.65, CEIL_Y - 0.06, CZ);
    group.add(coveEnd);
  });

  // 4 Neat Longitudinal Rows of Recessed Round LED Downlights (InstancedMesh = 1 Draw Call!)
  const ledGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.02, 12);
  const outerRowZs = [CZ - 1.56, CZ + 1.56];
  const innerRowZs = [CZ - 0.56, CZ + 0.56];
  const ledPositions: Array<[number, number, number]> = [];
  for (let i = 0; i < 11; i++) {
    const lx = MIN_X + 1.9 + i * 1.22;
    outerRowZs.forEach((lz) => ledPositions.push([lx, CEIL_Y - 0.045, lz]));
  }
  for (let i = 0; i < 9; i++) {
    const lx = MIN_X + 2.8 + i * 1.32;
    innerRowZs.forEach((lz) => ledPositions.push([lx, CEIL_Y - 0.175, lz]));
  }
  const ledInst = new THREE.InstancedMesh(ledGeo, downlightMat, ledPositions.length);
  const dummy = new THREE.Object3D();
  ledPositions.forEach(([x, y, z], idx) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ledInst.setMatrixAt(idx, dummy.matrix);
  });
  ledInst.instanceMatrix.needsUpdate = true;
  group.add(ledInst);

  // =========================================================================
  // 3. LONG EXECUTIVE WALNUT CONFERENCE TABLE + MONITORS, MICS & REFRESHMENTS
  //    X: -28.4..-16.8 (11.6m long!), Z: -39.0..-36.8 (2.2m wide!)
  // =========================================================================
  const TABLE_LEN = 11.6;
  const TABLE_W = 2.2;
  const TABLE_H = 0.76;

  // Two side walnut tabletops flanking a slightly recessed center wiring & monitor console deck (Photos 097 & 098!)
  const tableTopN = new THREE.Mesh(new THREE.BoxGeometry(TABLE_LEN, 0.055, 0.78), walnutMat);
  tableTopN.position.set(CX - 0.1, FLOOR_Y + TABLE_H, CZ - 0.71);
  group.add(tableTopN);

  const tableTopS = new THREE.Mesh(new THREE.BoxGeometry(TABLE_LEN, 0.055, 0.78), walnutMat);
  tableTopS.position.set(CX - 0.1, FLOOR_Y + TABLE_H, CZ + 0.71);
  group.add(tableTopS);

  const tableCenterDeck = new THREE.Mesh(new THREE.BoxGeometry(TABLE_LEN - 0.12, 0.05, 0.66), walnutDarkMat);
  tableCenterDeck.position.set(CX - 0.1, FLOOR_Y + TABLE_H - 0.025, CZ);
  group.add(tableCenterDeck);

  // Solid walnut modesty panels & end legs
  [-TABLE_LEN / 2 + 0.06, TABLE_LEN / 2 - 0.06].forEach((ex) => {
    const endPanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, TABLE_H, TABLE_W - 0.08), walnutDarkMat);
    endPanel.position.set(CX - 0.1 + ex, FLOOR_Y + TABLE_H / 2, CZ);
    group.add(endPanel);
  });
  [-0.52, 0.52].forEach((mz) => {
    const modesty = new THREE.Mesh(new THREE.BoxGeometry(TABLE_LEN - 0.24, TABLE_H - 0.12, 0.045), walnutDarkMat);
    modesty.position.set(CX - 0.1, FLOOR_Y + (TABLE_H - 0.12) / 2 + 0.06, CZ + mz);
    group.add(modesty);
  });

  // Conference Table Equipment: 10 Black Desk Monitors, Gooseneck Microphones, Water Bottles, Tissue Boxes & Cups!
  const micLedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const tissueWoodMat = new THREE.MeshStandardMaterial({ color: 0xa6764c, roughness: 0.55 });
  const cupMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });

  for (let i = 0; i < 5; i++) {
    const mx = MIN_X + 3.3 + i * 2.25;
    [-1, 1].forEach((side) => {
      const mz = CZ + side * 0.24;
      const facing = side === -1 ? Math.PI : 0; // North monitor faces North (-Z), South faces South (+Z)

      // Black conference desktop monitor + stand
      const mon = new THREE.Group();
      mon.position.set(mx, FLOOR_Y + TABLE_H + 0.01, mz);
      mon.rotation.y = facing;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.12), M.darkMetal);
      mon.add(base);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.14, 0.035), M.darkMetal);
      neck.position.set(0, 0.08, -0.02);
      mon.add(neck);
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.27, 0.028), M.darkMetal);
      bezel.position.set(0, 0.23, 0);
      bezel.rotation.x = -0.14;
      mon.add(bezel);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.23), screenMat);
      scr.position.set(0, 0.23, 0.016);
      scr.rotation.x = -0.14;
      mon.add(scr);
      group.add(mon);

      // Gooseneck conference microphone console beside each monitor
      const micX = mx + 0.36;
      const micZ = CZ + side * 0.42;
      const micBase = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.038, 0.15), M.darkMetal);
      micBase.position.set(micX, FLOOR_Y + TABLE_H + 0.04, micZ);
      group.add(micBase);
      const micStem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.34, 6), M.darkMetal);
      micStem.position.set(micX, FLOOR_Y + TABLE_H + 0.2, micZ + side * 0.04);
      micStem.rotation.x = side * 0.26;
      group.add(micStem);
      const micTip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), micLedMat);
      micTip.position.set(micX, FLOOR_Y + TABLE_H + 0.36, micZ + side * 0.085);
      group.add(micTip);

      // Clear mineral water bottle + white cup & saucer
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.19, 8), waterBottleMat);
      bottle.position.set(mx - 0.32, FLOOR_Y + TABLE_H + 0.125, CZ + side * 0.62);
      group.add(bottle);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.024, 8),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
      );
      cap.position.set(mx - 0.32, FLOOR_Y + TABLE_H + 0.23, CZ + side * 0.62);
      group.add(cap);

      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.065, 8), cupMat);
      cup.position.set(mx + 0.56, FLOOR_Y + TABLE_H + 0.06, CZ + side * 0.72);
      group.add(cup);
    });

    // Wooden tissue box centered along the spine every other bay
    if (i % 2 === 0) {
      const tBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.12), tissueWoodMat);
      tBox.position.set(mx + 0.75, FLOOR_Y + TABLE_H + 0.055, CZ);
      group.add(tBox);
    }
  }

  // Sleek black executive laptop on the East-North table corner (Photo 099!)
  const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.018, 0.22), M.darkMetal);
  lapBase.position.set(MAX_X - 3.7, FLOOR_Y + TABLE_H + 0.036, CZ + 0.78);
  lapBase.rotation.y = 0.15;
  group.add(lapBase);

  // =========================================================================
  // 4. EXECUTIVE BLACK LEATHER SWIVEL CHAIRS (16 Seats around Conference Table)
  // =========================================================================
  const addSwivelChair = (
    x: number,
    z: number,
    rotY: number,
    aisleX: number,
    aisleZ: number,
    label = 'صندلی میز جلسات صدرا'
  ) => {
    const ch = new THREE.Group();
    ch.position.set(x, FLOOR_Y, z);
    ch.rotation.y = rotY;

    // 5-star chrome caster base + central gas cylinder
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.38, 8), M.chrome);
    stem.position.y = 0.23;
    ch.add(stem);
    for (let s = 0; s < 5; s++) {
      const ang = (s / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.28), M.chrome);
      spoke.position.set(Math.sin(ang) * 0.13, 0.055, Math.cos(ang) * 0.13);
      spoke.rotation.y = ang;
      ch.add(spoke);
    }

    // Cushioned executive leather seat, high ergonomic backrest & curved armrests
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.48), blackLeatherMat);
    seat.position.set(0, 0.45, 0);
    ch.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.64, 0.085), blackLeatherMat);
    back.position.set(0, 0.8, -0.22);
    back.rotation.x = -0.1;
    ch.add(back);

    [-0.26, 0.26].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.36), M.darkMetal);
      arm.position.set(ax, 0.64, 0.0);
      ch.add(arm);
      const armSup = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.2, 0.035), M.darkMetal);
      armSup.position.set(ax, 0.54, 0.08);
      ch.add(armSup);
    });

    group.add(ch);
    seats.push({
      id: seats.length,
      row: 0,
      col: seats.length,
      side: z < CZ ? 'north' : 'south',
      x,
      y: FLOOR_Y,
      z,
      aisleX,
      aisleZ,
      yaw: rotY + Math.PI,
      label,
      sitEyeHeight: 1.06,
      triggersPortal: false,
      triggersSadraMission: true,
    });
  };

  // 7 Executive Swivel Chairs on North side & 7 on South side of Conference Table
  for (let i = 0; i < 7; i++) {
    const cx = MIN_X + 3.0 + i * 1.62;
    addSwivelChair(cx, CZ - 1.38, 0, cx, CZ - 2.05); // North side facing South (+Z) toward table
    addSwivelChair(cx, CZ + 1.38, Math.PI, cx, CZ + 2.05); // South side facing North (-Z) toward table
  }
  // 2 High-Back Chairperson Seats at West Head End of Table (facing East +X)
  addSwivelChair(MIN_X + 1.45, CZ - 0.48, Math.PI / 2, MIN_X + 0.72, CZ - 0.48, 'صندلی ریاست سالن صدرا');
  addSwivelChair(MIN_X + 1.45, CZ + 0.48, Math.PI / 2, MIN_X + 0.72, CZ + 0.48, 'صندلی ریاست سالن صدرا');

  // =========================================================================
  // 5. PERIMETER VISITOR CHAIRS WITH WALNUT SIDE TABLES (North & South Walls — Photos 097..100!)
  // =========================================================================
  const addVisitorChair = (x: number, z: number, rotY: number, aisleZ: number) => {
    const ch = new THREE.Group();
    ch.position.set(x, FLOOR_Y, z);
    ch.rotation.y = rotY;

    // Chrome cantilever sled base
    [-0.24, 0.24].forEach((lx) => {
      const bot = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.46), M.chrome);
      bot.position.set(lx, 0.02, 0);
      ch.add(bot);
      const frontUp = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.62, 0.025), M.chrome);
      frontUp.position.set(lx, 0.32, 0.22);
      ch.add(frontUp);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.44), M.darkMetal);
      arm.position.set(lx, 0.63, 0.0);
      ch.add(arm);
    });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.46), blackLeatherMat);
    seat.position.set(0, 0.44, 0);
    ch.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.075), blackLeatherMat);
    back.position.set(0, 0.72, -0.22);
    back.rotation.x = -0.12;
    ch.add(back);
    group.add(ch);

    seats.push({
      id: seats.length,
      row: 1,
      col: seats.length,
      side: z < CZ ? 'north' : 'south',
      x,
      y: FLOOR_Y,
      z,
      aisleX: x,
      aisleZ,
      yaw: rotY + Math.PI,
      label: 'صندلی مهمان سالن صدرا',
      sitEyeHeight: 1.04,
      triggersPortal: false,
      triggersSadraMission: true,
    });
  };

  // North Perimeter Row (along Z = MIN_Z + 0.46, facing South +Z)
  for (let i = 0; i < 11; i++) {
    const vx = MIN_X + 1.9 + i * 1.18;
    addVisitorChair(vx, MIN_Z + 0.46, 0, CZ - 2.05);
    if (i % 2 === 1 && i < 10) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.38), walnutMat);
      st.position.set(vx + 0.59, FLOOR_Y + 0.22, MIN_Z + 0.44);
      group.add(st);
    }
  }
  // South Perimeter Row (along Z = MAX_Z - 0.46, stopping cleanly West of the entrance door at X = -16.9!)
  for (let i = 0; i < 9; i++) {
    const vx = MIN_X + 1.9 + i * 1.24;
    addVisitorChair(vx, MAX_Z - 0.46, Math.PI, CZ + 2.05);
    if (i % 2 === 1 && i < 8) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.38), walnutMat);
      st.position.set(vx + 0.62, FLOOR_Y + 0.22, MAX_Z - 0.44);
      group.add(st);
    }
  }

  // =========================================================================
  // 6. WEST HEAD WALL: IRAN & UNIVERSITY FLAGS, CALLIGRAPHY BOARD, PORTRAIT & SPLIT AC (Photos 097 & 098!)
  // =========================================================================
  const addStandingFlag = (x: number, z: number, tex: THREE.CanvasTexture, yaw: number) => {
    const fg = new THREE.Group();
    fg.position.set(x, FLOOR_Y, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.07, 14), M.gold);
    base.position.y = 0.035;
    fg.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 2.25, 10), M.chrome);
    pole.position.y = 1.14;
    fg.add(pole);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 10), M.gold);
    finial.position.y = 2.31;
    fg.add(finial);
    const cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 1.18),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex,
        side: THREE.DoubleSide,
        roughness: 0.72,
      })
    );
    cloth.position.set(0.18, 1.56, 0.18);
    cloth.rotation.y = yaw;
    cloth.rotation.z = -0.14;
    fg.add(cloth);
    group.add(fg);
  };

  // Iran Flag on South-West corner & White University Flag on North-West corner (matching Photos 097 & 098!)
  addStandingFlag(MIN_X + 0.42, CZ + 2.15, T.iranFlag, 0.6);
  addStandingFlag(MIN_X + 0.42, CZ - 2.15, T.uniFlag, -0.6);

  // Centered Framed Persian Calligraphy Board on West Head Wall
  const headCallig = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 0.94),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.sadraCalligraphyBoard, roughness: 0.44 })
  );
  headCallig.rotation.y = Math.PI / 2;
  headCallig.position.set(MIN_X + 0.04, FLOOR_Y + 1.54, CZ);
  group.add(headCallig);

  // Official Leadership Portrait high on West Head Wall + Split AC centered above Calligraphy Board
  const headPortrait = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.sadraLeadersPortrait, roughness: 0.46 })
  );
  headPortrait.rotation.y = Math.PI / 2;
  headPortrait.position.set(MIN_X + 0.04, FLOOR_Y + 2.16, CZ - 1.55);
  group.add(headPortrait);

  const headAc = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 1.1), M.whiteMetal);
  headAc.position.set(MIN_X + 0.11, FLOOR_Y + 2.18, CZ);
  group.add(headAc);

  // =========================================================================
  // 7. EAST FOOT WALL: DYNAMIC PROJECTOR WHITEBOARD, VOLUMETRIC BEAM, CLOCK, BANNERS & CREDENZA
  // =========================================================================
  const projectorScreen = createSadraProjectorScreen();
  const whiteboardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: projectorScreen.texture,
    emissive: 0xffffff,
    emissiveMap: projectorScreen.texture,
    emissiveIntensity: 0.06,
    roughness: 0.22,
    metalness: 0.04,
  });

  // Large Framed Tactical Whiteboard centered on East Wall
  const wbFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.32, 2.58), M.chrome);
  wbFrame.position.set(MAX_X - 0.03, FLOOR_Y + 1.46, CZ + 0.15);
  group.add(wbFrame);
  const wbSurface = new THREE.Mesh(new THREE.PlaneGeometry(2.46, 1.22), whiteboardMat);
  wbSurface.rotation.y = -Math.PI / 2;
  wbSurface.position.set(MAX_X - 0.062, FLOOR_Y + 1.46, CZ + 0.15);
  group.add(wbSurface);

  // Ceiling-Mounted White Short-Throw Projector + Glowing Lens + Volumetric Cyan/Amber Light Cone
  const projMount = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8), M.whiteMetal);
  projMount.position.set(MAX_X - 0.65, CEIL_Y - 0.11, CZ + 0.15);
  group.add(projMount);
  const projBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.34), M.whiteMetal);
  projBody.position.set(MAX_X - 0.65, CEIL_Y - 0.24, CZ + 0.15);
  group.add(projBody);
  const projectorLensMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.2,
    roughness: 0.15,
  });
  const projLens = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.04, 12), projectorLensMat);
  projLens.rotation.z = Math.PI / 2;
  projLens.position.set(MAX_X - 0.5, CEIL_Y - 0.24, CZ + 0.15);
  group.add(projLens);

  // Volumetric Projector Light Cone shining from ceiling projector straight onto the East Whiteboard
  const projectorBeamMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamGeo = new THREE.ConeGeometry(0.95, 1.32, 4, 1, true);
  beamGeo.rotateY(Math.PI / 4);
  const projectorBeamMesh = new THREE.Mesh(beamGeo, projectorBeamMat);
  projectorBeamMesh.position.set(MAX_X - 0.34, FLOOR_Y + 1.88, CZ + 0.15);
  projectorBeamMesh.rotation.z = -0.52;
  projectorBeamMesh.scale.set(0.55, 0.95, 1.12);
  projectorBeamMesh.visible = false;
  group.add(projectorBeamMesh);

  // Round Wall Clock neatly above-left of Whiteboard (clear of projector beam & board frame!)
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.045, 22), M.whiteMetal);
  clockRim.rotation.z = Math.PI / 2;
  clockRim.position.set(MAX_X - 0.04, FLOOR_Y + 2.46, CZ - 1.38);
  group.add(clockRim);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.155, 22),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.wallClock, roughness: 0.3 })
  );
  clockFace.rotation.y = -Math.PI / 2;
  clockFace.position.set(MAX_X - 0.068, FLOOR_Y + 2.46, CZ - 1.38);
  group.add(clockFace);

  const goldBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56, 0.88),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.sadraGoldBanner, roughness: 0.44 })
  );
  goldBanner.rotation.y = -Math.PI / 2;
  goldBanner.position.set(MAX_X - 0.04, FLOOR_Y + 1.92, CZ - 2.05);
  group.add(goldBanner);

  const blueBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 0.86),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.sadraBlueBanner, roughness: 0.44 })
  );
  blueBanner.rotation.y = -Math.PI / 2;
  blueBanner.position.set(MAX_X - 0.04, FLOOR_Y + 1.92, CZ + 2.18);
  group.add(blueBanner);

  // Low Cream Double-Door Storage Credenza Cabinet + 2 Potted Plants (North-East corner, Photos 099 & 100!)
  const credenza = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.92, 1.56),
    new THREE.MeshStandardMaterial({ color: 0xeae2d2, roughness: 0.52 })
  );
  credenza.position.set(MAX_X - 0.25, FLOOR_Y + 0.46, CZ - 2.35);
  group.add(credenza);
  [-2.05, -2.65].forEach((pz) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 10), M.whiteMetal);
    pot.position.set(MAX_X - 0.25, FLOOR_Y + 1.01, CZ + pz);
    group.add(pot);
    for (let c = 0; c < 2; c++) {
      const lf = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.38), indoorLeafMat);
      lf.position.set(MAX_X - 0.25, FLOOR_Y + 1.24, CZ + pz);
      lf.rotation.y = c * (Math.PI / 2) + 0.3;
      group.add(lf);
    }
  });

  // =========================================================================
  // 8. NORTH CLERESTORY BASEMENT WINDOWS, BLINDS, 2 SPLIT ACs & DOME CAMERAS (Photos 097..100!)
  // =========================================================================
  const clerestoryGlassMat = new THREE.MeshStandardMaterial({
    color: 0x1b2838,
    emissive: 0x1d3147,
    emissiveIntensity: 0.24,
    roughness: 0.32,
    metalness: 0.18,
  });
  const blindMat = new THREE.MeshStandardMaterial({ color: 0xc2b59f, roughness: 0.72 });

  [MIN_X + 2.9, MIN_X + 7.5, MIN_X + 12.9].forEach((wx) => {
    const wWidth = 2.65;
    const wHeight = 0.72;
    const wy = FLOOR_Y + 1.88;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(wWidth + 0.14, wHeight + 0.12, 0.08), espressoMat);
    frame.position.set(wx, wy, MIN_Z + 0.04);
    group.add(frame);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(wWidth, wHeight), clerestoryGlassMat);
    glass.position.set(wx, wy, MIN_Z + 0.085);
    group.add(glass);
    // Silver horizontal aluminum sliding mullions
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.045, wHeight, 0.04), M.chrome);
    mullion.position.set(wx, wy, MIN_Z + 0.095);
    group.add(mullion);
    // Rolled-up beige roller blind pelmet above each clerestory window
    const blind = new THREE.Mesh(new THREE.BoxGeometry(wWidth + 0.16, 0.16, 0.12), blindMat);
    blind.position.set(wx, wy + wHeight / 2 + 0.09, MIN_Z + 0.09);
    group.add(blind);
  });

  // 2 Wall-Mounted White Split AC Units on North Wall between clerestory windows
  [MIN_X + 10.2, MIN_X + 14.85].forEach((acx) => {
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.26, 0.22), M.whiteMetal);
    ac.position.set(acx, FLOOR_Y + 2.16, MIN_Z + 0.12);
    group.add(ac);
  });

  // White dome CCTV cameras mounted neatly in opposite corners
  [
    [MAX_X - 0.6, MIN_Z + 0.24],
    [MIN_X + 0.6, MAX_Z - 0.24],
  ].forEach(([cx, cz]) => {
    const cam = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), M.whiteMetal);
    cam.position.set(cx, CEIL_Y - 0.12, cz);
    group.add(cam);
  });

  // Single instanced hitbox mesh covering all 36 sit-able executive & visitor chairs
  const seatHitboxMesh = buildSeatHitboxMesh(seats, 'sadra_seat_hitboxes');
  if (seatHitboxMesh) {
    group.add(seatHitboxMesh);
  }

  // =========================================================================
  // 9. 3D TACTICAL RED MISSILE LAUNCH CONSOLE (Appears on Desk in front of Player!) & 5-AGENT VRM SQUAD
  // =========================================================================
  const launchConsoleGroup = new THREE.Group();
  launchConsoleGroup.name = 'sadra_missile_launch_console';
  launchConsoleGroup.position.set(CX, FLOOR_Y + TABLE_H + 0.03, CZ);
  launchConsoleGroup.visible = false;

  const consoleBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.08, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.62 })
  );
  consoleBase.position.y = 0.04;
  launchConsoleGroup.add(consoleBase);

  const hazardTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.022, 0.36),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    })
  );
  hazardTrim.position.y = 0.015;
  launchConsoleGroup.add(hazardTrim);

  const buttonCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.128, 0.04, 24), M.chrome);
  buttonCollar.position.set(0, 0.095, 0);
  launchConsoleGroup.add(buttonCollar);

  const launchButtonMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.15,
  });
  const launchButtonMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.092, 0.096, 0.065, 24),
    launchButtonMat
  );
  launchButtonMesh.name = 'sadra_red_launch_button';
  launchButtonMesh.position.set(0, 0.135, 0);
  launchConsoleGroup.add(launchButtonMesh);

  const launchRingMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const launchRing = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.19, 28), launchRingMat);
  launchRing.rotation.x = -Math.PI / 2;
  launchRing.position.set(0, 0.09, 0);
  launchConsoleGroup.add(launchRing);
  group.add(launchConsoleGroup);

  const actorSquad = createSadraActorSquad(group);

  // =========================================================================
  // 10. BALANCED UNSHADOWED EXECUTIVE CONFERENCE LIGHTING (4 Crisp Warm-Neutral Pooled Slots)
  // =========================================================================
  [MIN_X + 2.3, MIN_X + 6.1, MIN_X + 9.9, MIN_X + 13.7].forEach((lx) => {
    lightConfigs.push({
      x: lx,
      y: CEIL_Y - 0.3,
      z: CZ,
      color: 0xfff9f0,
      intensity: 1.52,
      distance: 14.0,
      decay: 1.35,
    });
  });

  const briefingRig: SadraBriefingRig = {
    projectorScreen,
    whiteboardMat,
    projectorBeamMesh,
    projectorBeamMat,
    projectorLensMat,
    warmCoveMat,
    downlightMat,
    deskScreenMat: screenMat,
    launchConsoleGroup,
    launchButtonMesh,
    launchButtonMat,
    launchRingMat,
    actorSquad,
    whiteboardTargetPos: [MAX_X - 0.08, FLOOR_Y + 1.46, CZ + 0.15],
  };

  return { group, walkableMeshes, lightConfigs, seats, seatHitboxMesh, briefingRig };
}
