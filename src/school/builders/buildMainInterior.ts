import * as THREE from 'three';
import { buildSeatHitboxMesh, createRailSegment } from '../geometryHelpers';
import type { SchoolMaterials } from '../materials';
import type { SchoolTextures } from '../textures';

import type { LightSlotConfig, SeatPoint } from '../types';
import type { EntranceDoorRig } from './buildMainBuildings';

export interface MainInteriorResult {
  group: THREE.Group;
  exteriorShell: THREE.Group;
  avicennaDoorPortalGroup: THREE.Group;
  walkableMeshes: THREE.Object3D[];
  avicennaDoors: EntranceDoorRig;
  avicennaLockSign: THREE.Mesh;
  lightConfigs: LightSlotConfig[];
  seats: SeatPoint[];
  seatHitboxMesh: THREE.InstancedMesh | null;
}

/**
 * Builds the complete walkable ground-floor Main Interior Lobby (`سالن ورودی`),
 * West & East side corridor entrances, vitrines, banners, reception,
 * animated Avicenna Hall double-leaf acoustic door (`دم در سالن ابن سینا`),
 * and the Symmetrical Grand Staircase + Illuminated Aquarium (view-only, blocked from climbing).
 */
export function buildMainInterior(
  scene: THREE.Scene,
  T: SchoolTextures,
  M: SchoolMaterials
): MainInteriorResult {
  const group = new THREE.Group();
  group.name = 'main_interior_lobby';
  const exteriorShell = new THREE.Group();
  exteriorShell.name = 'main_interior_exterior_shell';
  const walkableMeshes: THREE.Object3D[] = [];
  const lightConfigs: LightSlotConfig[] = [];
  const seats: SeatPoint[] = [];

  const FLOOR_Y = 1.4;
  const DADO_H = 1.25; // Y: 1.40 -> 2.65
  const UPPER_H = 2.1; // Y: 2.65 -> 4.75
  const CORNICE_H = 0.2; // Y: 4.75 -> 4.95
  const CEIL_Y = FLOOR_Y + DADO_H + UPPER_H + CORNICE_H; // 4.95

  // =========================================================================
  // 1. SHARED INTERIOR MATERIALS (Calibrated PBR roughness & contrast)
  // =========================================================================
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.lobbyFloorTile,
    bumpMap: T.lobbyFloorBump,
    bumpScale: 0.014,
    roughness: 0.42,
    metalness: 0.05,
  });

  const corrFloorTex = T.lobbyFloorTile.clone();
  corrFloorTex.needsUpdate = true;
  corrFloorTex.repeat.set(1.2, 1.1);
  const corrFloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: corrFloorTex,
    roughness: 0.44,
    metalness: 0.04,
  });

  const woodDadoMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.woodDado,
    roughness: 0.52,
    metalness: 0.04,
  });
  const woodTrimMat = new THREE.MeshStandardMaterial({
    color: 0x4f2c19,
    roughness: 0.48,
    metalness: 0.05,
  });
  const whitePanelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.whiteWallPanel,
    roughness: 0.62,
    metalness: 0.02,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0xf4f5f6,
    roughness: 0.88,
    metalness: 0.0,
  });
  const stairTurfMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.stairTurf,
    roughness: 0.94,
    metalness: 0.0,
  });
  const stoneRiserMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.travertineRiser,
    roughness: 0.66,
    metalness: 0.02,
  });
  const corrWallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.corridorTile,
    roughness: 0.45,
    metalness: 0.05,
  });
  const ledFixtureMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xf8fbff,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const vitrineBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d5ca8,
    roughness: 0.36,
    metalness: 0.28,
  });
  const vitrineGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdff2ff,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    roughness: 0.1,
    metalness: 0.15,
  });
  const whiteRailMat = new THREE.MeshStandardMaterial({
    color: 0xd5dce3,
    roughness: 0.24,
    metalness: 0.46,
  });

  // =========================================================================
  // 2. EXTERIOR REAR BRICK SHELL (Matches STRUCTURAL_BOXES cleanly for Aerial View!)
  // =========================================================================
  const addExtWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.brick);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    exteriorShell.add(m);
  };
  // North rear brick wall (Z: -43.0..-42.55)
  addExtWall(9.4, 9.2, 0.45, -1.5, 4.6, -42.775);
  // West exterior rear wall (X: -6.2..-5.8, Z: -42.55..-28.2) split around West corridor opening (Z: -36.4..-33.6, Y: 1.4..4.4)
  addExtWall(0.4, 9.2, 5.4, -6.0, 4.6, -30.9); // Z: -33.6..-28.2
  addExtWall(0.4, 9.2, 6.15, -6.0, 4.6, -39.475); // Z: -42.55..-36.4
  addExtWall(0.4, 1.4, 2.8, -6.0, 0.7, -35.0); // below west corridor
  addExtWall(0.4, 4.8, 2.8, -6.0, 6.8, -35.0); // above west corridor
  // East exterior rear wall (X: +2.8..+3.2, Z: -42.55..-28.2) split cleanly around BOTH
  // East Corridor (Z: -30.5..-28.3, Y: 1.4..4.4) AND Avicenna Hall Doorway (Z: -36.50..-34.70, Y: 1.4..3.66)!
  addExtWall(0.4, 9.2, 6.05, 3.0, 4.6, -39.525); // North of Avicenna Door: Z: -42.55..-36.50
  addExtWall(0.4, 9.2, 4.2, 3.0, 4.6, -32.6); // Between Avicenna Door & East Corridor: Z: -34.70..-30.50
  addExtWall(0.4, 1.4, 1.8, 3.0, 0.7, -35.6); // Below Avicenna Door
  addExtWall(0.4, 5.54, 1.8, 3.0, 6.43, -35.6); // Above Avicenna Door (Y: 3.66..9.2)
  addExtWall(0.4, 1.4, 2.3, 3.0, 0.7, -29.35); // Below East corridor
  addExtWall(0.4, 4.8, 2.3, 3.0, 6.8, -29.35); // Above East corridor
  // North Hall Roof & Fascia (Y: 8.8..9.2)
  const northHallRoof = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.45, 14.8), M.fascia);
  northHallRoof.position.set(-1.5, 8.975, -35.6);
  exteriorShell.add(northHallRoof);

  // Exterior enclosures for East & West Side Corridor Wings (hollow shells matching STRUCTURAL_BOXES)
  // East Corridor Wing (X: 3.2..10.4, Z: -30.7..-28.2, H: 5.2)
  addExtWall(7.2, 5.2, 0.25, 6.8, 2.6, -30.575); // North wall
  addExtWall(7.2, 5.2, 0.25, 6.8, 2.6, -28.325); // South wall
  addExtWall(0.5, 5.2, 2.5, 10.15, 2.6, -29.45); // East end wall
  const eastWingRoof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.38, 2.5), M.fascia);
  eastWingRoof.position.set(6.8, 5.01, -29.45);
  exteriorShell.add(eastWingRoof);

  // West Corridor Wing (X: -10.5..-6.2, Z: -37.0..-33.0, H: 5.2)
  addExtWall(4.3, 5.2, 0.45, -8.35, 2.6, -36.775); // North wall
  addExtWall(4.3, 5.2, 0.45, -8.35, 2.6, -33.225); // South wall
  addExtWall(0.5, 5.2, 4.0, -10.25, 2.6, -35.0); // West end wall
  const westWingRoof = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.38, 4.0), M.fascia);
  westWingRoof.position.set(-8.35, 5.01, -35.0);
  exteriorShell.add(westWingRoof);
  scene.add(exteriorShell);

  // =========================================================================
  // 3. MAIN LOBBY FLOOR, GUIDE STRIPE, CEILING & INTERIOR LIGHTING
  // =========================================================================
  const lobbyFloor = new THREE.Mesh(new THREE.BoxGeometry(8.62, 0.08, 16.65), floorMat);
  lobbyFloor.position.set(-1.5, FLOOR_Y - 0.04, -28.9);
  lobbyFloor.receiveShadow = true;
  group.add(lobbyFloor);
  walkableMeshes.push(lobbyFloor);

  // Dark-green linear floor guide stripe + red directional markers leading from entrance to Grand Stairs
  const guideMat = new THREE.MeshStandardMaterial({
    color: 0x166534,
    roughness: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const guideStripe = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 16.1), guideMat);
  guideStripe.rotation.x = -Math.PI / 2;
  guideStripe.position.set(-0.72, FLOOR_Y + 0.008, -28.95);
  group.add(guideStripe);

  const redMarkMat = new THREE.MeshStandardMaterial({
    color: 0xc81e1e,
    roughness: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  for (let mz = -22.2; mz >= -36.4; mz -= 2.35) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.32), redMarkMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(-0.56, FLOOR_Y + 0.01, mz);
    group.add(dash);
  }

  // Lobby Ceiling (Y = 4.95, Z: -37.2..-20.6)
  const lobbyCeiling = new THREE.Mesh(new THREE.BoxGeometry(8.64, 0.1, 16.65), ceilingMat);
  lobbyCeiling.position.set(-1.5, CEIL_Y + 0.05, -28.9);
  group.add(lobbyCeiling);

  // Linear White LED Fluorescent Ceiling Fixtures (2 neat longitudinal rows)
  [-3.45, 0.45].forEach((lx) => {
    [-22.6, -26.2, -29.8, -33.4, -36.2].forEach((lz) => {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 1.35), M.whiteMetal);
      housing.position.set(lx, CEIL_Y - 0.02, lz);
      group.add(housing);
      const tube = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 1.26), ledFixtureMat);
      tube.position.set(lx, CEIL_Y - 0.045, lz);
      group.add(tube);
    });
  });

  // 3 Balanced Unshadowed Interior Light Configs (driven by zero-recompile pooled PointLight rig!)
  lightConfigs.push(
    { x: -1.5, y: 4.55, z: -24.5, color: 0xfff8ee, intensity: 1.15, distance: 18, decay: 1.35 },
    { x: -1.5, y: 4.55, z: -34.0, color: 0xf6fbff, intensity: 1.18, distance: 19, decay: 1.35 },
    { x: -1.5, y: 5.75, z: -40.2, color: 0xd9ecff, intensity: 0.88, distance: 16, decay: 1.4 }
  );

  // =========================================================================
  // 4. INTERIOR PANELED WALL SEGMENTS (Wood Dado + White PVC Upper + Brown Cornice)
  // =========================================================================
  const addPaneledWall = (
    length: number,
    cx: number,
    cz: number,
    rotY: number,
    texRepeatOverride?: number
  ) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(cx, FLOOR_Y, cz);
    wGroup.rotation.y = rotY;

    const rep = texRepeatOverride ?? Math.max(1, length / 2.2);
    const dTex = T.woodDado.clone();
    dTex.needsUpdate = true;
    dTex.repeat.set(rep, 1);
    const uTex = T.whiteWallPanel.clone();
    uTex.needsUpdate = true;
    uTex.repeat.set(rep, 1);

    // Baseboard plinth
    const base = new THREE.Mesh(new THREE.BoxGeometry(length, 0.09, 0.03), M.stoneCurb);
    base.position.set(0, 0.045, 0.015);
    wGroup.add(base);

    // Lower dark-brown wood wainscoting
    const dado = new THREE.Mesh(
      new THREE.PlaneGeometry(length, DADO_H),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: dTex, roughness: 0.52, metalness: 0.04 })
    );
    dado.position.set(0, DADO_H / 2, 0.02);
    wGroup.add(dado);

    // Wood cap rail molding separating dado from upper PVC
    const capRail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.055, 0.045), woodTrimMat);
    capRail.position.set(0, DADO_H, 0.028);
    wGroup.add(capRail);

    // Upper off-white fluted PVC paneling
    const upper = new THREE.Mesh(
      new THREE.PlaneGeometry(length, UPPER_H),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: uTex, roughness: 0.62, metalness: 0.02 })
    );
    upper.position.set(0, DADO_H + UPPER_H / 2, 0.02);
    wGroup.add(upper);

    // Dark-brown stepped ceiling cornice
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(length, CORNICE_H, 0.08), woodTrimMat);
    cornice.position.set(0, DADO_H + UPPER_H + CORNICE_H / 2, 0.04);
    wGroup.add(cornice);

    group.add(wGroup);
  };

  // West Wall (X = -5.79, facing East +X => rotY = +Math.PI/2):
  //   South-to-West-Corridor: Z: -20.95..-33.6 (length 12.65m, center Z = -27.275)
  addPaneledWall(12.65, -5.79, -27.275, Math.PI / 2);
  //   North of West Corridor to Stairwell: Z: -36.4..-37.2 (length 0.8m, center Z = -36.8)
  addPaneledWall(0.8, -5.79, -36.8, Math.PI / 2, 0.5);

  // East Wall (X = +2.79, facing West -X => rotY = -Math.PI/2):
  //   South-to-East-Corridor: Z: -20.95..-28.3 (length 7.35m, center Z = -24.625)
  addPaneledWall(7.35, 2.79, -24.625, -Math.PI / 2);
  //   North of East Corridor to Avicenna Hall Door South Jamb: Z: -30.50..-34.70 (length 4.20m, center Z = -32.60)
  addPaneledWall(4.2, 2.79, -32.6, -Math.PI / 2);
  //   North of Avicenna Hall Door North Jamb to Stairwell: Z: -36.50..-37.20 (length 0.70m, center Z = -36.85)
  addPaneledWall(0.7, 2.79, -36.85, -Math.PI / 2, 0.4);
  //   Upper White PVC Wall Header & Cornice cleanly ABOVE Avicenna Hall Door (Z: -34.70..-36.50, Y: 3.66..4.95)
  const avHeaderTex = T.whiteWallPanel.clone();
  avHeaderTex.needsUpdate = true;
  avHeaderTex.repeat.set(0.95, 0.56);
  const avWallHeader = new THREE.Mesh(
    new THREE.PlaneGeometry(1.84, 1.12),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: avHeaderTex, roughness: 0.62, metalness: 0.02 })
  );
  avWallHeader.rotation.y = -Math.PI / 2;
  avWallHeader.position.set(2.77, FLOOR_Y + 2.26 + 0.56, -35.6);
  group.add(avWallHeader);
  const avWallCornice = new THREE.Mesh(new THREE.BoxGeometry(1.86, CORNICE_H, 0.08), woodTrimMat);
  avWallCornice.rotation.y = -Math.PI / 2;
  avWallCornice.position.set(2.75, FLOOR_Y + DADO_H + UPPER_H + CORNICE_H / 2, -35.6);
  group.add(avWallCornice);

  // Interior South Wall Piers flanking the Entrance Doorway (Z = -20.96, facing North -Z => rotY = Math.PI)
  addPaneledWall(2.25, -4.675, -20.96, Math.PI, 1.2);
  addPaneledWall(2.25, 1.675, -20.96, Math.PI, 1.2);
  // Interior lintel strip above entrance doors
  const intLintel = new THREE.Mesh(new THREE.BoxGeometry(4.14, 0.42, 0.05), woodTrimMat);
  intLintel.position.set(-1.5, 4.74, -20.96);
  group.add(intLintel);

  // =========================================================================
  // 5. CEILING IRANIAN FLAG PENNANT BUNTING (3 Draped Lines near Entrance)
  // =========================================================================
  const pennantMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.iranPennant,
    transparent: true,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.72,
  });
  const pennantGeo = new THREE.PlaneGeometry(0.28, 0.34);
  [-22.6, -25.1, -27.6].forEach((bz) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const px = -5.65 + t * 8.3;
      const py = 4.62 - Math.sin(t * Math.PI) * 0.42;
      pts.push(new THREE.Vector3(px, py, bz));
      if (i > 0 && i < 14) {
        const flag = new THREE.Mesh(pennantGeo, pennantMat);
        flag.position.set(px, py - 0.17, bz);
        group.add(flag);
      }
    }
    group.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0xe2e8f0 })
      )
    );
  });

  // =========================================================================
  // 6. WEST WALL FIXTURES: READING STATION, 3 BLUE GLASS VITRINES, TV & RADIATOR
  // =========================================================================
  // 6a. "ایستگاه مطالعه" Reading Station & Dark Wood Cabinet (Z = -21.85)
  const rsGroup = new THREE.Group();
  rsGroup.position.set(-5.42, FLOOR_Y, -21.9);
  const rsBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.05, 1.15), woodTrimMat);
  rsBase.position.y = 0.525;
  rsGroup.add(rsBase);
  const rsBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 1.25, 1.12),
    new THREE.MeshStandardMaterial({ color: 0xf4ead8, roughness: 0.75 })
  );
  rsBack.position.set(-0.24, 1.65, 0);
  rsGroup.add(rsBack);
  // 3 bookshelves stocked with colorful books
  const bookCols = [0x1d4ed8, 0xdc2626, 0x15803d, 0xd97706, 0x7c3aed, 0x0284c7];
  [1.25, 1.58, 1.92].forEach((sy, sIdx) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 1.08), woodTrimMat);
    shelf.position.set(-0.08, sy, 0);
    rsGroup.add(shelf);
    for (let b = 0; b < 7; b++) {
      const bk = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.21 + ((b + sIdx) % 3) * 0.02, 0.09),
        new THREE.MeshStandardMaterial({ color: bookCols[(b + sIdx * 2) % bookCols.length], roughness: 0.7 })
      );
      bk.position.set(-0.08, sy + 0.125, -0.4 + b * 0.13);
      rsGroup.add(bk);
    }
  });
  const rsHeader = new THREE.Mesh(
    new THREE.PlaneGeometry(1.14, 0.34),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.readingStationSign, roughness: 0.5 })
  );
  rsHeader.rotation.y = Math.PI / 2;
  rsHeader.position.set(0.08, 2.38, 0);
  rsGroup.add(rsHeader);
  group.add(rsGroup);

  // 6b. Three Blue-Framed Glass Display Vitrines (Books, Yellow/Black Soccer Balls, Golden Trophies!)
  const vitrineZs = [-23.75, -25.65, -27.55];
  vitrineZs.forEach((vz, vIdx) => {
    const vg = new THREE.Group();
    vg.position.set(-5.42, FLOOR_Y, vz);
    const vw = 1.65;
    const vh = 2.08;
    const vd = 0.54;

    // Base plinth
    const vBase = new THREE.Mesh(new THREE.BoxGeometry(vd, 0.34, vw), vitrineBlueMat);
    vBase.position.y = 0.17;
    vg.add(vBase);

    // Back cream interior panel
    const vBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, vh - 0.34, vw - 0.06),
      new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.72 })
    );
    vBack.position.set(-vd / 2 + 0.03, 0.34 + (vh - 0.34) / 2, 0);
    vg.add(vBack);

    // Blue frame top & vertical posts
    const vTop = new THREE.Mesh(new THREE.BoxGeometry(vd, 0.07, vw), vitrineBlueMat);
    vTop.position.y = vh - 0.035;
    vg.add(vTop);
    [-vw / 2 + 0.03, vw / 2 - 0.03].forEach((pz) => {
      const postF = new THREE.Mesh(new THREE.BoxGeometry(0.05, vh, 0.05), vitrineBlueMat);
      postF.position.set(vd / 2 - 0.025, vh / 2, pz);
      vg.add(postF);
      const postB = new THREE.Mesh(new THREE.BoxGeometry(0.05, vh, 0.05), vitrineBlueMat);
      postB.position.set(-vd / 2 + 0.025, vh / 2, pz);
      vg.add(postB);
    });

    // 3 internal shelves & authentic displayed school items!
    [0.78, 1.24, 1.68].forEach((sy, sIdx) => {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(vd - 0.08, 0.025, vw - 0.1), M.whiteMetal);
      sh.position.y = sy;
      vg.add(sh);

      if (vIdx === 0) {
        // Vitrine 1: Academic books, folders & prize boxes
        for (let i = 0; i < 6; i++) {
          const item = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.24, 0.14),
            new THREE.MeshStandardMaterial({ color: bookCols[(i + sIdx) % bookCols.length], roughness: 0.55 })
          );
          item.position.set(0, sy + 0.135, -0.58 + i * 0.23);
          vg.add(item);
        }
      } else if (vIdx === 1) {
        // Vitrine 2: Yellow/black soccer balls & sports prizes
        for (let i = 0; i < 4; i++) {
          const ball = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 10, 10),
            new THREE.MeshStandardMaterial({
              color: (i + sIdx) % 2 === 0 ? 0xfacc15 : 0xf8fafc,
              roughness: 0.42,
            })
          );
          ball.position.set(0.02, sy + 0.125, -0.52 + i * 0.35);
          vg.add(ball);
        }
      } else {
        // Vitrine 3: Gleaming Golden Championship Trophies & Cups!
        for (let i = 0; i < 4; i++) {
          const tz = -0.52 + i * 0.35;
          const tBase = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.1), M.darkMetal);
          tBase.position.set(0, sy + 0.04, tz);
          vg.add(tBase);
          const tStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.11, 8), M.gold);
          tStem.position.set(0, sy + 0.12, tz);
          vg.add(tStem);
          const tCup = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.032, 0.12, 10), M.gold);
          tCup.position.set(0, sy + 0.23, tz);
          vg.add(tCup);
        }
      }
    });

    // Clear glass front & sides (depthWrite: false so trophies/balls stay sharp!)
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(vw - 0.08, vh - 0.42), vitrineGlassMat);
    frontGlass.rotation.y = Math.PI / 2;
    frontGlass.position.set(vd / 2 - 0.01, 0.35 + (vh - 0.42) / 2, 0);
    vg.add(frontGlass);

    group.add(vg);
  });

  // Royal-Blue Student Points Chart Banner above the vitrines ("شیوه کسب امتیاز دانش‌آموزان")
  const pointsSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.92, 2.05),
    [
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.pointsBanner, roughness: 0.45 }),
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
    ]
  );
  pointsSign.position.set(-5.74, FLOOR_Y + 2.66, -24.75);
  group.add(pointsSign);

  // Framed Whiteboard beside points banner
  const wbFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.88, 1.55), M.chrome);
  wbFrame.position.set(-5.74, FLOOR_Y + 2.66, -27.2);
  group.add(wbFrame);
  const wbFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.46, 0.78),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
  );
  wbFace.rotation.y = Math.PI / 2;
  wbFace.position.set(-5.71, FLOOR_Y + 2.66, -27.2);
  group.add(wbFace);

  // 6c. Mid-North West Wall: Panel Radiator, Wall-Mounted Flat-Screen TV & Black AV Cabinet (Z = -29.8..-33.1)
  const addRadiator = (x: number, z: number, faceDir: 1 | -1) => {
    const rad = new THREE.Group();
    rad.position.set(x, FLOOR_Y + 0.52, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.62, 1.25), M.whiteMetal);
    rad.add(body);
    for (let f = -0.54; f <= 0.54; f += 0.12) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.56, 0.04), M.stoneCurb);
      fin.position.set(faceDir * 0.045, 0, f);
      rad.add(fin);
    }
    group.add(rad);
  };
  addRadiator(-5.7, -31.1, 1);

  // Wall-mounted Black Flat-Screen School Info TV (West Wall Z = -31.1)
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.86, 1.48), M.darkMetal);
  tvFrame.position.set(-5.72, FLOOR_Y + 2.24, -31.1);
  group.add(tvFrame);
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.38, 0.76),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x162c4d,
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.4,
    })
  );
  tvScreen.rotation.y = Math.PI / 2;
  tvScreen.position.set(-5.68, FLOOR_Y + 2.24, -31.1);
  group.add(tvScreen);

  // Black Wall-Mounted Network/AV Cabinet (Z = -32.9)
  const avBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 0.54), M.darkMetal);
  avBox.position.set(-5.62, FLOOR_Y + 2.42, -32.95);
  group.add(avBox);

  // =========================================================================
  // 7. EAST WALL FIXTURES: RECEPTION, PLANTS, POSTERS, HONOR ROLL & AVICENNA HALL DOOR!
  // =========================================================================
  // 7a. South-East Reception Office Window with Blinds + Potted Plants + Yellow Bin + Reception Podium Desk
  const offWinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 1.55), M.whiteMetal);
  offWinFrame.position.set(2.74, FLOOR_Y + 2.02, -21.95);
  group.add(offWinFrame);
  const offWinGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.12), M.windowGlass);
  offWinGlass.rotation.y = -Math.PI / 2;
  offWinGlass.position.set(2.69, FLOOR_Y + 2.02, -21.95);
  group.add(offWinGlass);
  // White horizontal Venetian blind slats
  for (let b = 0; b < 8; b++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, 1.4), M.whiteMetal);
    slat.position.set(2.68, FLOOR_Y + 2.48 - b * 0.11, -21.95);
    group.add(slat);
  }

  // Potted-plant wooden bench + 3 indoor green plants
  const plantStand = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 1.32), woodTrimMat);
  plantStand.position.set(2.5, FLOOR_Y + 0.17, -21.85);
  group.add(plantStand);
  const indoorLeafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.leafGreen,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.78,
  });
  [-21.45, -21.85, -22.25].forEach((pz, i) => {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.09, 0.24, 10),
      new THREE.MeshStandardMaterial({ color: i === 1 ? 0x9a4d2e : 0xf1f5f9, roughness: 0.65 })
    );
    pot.position.set(2.48, FLOOR_Y + 0.46, pz);
    group.add(pot);
    for (let c = 0; c < 2; c++) {
      const foliage = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.42), indoorLeafMat);
      foliage.position.set(2.48, FLOOR_Y + 0.74, pz);
      foliage.rotation.y = c * (Math.PI / 2) + 0.4;
      group.add(foliage);
    }
  });

  // Bright Yellow Plastic Trash Bin (seen in Photo 5866339892688785941)
  const yellowBin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.13, 0.46, 12),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42 })
  );
  yellowBin.position.set(2.42, FLOOR_Y + 0.23, -22.72);
  group.add(yellowBin);

  // Light-Wood Reception Podium Desk (Z = -23.4)
  const deskMat = new THREE.MeshStandardMaterial({ color: 0xb98a58, roughness: 0.56 });
  const deskBody = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.88, 1.05), deskMat);
  deskBody.position.set(2.38, FLOOR_Y + 0.44, -23.42);
  group.add(deskBody);
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.05, 1.14), woodTrimMat);
  deskTop.position.set(2.36, FLOOR_Y + 0.905, -23.42);
  group.add(deskTop);

  // 7b. South-Mid East Wall: Recessed Radiator + 5 Framed Educational Posters
  addRadiator(2.7, -26.15, -1);
  const posterTints = [0xffffff, 0xfef3c7, 0xe0f2fe, 0xfce7f3, 0xecfdf5];
  for (let p = 0; p < 5; p++) {
    const pz = -24.55 - p * 0.76;
    const pFrame = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.76, 0.58), woodTrimMat);
    pFrame.position.set(2.74, FLOOR_Y + 2.25, pz);
    group.add(pFrame);
    const pArt = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.68),
      new THREE.MeshStandardMaterial({
        color: posterTints[p % posterTints.length],
        map: T.posterGallery,
        roughness: 0.55,
      })
    );
    pArt.rotation.y = -Math.PI / 2;
    pArt.position.set(2.72, FLOOR_Y + 2.25, pz);
    group.add(pArt);
  }

  // 7c. North-Mid East Wall: Large Honor Roll Student Portrait Banner (Z = -32.65)
  const honorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.38, 2.72), M.darkMetal);
  honorFrame.position.set(2.74, FLOOR_Y + 2.22, -32.65);
  group.add(honorFrame);
  const honorFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.62, 1.28),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.honorRollBanner, roughness: 0.48 })
  );
  honorFace.rotation.y = -Math.PI / 2;
  honorFace.position.set(2.71, FLOOR_Y + 2.22, -32.65);
  group.add(honorFace);

  // 7d. HERO CENTERPIECE: ANIMATED AVICENNA HALL DOUBLE-LEAF ACOUSTIC DOOR ("دم در سالن ابن سینا")
  //     Centered at Z = -35.60 (dead-center on Avicenna Hall center aisle!), swings smoothly inward into the hall!
  const avGroup = new THREE.Group();
  avGroup.name = 'avicenna_hall_door';
  avGroup.position.set(2.8, FLOOR_Y, -35.6);

  const doorW = 1.76;
  const doorH = 2.24;
  // Outer warm brown wood architrave trim
  const avOuterTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, doorW + 0.32), woodTrimMat);
  avOuterTop.position.set(-0.04, doorH + 0.11, 0);
  avGroup.add(avOuterTop);
  [-1, 1].forEach((s) => {
    const avOuterSide = new THREE.Mesh(new THREE.BoxGeometry(0.08, doorH + 0.16, 0.1), woodTrimMat);
    avOuterSide.position.set(-0.04, (doorH + 0.16) / 2, s * (doorW / 2 + 0.11));
    avGroup.add(avOuterSide);
  });

  // Inner light powder-blue/gray deep steel jamb tunnel (X: 2.75..3.22 connecting cleanly to Avicenna Hall!)
  const powderBlueFrame = new THREE.MeshStandardMaterial({
    color: 0x93a8ba,
    roughness: 0.44,
    metalness: 0.24,
  });
  const avInnerTop = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, doorW + 0.14), powderBlueFrame);
  avInnerTop.position.set(0.2, doorH + 0.02, 0);
  avGroup.add(avInnerTop);
  [-1, 1].forEach((s) => {
    const avInnerSide = new THREE.Mesh(new THREE.BoxGeometry(0.48, doorH + 0.06, 0.075), powderBlueFrame);
    avInnerSide.position.set(0.2, (doorH + 0.06) / 2, s * (doorW / 2 + 0.032));
    avGroup.add(avInnerSide);
  });

  // Two Independently Hinged Quilted Leatherette Double Door Leaves (open smoothly inward +X into Avicenna Hall!)
  const leafW = doorW / 2 - 0.01;
  const avDoorTexL = T.avicennaDoor.clone();
  avDoorTexL.needsUpdate = true;
  avDoorTexL.repeat.set(0.5, 1);
  avDoorTexL.offset.set(0, 0);
  const avDoorTexR = T.avicennaDoor.clone();
  avDoorTexR.needsUpdate = true;
  avDoorTexR.repeat.set(0.5, 1);
  avDoorTexR.offset.set(0.5, 0);

  const avLeafMatL = [
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: avDoorTexL, roughness: 0.56, metalness: 0.06 }),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: avDoorTexL, roughness: 0.56, metalness: 0.06 }),
    woodTrimMat,
    woodTrimMat,
    woodTrimMat,
    woodTrimMat,
  ];
  const avLeafMatR = [
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: avDoorTexR, roughness: 0.56, metalness: 0.06 }),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: avDoorTexR, roughness: 0.56, metalness: 0.06 }),
    woodTrimMat,
    woodTrimMat,
    woodTrimMat,
    woodTrimMat,
  ];

  // North Leaf Pivot (hinged at Z = -doorW/2, swings inward +X with positive rotation.y)
  const avLeftPivot = new THREE.Group();
  avLeftPivot.position.set(0.06, 0, -doorW / 2);
  const avLeafNorth = new THREE.Mesh(new THREE.BoxGeometry(0.055, doorH, leafW), avLeafMatL);
  avLeafNorth.position.set(0, doorH / 2, leafW / 2);
  avLeftPivot.add(avLeafNorth);
  avGroup.add(avLeftPivot);

  // South Leaf Pivot (hinged at Z = +doorW/2, swings inward +X with negative rotation.y) + Chrome Lever Handle!
  const avRightPivot = new THREE.Group();
  avRightPivot.position.set(0.06, 0, doorW / 2);
  const avLeafSouth = new THREE.Mesh(new THREE.BoxGeometry(0.055, doorH, leafW), avLeafMatR);
  avLeafSouth.position.set(0, doorH / 2, -leafW / 2);
  avRightPivot.add(avLeafSouth);

  const handlePlate = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.22, 0.045), M.chrome);
  handlePlate.position.set(-0.036, 1.02, -leafW + 0.09);
  avRightPivot.add(handlePlate);
  const handleNeck = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.024, 0.024), M.chrome);
  handleNeck.position.set(-0.062, 1.05, -leafW + 0.09);
  avRightPivot.add(handleNeck);
  const handleLever = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.025, 0.13), M.chrome);
  handleLever.position.set(-0.082, 1.05, -leafW + 0.14);
  avRightPivot.add(handleLever);
  avGroup.add(avRightPivot);

  const avicennaDoors: EntranceDoorRig = {
    leftPivot: avLeftPivot,
    rightPivot: avRightPivot,
    centerX: 2.95,
    centerZ: -35.6,
  };

  // Crisp 3D Persian Lock Sign mounted directly on the Lobby side of Avicenna's double door
  // Automatically hidden once the player collects 50 points or turns off score-gating in Settings!
  const lockCanvas = document.createElement('canvas');
  lockCanvas.width = 768;
  lockCanvas.height = 320;
  const lctx = lockCanvas.getContext('2d')!;
  lctx.fillStyle = '#0c1629';
  lctx.fillRect(0, 0, 768, 320);
  lctx.strokeStyle = '#f59e0b';
  lctx.lineWidth = 10;
  lctx.strokeRect(10, 10, 748, 300);
  lctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
  lctx.fillRect(22, 22, 724, 72);
  lctx.direction = 'rtl';
  lctx.textAlign = 'center';
  lctx.fillStyle = '#fde68a';
  lctx.font = 'bold 34px Vazirmatn, Tahoma, sans-serif';
  lctx.fillText('🔒 ورود به سالن اجتماعات ابن‌سینا قفل است', 384, 68);
  lctx.fillStyle = '#ffffff';
  lctx.font = 'bold 28px Vazirmatn, Tahoma, sans-serif';
  lctx.fillText('برای باز شدن در، از غرفه‌های نمایشگاه دیدن کنید', 384, 154);
  lctx.fillStyle = '#7dd3fc';
  lctx.font = 'bold 30px Vazirmatn, Tahoma, sans-serif';
  lctx.fillText('و ۵۰ امتیاز جمع‌آوری کنید (هر غرفه ۵ امتیاز)', 384, 212);
  lctx.fillStyle = '#94a3b8';
  lctx.font = '600 22px Vazirmatn, Tahoma, sans-serif';
  lctx.fillText('امکان غیرفعال کردن قفل در منوی تنظیمات وجود دارد', 384, 274);
  const lockTex = new THREE.CanvasTexture(lockCanvas);
  lockTex.colorSpace = THREE.SRGBColorSpace;
  lockTex.anisotropy = 4;

  const avicennaLockSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 0.59),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: lockTex,
      emissive: 0xffffff,
      emissiveMap: lockTex,
      emissiveIntensity: 0.34,
      roughness: 0.32,
    })
  );
  avicennaLockSign.name = 'avicenna_door_lock_sign';
  avicennaLockSign.rotation.y = -Math.PI / 2;
  avicennaLockSign.position.set(-0.04, 1.48, 0);
  avGroup.add(avicennaLockSign);

  // Plaque above Avicenna Hall door ("سالن ابن سینا")
  const avPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.34, 1.18),
    [
      M.darkMetal,
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.avicennaPlaque, roughness: 0.35 }),
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
    ]
  );
  avPlaque.position.set(-0.05, doorH + 0.38, 0);
  avGroup.add(avPlaque);

  // Round White Wall Clock directly above plaque
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.045, 22), M.whiteMetal);
  clockRim.rotation.z = Math.PI / 2;
  clockRim.position.set(-0.05, doorH + 0.84, 0);
  avGroup.add(clockRim);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.185, 22),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.wallClock, roughness: 0.3 })
  );
  clockFace.rotation.y = -Math.PI / 2;
  clockFace.position.set(-0.075, doorH + 0.84, 0);
  avGroup.add(clockFace);

  // Immediately North (left when facing door): Green Emergency Exit Sign + 2 White Wall Light Switches!
  const avExitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.21),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.exitSign,
      emissive: 0x0f3b1e,
      emissiveIntensity: 0.35,
      roughness: 0.32,
    })
  );
  avExitSign.rotation.y = -Math.PI / 2;
  avExitSign.position.set(-0.06, DADO_H + 0.19, -1.25);
  avGroup.add(avExitSign);

  [-1.19, -1.31].forEach((sz) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.09, 0.09), M.whiteMetal);
    sw.position.set(-0.05, DADO_H - 0.16, sz);
    avGroup.add(sw);
  });

  // Mounted in dedicated portal group so Avicenna quilted double doors NEVER vanish from either Lobby or Avicenna Hall!
  const avicennaDoorPortalGroup = avGroup;

  // =========================================================================
  // 8. WEST & EAST WALKABLE SIDE CORRIDOR OPENINGS
  // =========================================================================
  // 8a. West Side Corridor (X: -10.0..-5.8, Z: -36.4..-33.6, Ceiling Y = 4.4)
  const wCorrFloor = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.08, 2.82), corrFloorMat);
  wCorrFloor.position.set(-7.9, FLOOR_Y - 0.04, -35.0);
  group.add(wCorrFloor);
  walkableMeshes.push(wCorrFloor);

  const wCorrCeil = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.08, 2.82), ceilingMat);
  wCorrCeil.position.set(-7.9, 4.44, -35.0);
  group.add(wCorrCeil);
  const wCorrLight = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.035, 0.14), ledFixtureMat);
  wCorrLight.position.set(-7.8, 4.38, -35.0);
  group.add(wCorrLight);

  // Solid West corridor walls extending cleanly into Lobby wall depth + wood corner jambs (ZERO corner cracks!)
  const wCorrN = new THREE.Mesh(new THREE.BoxGeometry(4.44, 3.04, 0.14), corrWallMat);
  wCorrN.position.set(-7.9, FLOOR_Y + 1.5, -36.45);
  group.add(wCorrN);
  const wCorrS = new THREE.Mesh(new THREE.BoxGeometry(4.44, 3.04, 0.14), corrWallMat);
  wCorrS.position.set(-7.9, FLOOR_Y + 1.5, -33.55);
  group.add(wCorrS);
  const wCorrEnd = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.04, 3.04), corrWallMat);
  wCorrEnd.position.set(-10.05, FLOOR_Y + 1.5, -35.0);
  group.add(wCorrEnd);
  [-36.4, -33.6].forEach((jz) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.55, 0.12), woodTrimMat);
    jamb.position.set(-5.78, FLOOR_Y + 1.775, jz);
    group.add(jamb);
  });
  // Header panel + aluminum vent grille above West corridor opening
  const wCorrHeader = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 2.94), whitePanelMat);
  wCorrHeader.position.set(-5.78, 4.68, -35.0);
  group.add(wCorrHeader);
  const wVent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.62), M.chrome);
  wVent.position.set(-5.71, 4.66, -35.0);
  group.add(wVent);
  // Dark wood bench on South side (2 sit-able slots facing North -Z) + gray classroom door on North side
  const wBench = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.45, 0.44), woodTrimMat);
  wBench.position.set(-7.5, FLOOR_Y + 0.225, -33.92);
  group.add(wBench);
  [-7.95, -7.05].forEach((bx, idx) => {
    seats.push({
      id: idx,
      row: 0,
      col: idx,
      side: 'south',
      x: bx,
      y: FLOOR_Y,
      z: -33.92,
      aisleX: bx,
      aisleZ: -34.85,
      yaw: 0,
      label: 'نیمکت راهرو غربی لابی',
      sitEyeHeight: 1.02,
      triggersPortal: false,
    });
  });
  const wDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 2.05, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45 })
  );
  wDoor.position.set(-7.4, FLOOR_Y + 1.025, -36.35);
  group.add(wDoor);

  // 8b. East Side Corridor (X: +2.8..+9.9, Z: -30.5..-28.3, Ceiling Y = 4.4)
  const eCorrFloor = new THREE.Mesh(new THREE.BoxGeometry(7.15, 0.08, 2.24), corrFloorMat);
  eCorrFloor.position.set(6.35, FLOOR_Y - 0.04, -29.4);
  group.add(eCorrFloor);
  walkableMeshes.push(eCorrFloor);

  const eCorrCeil = new THREE.Mesh(new THREE.BoxGeometry(7.15, 0.08, 2.24), ceilingMat);
  eCorrCeil.position.set(6.35, 4.44, -29.4);
  group.add(eCorrCeil);
  [4.8, 7.8].forEach((lx) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.035, 0.14), ledFixtureMat);
    l.position.set(lx, 4.38, -29.4);
    group.add(l);
  });

  // Solid East corridor walls extending cleanly past Lobby wall + wood corner jambs (ZERO vertical wall gaps!)
  const eCorrN = new THREE.Mesh(new THREE.BoxGeometry(7.36, 3.04, 0.14), corrWallMat);
  eCorrN.position.set(6.36, FLOOR_Y + 1.5, -30.55);
  group.add(eCorrN);
  const eCorrS = new THREE.Mesh(new THREE.BoxGeometry(7.36, 3.04, 0.14), corrWallMat);
  eCorrS.position.set(6.36, FLOOR_Y + 1.5, -28.25);
  group.add(eCorrS);
  const eCorrEnd = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.04, 2.44), corrWallMat);
  eCorrEnd.position.set(9.95, FLOOR_Y + 1.5, -29.4);
  group.add(eCorrEnd);
  [-30.5, -28.3].forEach((jz) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.55, 0.12), woodTrimMat);
    jamb.position.set(2.78, FLOOR_Y + 1.775, jz);
    group.add(jamb);
  });

  const eCorrHeader = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 2.38), whitePanelMat);
  eCorrHeader.position.set(2.78, 4.68, -29.4);
  group.add(eCorrHeader);
  const eVent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.62), M.chrome);
  eVent.position.set(2.71, 4.66, -29.4);
  group.add(eVent);

  // 2 Red Fire Extinguishers mounted inside East Corridor entrance + Classroom doors
  const extMat = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.28, metalness: 0.35 });
  [3.45, 3.85].forEach((ex) => {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.44, 10), extMat);
    cyl.position.set(ex, FLOOR_Y + 0.92, -28.48);
    group.add(cyl);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.1, 8), M.darkMetal);
    nozzle.position.set(ex, FLOOR_Y + 1.18, -28.48);
    group.add(nozzle);
  });
  [5.4, 8.0].forEach((dx) => {
    const cDoor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.05, 0.05), woodTrimMat);
    cDoor.position.set(dx, FLOOR_Y + 1.025, -30.45);
    group.add(cDoor);
  });

  // =========================================================================
  // 9. UPGRADED NORTH GRAND SYMMETRICAL STAIRCASE, AQUARIUM & BASEMENT STAIRS
  //    (Faithful to real reference photo: travertine stone risers, deep olive stair turf,
  //     shaded soffits, espresso aquarium cabinet, multi-pane sky windows & smooth U-loop rails!)
  // =========================================================================
  const stairCeilingMat = new THREE.MeshStandardMaterial({
    color: 0xd0d7de,
    roughness: 0.86,
    metalness: 0.0,
  });
  const soffitShadeMat = new THREE.MeshStandardMaterial({
    color: 0xd5dbe2,
    roughness: 0.78,
    metalness: 0.02,
  });
  const backUpperWallMat = new THREE.MeshStandardMaterial({
    color: 0xcfd4d8,
    roughness: 0.84,
    metalness: 0.0,
  });
  const deepWoodMat = new THREE.MeshStandardMaterial({
    color: 0x261810,
    roughness: 0.48,
    metalness: 0.06,
  });
  const stairLipShadowMat = new THREE.MeshStandardMaterial({
    color: 0x16120e,
    roughness: 0.92,
  });

  // Stairwell high ceiling (Y = 7.42, Z: -42.6..-37.2) + recessed ceiling panel fixture
  const stairCeiling = new THREE.Mesh(new THREE.BoxGeometry(8.64, 0.1, 5.45), stairCeilingMat);
  stairCeiling.position.set(-1.5, 7.44, -39.9);
  group.add(stairCeiling);
  const stairCeilTrim = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.035, 0.34), M.whiteMetal);
  stairCeilTrim.position.set(-1.5, 7.38, -40.85);
  group.add(stairCeilTrim);
  const stairCeilLight = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.025, 0.22), ledFixtureMat);
  stairCeilLight.position.set(-1.5, 7.355, -40.85);
  group.add(stairCeilLight);

  // Stairwell North Back Wall (Z = -42.54): ceramic tiled lower wall + shaded neutral plaster upper wall
  const backWallLower = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.7), corrWallMat);
  backWallLower.position.set(-1.5, 2.35, -42.54);
  group.add(backWallLower);
  const backWallUpper = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.85), backUpperWallMat);
  backWallUpper.position.set(-1.5, 6.1, -42.54);
  group.add(backWallUpper);

  // Outer Stairwell Side Walls (X = -5.79 West & X = +2.79 East):
  //   BOTH Left & Right descending flights descend North to the full-width checkered mid-landing (Y = 0.00)!
  //   So both side walls extend cleanly down to Y = 0.00 along the full stairwell depth (Z: -42.54..-37.20).
  [-5.79, 2.79].forEach((sx) => {
    const rotY = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
    const isWest = sx < 0;
    const swLower = new THREE.Mesh(new THREE.PlaneGeometry(5.36, 4.02), woodDadoMat);
    swLower.rotation.y = rotY;
    swLower.position.set(sx, 0.61, -39.88);
    group.add(swLower);

    const swCap = new THREE.Mesh(new THREE.BoxGeometry(5.36, 0.06, 0.05), woodTrimMat);
    swCap.rotation.y = rotY;
    swCap.position.set(sx + (isWest ? 0.026 : -0.026), 2.62, -39.88);
    group.add(swCap);

    const swUpper = new THREE.Mesh(new THREE.PlaneGeometry(5.36, 4.82), whitePanelMat);
    swUpper.rotation.y = rotY;
    swUpper.position.set(sx, 5.03, -39.88);
    group.add(swUpper);

    // Green Emergency Exit sign mounted cleanly proud of the wood dado, above handrail & below wood cap rail
    const sExit = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.2),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: T.exitSign,
        emissive: 0x0f3b1e,
        emissiveIntensity: 0.34,
        roughness: 0.32,
      })
    );
    sExit.rotation.y = rotY;
    sExit.position.set(sx + (isWest ? 0.055 : -0.055), 2.34, -38.45);
    group.add(sExit);
  });

  // 9a. Central Wide Ascending Staircase (11 crisp steps, X: -3.2..+0.2, Z: -37.2..-40.6, Y: 1.4 -> 3.2)
  //     NOTE: View-only architectural centerpiece (blocked from climbing by collider `grand_stairs_blocked`)
  const stairSteps = 11;
  const stairRise = 1.8 / stairSteps;
  const stairRun = 3.4 / stairSteps;
  for (let i = 0; i < stairSteps; i++) {
    const stepTopY = FLOOR_Y + (i + 1) * stairRise;
    const zCenter = -37.2 - (i + 0.5) * stairRun;

    // Veined travertine stone riser slab (top sits strictly at stepTopY - 0.032 beneath turf tread)
    const riserH = stairRise + 0.05;
    const riser = new THREE.Mesh(new THREE.BoxGeometry(3.38, riserH, stairRun + 0.01), stoneRiserMat);
    riser.position.set(-1.5, stepTopY - 0.032 - riserH / 2, zCenter);
    group.add(riser);

    // Deep olive-green artificial turf tread with realistic overhang & crisp dark under-lip shadow
    const tread = new THREE.Mesh(new THREE.BoxGeometry(3.44, 0.032, stairRun + 0.032), stairTurfMat);
    tread.position.set(-1.5, stepTopY - 0.016, zCenter + 0.012);
    group.add(tread);

    const underLip = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.014, 0.025), stairLipShadowMat);
    underLip.position.set(-1.5, stepTopY - 0.039, zCenter + stairRun / 2 + 0.008);
    group.add(underLip);
  }
  // Sloped white concrete underside soffit hugging the central ascending flight so the
  // central Basement descending stairs directly underneath have a clean 2.6m+ headroom!
  const centralUnderSoffit = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.16, 3.88), soffitShadeMat);
  centralUnderSoffit.position.set(-1.5, 2.12, -38.9);
  centralUnderSoffit.rotation.x = 0.487;
  group.add(centralUnderSoffit);

  // Mid-Landing Slab (X: -3.2..+0.2, Z: -40.6..-42.55, Y = 3.2m) — underside sits at Y=2.96m above checkered basement landing!
  const midLanding = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.28, 2.02), corrFloorMat);
  midLanding.position.set(-1.5, 3.06, -41.58);
  group.add(midLanding);
  const midLandingFrontTrim = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.3, 0.1), soffitShadeMat);
  midLandingFrontTrim.position.set(-1.5, 3.05, -40.58);
  group.add(midLandingFrontTrim);

  // Iconic Glossy Light-Gray Tubular Steel Handrails with Authentic U-Loop Bottom Returns!
  [-3.22, 0.22].forEach((rx) => {
    const loopDir = rx < -1.5 ? -1 : 1;
    // Main top rail + 2 parallel mid bars running smoothly up the climb
    [0.92, 0.62, 0.34].forEach((hOff, idx) => {
      const r = idx === 0 ? 0.04 : 0.024;
      group.add(
        createRailSegment(
          new THREE.Vector3(rx, FLOOR_Y + hOff, -37.16),
          new THREE.Vector3(rx, 3.2 + hOff, -40.62),
          r,
          whiteRailMat
        )
      );
    });
    // Vertical steel balusters neatly anchored to stair sides
    for (let k = 0; k <= 4; k++) {
      const t = k / 4;
      const bz = -37.2 - t * 3.4;
      const by = FLOOR_Y + t * 1.8;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.94, 10), whiteRailMat);
      post.position.set(rx, by + 0.47, bz);
      group.add(post);
    }
    // Signature thick U-loop bottom return mounted cleanly onto a vertical base foot on the lobby floor!
    const uPts = [
      new THREE.Vector3(rx, FLOOR_Y + 0.92, -37.16),
      new THREE.Vector3(rx, FLOOR_Y + 0.88, -36.96),
      new THREE.Vector3(rx, FLOOR_Y + 0.16, -36.96),
      new THREE.Vector3(rx + loopDir * 0.15, FLOOR_Y + 0.09, -36.96),
      new THREE.Vector3(rx + loopDir * 0.27, FLOOR_Y + 0.16, -36.96),
      new THREE.Vector3(rx + loopDir * 0.27, FLOOR_Y + 0.72, -37.04),
      new THREE.Vector3(rx + loopDir * 0.27, FLOOR_Y + 0.78, -37.18),
    ];
    const uCurve = new THREE.CatmullRomCurve3(uPts);
    const uMesh = new THREE.Mesh(new THREE.TubeGeometry(uCurve, 22, 0.038, 10, false), whiteRailMat);
    group.add(uMesh);
    // Floor foot stanchion supporting the U-loop cleanly so it never floats!
    const uFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.12, 10), whiteRailMat);
    uFoot.position.set(rx + loopDir * 0.14, FLOOR_Y + 0.06, -36.96);
    group.add(uFoot);
    // Horizontal cross-bars linking the U-loop uprights (matching Photo step_147_media_0!)
    [0.34, 0.6].forEach((hy) => {
      group.add(
        createRailSegment(
          new THREE.Vector3(rx, FLOOR_Y + hy, -36.98),
          new THREE.Vector3(rx + loopDir * 0.27, FLOOR_Y + hy, -37.02),
          0.022,
          whiteRailMat
        )
      );
    });
  });

  // 9b. Illuminated Fish Aquarium ("آکواریوم") on Deep Espresso Cabinet Stand Centered on Mid-Landing!
  const aqGroup = new THREE.Group();
  aqGroup.name = 'landing_aquarium';
  aqGroup.position.set(-1.5, 3.2, -42.16);
  const aqCab = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.84, 0.56), deepWoodMat);
  aqCab.position.y = 0.42;
  aqGroup.add(aqCab);
  // Subtle recessed cabinet doors
  [-0.35, 0.35].forEach((dx) => {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.72, 0.025),
      new THREE.MeshStandardMaterial({ color: 0x332016, roughness: 0.46 })
    );
    door.position.set(dx, 0.42, 0.285);
    aqGroup.add(door);
  });
  // Rich backlit cobalt-blue aquarium tank with matte black corner framing posts!
  const aqTank = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.76, 0.48),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.aquariumGlass,
      emissive: 0x1678ad,
      emissiveMap: T.aquariumGlass,
      emissiveIntensity: 0.42,
      roughness: 0.14,
      metalness: 0.12,
    })
  );
  aqTank.position.y = 1.24;
  aqGroup.add(aqTank);
  // Black corner frame pillars + top hood + lower tank trim
  [-0.69, 0.69].forEach((cx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.8, 0.52), M.darkMetal);
    pillar.position.set(cx, 1.24, 0);
    aqGroup.add(pillar);
  });
  const aqBaseTrim = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.045, 0.56), M.darkMetal);
  aqBaseTrim.position.y = 0.86;
  aqGroup.add(aqBaseTrim);
  const aqHood = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.11, 0.58), M.darkMetal);
  aqHood.position.y = 1.67;
  aqGroup.add(aqHood);
  group.add(aqGroup);

  // Two Realistic Recessed Multi-Pane Sky-and-Foliage Back Windows above the Aquarium!
  const aqWinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.aquariumWindow,
    emissive: 0x7cb9e8,
    emissiveMap: T.aquariumWindow,
    emissiveIntensity: 0.34,
    roughness: 0.2,
    metalness: 0.08,
  });
  [
    [-2.58, 1.32],
    [-0.12, 1.92],
  ].forEach(([wx, ww]) => {
    // Deep recessed reveal casing
    const wBox = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.16, 0.88, 0.14), stairCeilingMat);
    wBox.position.set(wx, 5.82, -42.52);
    group.add(wBox);
    const wPane = new THREE.Mesh(new THREE.PlaneGeometry(ww, 0.74), aqWinMat);
    wPane.position.set(wx, 5.82, -42.44);
    group.add(wPane);
  });

  // 9c. Split Upper Return Stair Flights Overhead on Left & Right (aligned flush between midLanding Y=3.20 & floor Y=5.35, ZERO lobby wedge!)
  const upperSoffitAngle = -Math.atan2(5.35 - 3.2, -37.2 - -40.6); // -0.5637 rad
  [-4.55, 1.55].forEach((fx) => {
    const isLeft = fx < -1.5;
    // Sloped shaded white soffit cleanly connecting (Z=-40.6, Y=3.20) to (Z=-37.2, Y=5.35) without jutting past Z=-37.2!
    const soffit = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.18, 3.96), soffitShadeMat);
    soffit.position.set(fx, 4.14, -38.9);
    soffit.rotation.x = upperSoffitAngle;
    group.add(soffit);

    // Crisp side stringer beam mounted flush along the inner edge of the upper flight (no floating black blocks!)
    const innerEdgeX = isLeft ? -3.35 : 0.35;
    const innerStringer = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 3.98), soffitShadeMat);
    innerStringer.position.set(innerEdgeX, 4.22, -38.9);
    innerStringer.rotation.x = upperSoffitAngle;
    group.add(innerStringer);

    for (let u = 0; u < 8; u++) {
      const ut = (u + 0.5) / 8;
      const uy = 3.25 + ut * 2.1;
      const uz = -40.6 + ut * 3.35;
      const stepTrim = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.34), M.darkMetal);
      stepTrim.position.set(innerEdgeX, uy + 0.11, uz);
      group.add(stepTrim);
    }

    // Upper flight inner light-gray steel guardrail (3 crisp parallel sloped rails + vertical stanchions!)
    const railX = isLeft ? -3.32 : 0.32;
    [0.92, 0.62, 0.34].forEach((hOff, rIdx) => {
      group.add(
        createRailSegment(
          new THREE.Vector3(railX, 3.25 + hOff, -40.65),
          new THREE.Vector3(railX, 5.35 + hOff, -37.22),
          rIdx === 0 ? 0.036 : 0.022,
          whiteRailMat
        )
      );
    });
    for (let p = 0; p <= 3; p++) {
      const pt = p / 3;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.96, 8), whiteRailMat);
      post.position.set(railX, 3.25 + pt * 2.1 + 0.48, -40.65 + pt * 3.43);
      group.add(post);
    }
    // Horizontal safety rail linking mid-landing edge to upper flight handrail
    group.add(
      createRailSegment(
        new THREE.Vector3(isLeft ? -3.22 : 0.22, 3.2 + 0.92, -40.62),
        new THREE.Vector3(railX, 3.25 + 0.92, -40.65),
        0.036,
        whiteRailMat
      )
    );
  });

  // 9d. Twin Recessed Barred Stairwell Windows on North Back Wall above Checkered Basement Mid-Landing
  //     (BOTH walkable Left & Right descending flights + full-width checkered landing are built in buildBasementCentral.ts!)
  [-4.55, 1.55].forEach((bx) => {
    const bWinFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.86, 0.1), stairCeilingMat);
    bWinFrame.position.set(bx, 1.65, -42.5);
    group.add(bWinFrame);
    const bWinPane = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.72), aqWinMat);
    bWinPane.position.set(bx, 1.65, -42.44);
    group.add(bWinPane);
    for (let bar = -0.38; bar <= 0.38; bar += 0.19) {
      const bBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.72, 6), M.whiteMetal);
      bBar.position.set(bx + bar, 1.65, -42.41);
      group.add(bBar);
    }
  });

  const seatHitboxMesh = buildSeatHitboxMesh(seats, 'lobby_seat_hitboxes');
  if (seatHitboxMesh) {
    group.add(seatHitboxMesh);
  }

  scene.add(group);
  return {
    group,
    exteriorShell,
    avicennaDoorPortalGroup,
    walkableMeshes,
    avicennaDoors,
    avicennaLockSign,
    lightConfigs,
    seats,
    seatHitboxMesh,
  };
}
