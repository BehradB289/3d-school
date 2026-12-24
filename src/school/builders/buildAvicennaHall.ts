import * as THREE from 'three';
import type { SchoolMaterials } from '../materials';
import type { SchoolTextures } from '../textures';
import type { SeatPoint } from '../types';

export interface AvicennaPortalRig {
  root: THREE.Group;
  vortexMat: THREE.ShaderMaterial;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  sparksMesh: THREE.InstancedMesh;
  sparkCount: number;
  portalLight: THREE.PointLight;
}

export interface AvicennaHallResult {
  group: THREE.Group;
  exteriorShell: THREE.Group;
  walkableMeshes: THREE.Object3D[];
  seatInteractiveMeshes: THREE.InstancedMesh[];
  seats: SeatPoint[];
  lights: THREE.PointLight[];
  backDoorBackdrop: THREE.Mesh;
  stageScreenMat: THREE.MeshStandardMaterial;
  portalRig: AvicennaPortalRig;
}

/**
 * Builds the grand, elongated, high-fidelity Avicenna Hall Auditorium (`سالن ابن سینا`)
 * directly connected to the Main Lobby's East Avicenna Hall double doors (X = 3.2, Z = -35.6).
 *
 * Exact architectural bounds (matches `STRUCTURAL_BOXES.avicenna_hall` with 0.000m interpenetration):
 *   Exterior Shell: X: +3.2..+30.2 (27.0m long!), Y: 0..9.6m, Z: -40.7..-30.7 (10.0m wide)
 *   Interior Clear: X: +3.22..+29.95 (26.73m), Z: -40.45..-30.95 (9.50m wide, aisle centered at Z = -35.6)
 *   Stepped Parquet Floor: Back landing Y=1.40 -> 14 tiers stepping down 0.095m -> Front apron Y=0.07
 *   Raised Oak Stage: X: +25.70..+29.95 (4.25m deep), Top Y=1.05m, 3D pleated velvet curtains, plaque & screen
 *   Seating: 168 grounded burgundy velvet auditorium chairs (14 rows x 12 seats) with floor-bolted steel legs!
 */
export function buildAvicennaHall(
  scene: THREE.Scene,
  T: SchoolTextures,
  M: SchoolMaterials
): AvicennaHallResult {
  const group = new THREE.Group();
  group.name = 'avicenna_hall_interior';

  const exteriorShell = new THREE.Group();
  exteriorShell.name = 'avicenna_hall_exterior_shell';

  const walkableMeshes: THREE.Object3D[] = [];
  const lights: THREE.PointLight[] = [];

  const CENTER_Z = -35.6;
  const SHELL_CENTER_Z = -35.7;
  const INT_MIN_X = 3.22;
  const INT_MAX_X = 29.95;
  const INT_MIN_Z = -40.45;
  const INT_MAX_Z = -30.95;
  const INT_W = INT_MAX_Z - INT_MIN_Z; // 9.50m
  const INT_MID_Z = (INT_MIN_Z + INT_MAX_Z) / 2; // -35.70
  const INT_LEN = INT_MAX_X - INT_MIN_X; // 26.73m

  // =========================================================================
  // 1. EXTERIOR BRICK SHELL (Shown only outdoors / aerial view — 0.000m overlap!)
  // =========================================================================
  const addExtWall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.brick);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    exteriorShell.add(m);
  };
  // North exterior wall (X: 3.2..30.2, Z: -40.7..-40.45)
  addExtWall(27.0, 9.6, 0.25, 16.7, 4.8, -40.575);
  // South exterior wall (X: 3.2..30.2, Z: -30.95..-30.7)
  addExtWall(27.0, 9.6, 0.25, 16.7, 4.8, -30.825);
  // East exterior end wall (X: 29.95..30.2, Z: -40.45..-30.95)
  addExtWall(0.25, 9.6, 9.5, 30.075, 4.8, SHELL_CENTER_Z);
  // Sealed auditorium roof & fascia (Y: 9.15..9.6)
  const hallRoof = new THREE.Mesh(new THREE.BoxGeometry(27.0, 0.45, 10.0), M.fascia);
  hallRoof.position.set(16.7, 9.375, SHELL_CENTER_Z);
  exteriorShell.add(hallRoof);
  scene.add(exteriorShell);

  // =========================================================================
  // 2. SHARED HIGH-QUALITY AUDITORIUM MATERIALS
  // =========================================================================
  const parquetTex = T.parquetFloor.clone();
  parquetTex.needsUpdate = true;
  parquetTex.repeat.set(7.5, 4.2);
  const parquetMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: parquetTex,
    roughness: 0.44,
    metalness: 0.05,
  });
  const riserWoodMat = new THREE.MeshStandardMaterial({
    color: 0x553822,
    roughness: 0.62,
    metalness: 0.04,
  });
  const nosingMat = new THREE.MeshStandardMaterial({
    color: 0xd8dde4,
    roughness: 0.24,
    metalness: 0.76,
  });
  const acousticStripeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.acousticStripes,
    roughness: 0.72,
    metalness: 0.02,
  });
  const walnutBeamMat = new THREE.MeshStandardMaterial({
    color: 0x523b2c,
    roughness: 0.54,
    metalness: 0.05,
  });
  const curtainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.burgundyCurtain,
    roughness: 0.82,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd4a942,
    roughness: 0.36,
    metalness: 0.65,
  });
  const stageApronMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.stageWoodApron,
    roughness: 0.52,
    metalness: 0.04,
  });
  const stageDeckMat = new THREE.MeshStandardMaterial({
    color: 0x6b492c,
    map: T.parquetFloor,
    roughness: 0.5,
    metalness: 0.05,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0xdad8d3,
    roughness: 0.86,
    metalness: 0.0,
  });
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xf4faff,
    emissiveIntensity: 1.05,
    roughness: 0.18,
  });

  // =========================================================================
  // 3. STEPPED PARQUET FLOOR (14 TIERS), SILVER NOSING & FRONT APRON
  // =========================================================================
  // 3a. Back Entry Walkway Landing (X: 3.20..5.20, Y = 1.40m, flush with Main Lobby!)
  const backLanding = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.24, INT_W), parquetMat);
  backLanding.position.set(4.2, 1.28, INT_MID_Z);
  backLanding.receiveShadow = true;
  group.add(backLanding);
  walkableMeshes.push(backLanding);

  const backNosing = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.024, INT_W - 0.04), nosingMat);
  backNosing.position.set(5.2, 1.404, INT_MID_Z);
  group.add(backNosing);

  // 3b. 14 Sweeping Stepped Seating Tiers descending East toward stage (Y: 1.305 -> 0.070m)
  const ROW_COUNT = 14;
  const TIER_DEPTH = 1.28;
  const STEP_DROP = 0.095;
  for (let row = 0; row < ROW_COUNT; row++) {
    const tierTopY = Number((1.4 - (row + 1) * STEP_DROP).toFixed(3));
    const xStart = 5.2 + row * TIER_DEPTH;
    const xCenter = xStart + TIER_DEPTH / 2;

    // Solid tier slab anchored cleanly down to Y = -0.10 so zero sub-floor gaps can ever appear
    const slabH = tierTopY + 0.1;
    const tierMesh = new THREE.Mesh(
      new THREE.BoxGeometry(TIER_DEPTH + 0.012, slabH, INT_W),
      [riserWoodMat, riserWoodMat, parquetMat, riserWoodMat, riserWoodMat, riserWoodMat]
    );
    tierMesh.position.set(xCenter, -0.1 + slabH / 2, INT_MID_Z);
    tierMesh.receiveShadow = true;
    group.add(tierMesh);
    walkableMeshes.push(tierMesh);

    // Metallic silver aluminum stair-nosing strip along the front edge of every single tier
    const nosing = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.024, INT_W - 0.04), nosingMat);
    nosing.position.set(xStart + TIER_DEPTH, tierTopY + 0.004, INT_MID_Z);
    group.add(nosing);
  }

  // 3c. Clean Open Front Orchestra Parquet Apron (X: 23.12..25.72, Y = 0.07m)
  const frontApron = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.17, INT_W), parquetMat);
  frontApron.position.set(24.42, -0.015, INT_MID_Z);
  frontApron.receiveShadow = true;
  group.add(frontApron);
  walkableMeshes.push(frontApron);

  // =========================================================================
  // 4. GRAND RAISED WOODEN STAGE, WELCOME PLAQUE, 3D PLEATED CURTAINS & SCREEN
  // =========================================================================
  const STAGE_X0 = 25.7;
  const STAGE_TOP_Y = 1.05;
  const STAGE_DEPTH = INT_MAX_X - STAGE_X0; // 4.25m
  const STAGE_H = STAGE_TOP_Y - 0.07; // 0.98m

  // Stage platform deck & fluted light-oak front apron
  const stageBox = new THREE.Mesh(
    new THREE.BoxGeometry(STAGE_DEPTH, STAGE_H, INT_W),
    [stageDeckMat, stageApronMat, stageDeckMat, riserWoodMat, riserWoodMat, riserWoodMat]
  );
  stageBox.position.set(STAGE_X0 + STAGE_DEPTH / 2, 0.07 + STAGE_H / 2, INT_MID_Z);
  stageBox.receiveShadow = true;
  group.add(stageBox);
  walkableMeshes.push(stageBox);

  // Crisp walnut top edge lip along front of stage
  const stageLip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.05, INT_W), walnutBeamMat);
  stageLip.position.set(STAGE_X0 - 0.018, STAGE_TOP_Y - 0.02, INT_MID_Z);
  group.add(stageLip);

  // Twin recessed dark-walnut rectangular trim moldings left & right on stage apron
  [-38.1, -33.1].forEach((mz) => {
    const fW = 1.92;
    const fH = 0.6;
    const fy = 0.07 + STAGE_H / 2;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.058, fW), walnutBeamMat);
    topBar.position.set(STAGE_X0 - 0.016, fy + fH / 2, mz);
    group.add(topBar);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.058, fW), walnutBeamMat);
    botBar.position.set(STAGE_X0 - 0.016, fy - fH / 2, mz);
    group.add(botBar);
    [-fW / 2 + 0.026, fW / 2 - 0.026].forEach((dz) => {
      const sideBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, fH, 0.058), walnutBeamMat);
      sideBar.position.set(STAGE_X0 - 0.016, fy, mz + dz);
      group.add(sideBar);
    });
  });

  // Centered Cream Marble Welcome Poem Plaque ("مقدمتان گرامی باد" + Twin Shiraz University Emblems!)
  const plaqueMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.034, 0.62, 2.48),
    [
      walnutBeamMat,
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.stagePlaque, roughness: 0.4 }),
      walnutBeamMat,
      walnutBeamMat,
      walnutBeamMat,
      walnutBeamMat,
    ]
  );
  plaqueMesh.position.set(STAGE_X0 - 0.018, 0.57, CENTER_Z);
  group.add(plaqueMesh);

  // Clean 3-step oak stage side stairs tucked neatly on North & South flanks
  [-39.95, -31.45].forEach((sz) => {
    for (let s = 0; s < 3; s++) {
      const sh = (s + 1) * (STAGE_H / 3);
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.32, sh, 0.94), stageDeckMat);
      step.position.set(STAGE_X0 - 0.8 + s * 0.32, 0.07 + sh / 2, sz);
      group.add(step);
      walkableMeshes.push(step);
    }
  });

  // Sealed dark stage rear wall up to front ceiling (Y = 7.20m, zero gaps!)
  const stageBackMat = new THREE.MeshStandardMaterial({ color: 0x151318, roughness: 0.9 });
  const stageBackWall = new THREE.Mesh(new THREE.PlaneGeometry(INT_W, 6.2), stageBackMat);
  stageBackWall.rotation.y = -Math.PI / 2;
  stageBackWall.position.set(INT_MAX_X - 0.02, STAGE_TOP_Y + 3.08, INT_MID_Z);
  group.add(stageBackWall);

  // Large Crisp Centered White Projection Screen with Anodized Dark Aluminum Frame (ZERO extra stage clutter!)
  const screenW = 4.45;
  const screenH = 2.95;
  const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(0.07, screenH + 0.22, screenW + 0.22), M.darkMetal);
  screenFrame.position.set(INT_MAX_X - 0.28, STAGE_TOP_Y + 2.32, CENTER_Z);
  group.add(screenFrame);
  const stageScreenMat = new THREE.MeshStandardMaterial({
    color: 0xf4f6f9,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.0,
    roughness: 0.45,
    metalness: 0.04,
  });
  const screenFace = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), stageScreenMat);
  screenFace.rotation.y = -Math.PI / 2;
  screenFace.position.set(INT_MAX_X - 0.32, STAGE_TOP_Y + 2.32, CENTER_Z);
  group.add(screenFace);

  // Sculpted 3D Pleated Deep Crimson Velvet Stage Curtains (Real volumetric undulating drapery folds!)
  const curtainH = 6.12;
  const curtainY = STAGE_TOP_Y + curtainH / 2;
  const addPleatedCurtain = (zStart: number, zEnd: number) => {
    const totalW = Math.abs(zEnd - zStart);
    const folds = 6;
    const foldW = totalW / folds;
    const dir = zEnd > zStart ? 1 : -1;
    for (let f = 0; f < folds; f++) {
      const fz = zStart + dir * (f + 0.5) * foldW;
      const depthShift = (f % 2 === 0 ? 0.045 : -0.045);
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(foldW * 0.56, foldW * 0.56, curtainH, 8, 1, false, 0, Math.PI),
        curtainMat
      );
      col.rotation.y = -Math.PI / 2;
      col.scale.set(1, 1, 0.38);
      col.position.set(STAGE_X0 + 0.32 + depthShift, curtainY, fz);
      group.add(col);
    }
    // Backing drape behind pleats so zero light ever leaks between folds
    const backDrape = new THREE.Mesh(new THREE.BoxGeometry(0.12, curtainH, totalW), curtainMat);
    backDrape.position.set(STAGE_X0 + 0.38, curtainY, (zStart + zEnd) / 2);
    group.add(backDrape);
  };
  addPleatedCurtain(-40.42, -37.55); // North stage curtain
  addPleatedCurtain(-33.65, -30.98); // South stage curtain

  // Draped crimson velvet top valance + delicate gold fringe trim spanning full proscenium width
  const stageValance = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.64, INT_W), curtainMat);
  stageValance.position.set(STAGE_X0 + 0.22, 6.84, INT_MID_Z);
  group.add(stageValance);
  const valanceGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.045, INT_W), goldTrimMat);
  valanceGoldTrim.position.set(STAGE_X0 + 0.22, 6.52, INT_MID_Z);
  group.add(valanceGoldTrim);

  // =========================================================================
  // 5. 168 100%-GROUNDED INTERACTIVE AUDITORIUM CHAIRS (6 LIGHTWEIGHT INSTANCED MESHES!)
  //    Every single chair has solid steel legs & floor-bolted foot plates resting at tierY + 0.000m!
  // =========================================================================
  const SEATS_PER_SIDE = 6;
  const TOTAL_SEATS = ROW_COUNT * SEATS_PER_SIDE * 2; // 168 seats (14 rows x 12 seats!)
  const seats: SeatPoint[] = [];

  const seatVelvetMat = new THREE.MeshStandardMaterial({
    color: 0x761028,
    roughness: 0.82,
    metalness: 0.04,
  });
  const seatBlackMat = new THREE.MeshStandardMaterial({
    color: 0x181a20,
    roughness: 0.48,
    metalness: 0.22,
  });
  const seatSteelMat = new THREE.MeshStandardMaterial({
    color: 0x20232b,
    roughness: 0.36,
    metalness: 0.52,
  });

  // Sculpted rounded-arch velvet backrest geometry (authentic cinema/auditorium curve)
  const makeArchBackGeo = (w: number, h: number, depth: number): THREE.ExtrudeGeometry => {
    const hw = w / 2;
    const r = 0.14;
    const sh = new THREE.Shape();
    sh.moveTo(-hw, 0);
    sh.lineTo(hw, 0);
    sh.lineTo(hw, h - r);
    sh.quadraticCurveTo(hw, h, hw - r, h);
    sh.lineTo(-hw + r, h);
    sh.quadraticCurveTo(-hw, h, -hw, h - r);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: false,
      curveSegments: 6,
    });
    geo.rotateY(Math.PI / 2);
    geo.translate(-depth / 2, -h / 2, 0);
    return geo;
  };

  const backGeo = makeArchBackGeo(0.48, 0.65, 0.095);
  const cushionGeo = new THREE.BoxGeometry(0.43, 0.105, 0.46);
  const shellGeo = makeArchBackGeo(0.46, 0.62, 0.045);
  // Full-height floor-to-armrest vertical stanchion leg (height 0.56m -> bottom touches tierY + 0.000m!)
  const legGeo = new THREE.BoxGeometry(0.24, 0.56, 0.046);
  // Floor-bolted steel mounting foot plate (height 0.028m -> bottom sits strictly at tierY + 0.000m!)
  const footGeo = new THREE.BoxGeometry(0.38, 0.028, 0.088);
  // Padded black contoured armrest cap resting squarely on top of stanchion leg
  const armCapGeo = new THREE.BoxGeometry(0.44, 0.062, 0.072);

  const seatBackInst = new THREE.InstancedMesh(backGeo, seatVelvetMat, TOTAL_SEATS);
  const seatCushionInst = new THREE.InstancedMesh(cushionGeo, seatVelvetMat, TOTAL_SEATS);
  const seatShellInst = new THREE.InstancedMesh(shellGeo, seatBlackMat, TOTAL_SEATS);
  const seatLegInst = new THREE.InstancedMesh(legGeo, seatSteelMat, TOTAL_SEATS * 2);
  const seatFootInst = new THREE.InstancedMesh(footGeo, seatSteelMat, TOTAL_SEATS * 2);
  const seatArmInst = new THREE.InstancedMesh(armCapGeo, seatBlackMat, TOTAL_SEATS * 2);

  seatBackInst.name = 'avicenna_seat_backs';
  seatCushionInst.name = 'avicenna_seat_cushions';
  seatShellInst.name = 'avicenna_seat_shells';
  seatLegInst.name = 'avicenna_seat_legs';
  seatFootInst.name = 'avicenna_seat_feet';
  seatArmInst.name = 'avicenna_seat_arms';

  const dummy = new THREE.Object3D();
  let seatIdx = 0;
  let stanchionIdx = 0;

  for (let row = 0; row < ROW_COUNT; row++) {
    const tierY = Number((1.4 - (row + 1) * STEP_DROP).toFixed(3));
    const seatX = 5.68 + row * TIER_DEPTH;
    const aisleX = seatX + 0.16;

    const sides: Array<{ side: 'north' | 'south'; startZ: number; stepZ: number }> = [
      { side: 'north', startZ: -36.92, stepZ: -0.58 },
      { side: 'south', startZ: -34.28, stepZ: 0.58 },
    ];

    for (const sCfg of sides) {
      for (let col = 0; col < SEATS_PER_SIDE; col++) {
        const seatZ = Number((sCfg.startZ + col * sCfg.stepZ).toFixed(3));

        seats.push({
          id: seatIdx,
          row,
          col,
          side: sCfg.side,
          x: seatX,
          y: tierY,
          z: seatZ,
          aisleX,
          aisleZ: CENTER_Z,
          yaw: -Math.PI / 2,
        });

        // 1. Sculpted arched burgundy velvet backrest (reclined comfortably toward -X)
        dummy.position.set(seatX - 0.16, tierY + 0.67, seatZ);
        dummy.rotation.set(0, 0, 0.13);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        seatBackInst.setMatrixAt(seatIdx, dummy.matrix);

        // 2. Plush burgundy seat cushion pan (firmly anchored between twin side stanchions)
        dummy.position.set(seatX + 0.04, tierY + 0.4, seatZ);
        dummy.rotation.set(0, 0, -0.03);
        dummy.updateMatrix();
        seatCushionInst.setMatrixAt(seatIdx, dummy.matrix);

        // 3. Recessed black molded plastic rear backrest shell
        dummy.position.set(seatX - 0.218, tierY + 0.63, seatZ);
        dummy.rotation.set(0, 0, 0.13);
        dummy.updateMatrix();
        seatShellInst.setMatrixAt(seatIdx, dummy.matrix);

        // 4, 5, 6. Grounded Floor-Bolted Left & Right Steel Stanchion Legs + Floor Foot Plates + Armrest Caps
        for (const aDir of [-1, 1]) {
          const az = seatZ + aDir * 0.258;

          // Vertical steel leg touching parquet floor at tierY + 0.000m (center at tierY + 0.28, h = 0.56)
          dummy.position.set(seatX - 0.01, tierY + 0.28, az);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          seatLegInst.setMatrixAt(stanchionIdx, dummy.matrix);

          // Wide floor-bolted base foot plate resting flush at tierY + 0.000m (center at tierY + 0.014, h = 0.028)
          dummy.position.set(seatX + 0.0, tierY + 0.014, az);
          dummy.updateMatrix();
          seatFootInst.setMatrixAt(stanchionIdx, dummy.matrix);

          // Contoured black padded armrest cap seated cleanly atop leg at tierY + 0.585
          dummy.position.set(seatX + 0.02, tierY + 0.585, az);
          dummy.updateMatrix();
          seatArmInst.setMatrixAt(stanchionIdx, dummy.matrix);

          stanchionIdx++;
        }

        seatIdx++;
      }
    }
  }

  [backGeo, cushionGeo, shellGeo].forEach((g) => {
    g.computeBoundingBox();
    g.computeBoundingSphere();
  });

  [seatBackInst, seatCushionInst, seatShellInst, seatLegInst, seatFootInst, seatArmInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingBox();
    inst.computeBoundingSphere();
  });

  group.add(seatBackInst, seatCushionInst, seatShellInst, seatLegInst, seatFootInst, seatArmInst);

  // =========================================================================
  // 6. HIGH-FIDELITY INTERIOR WALLS, ACOUSTIC BAYS, CURTAINED WINDOWS & GALLERY
  // =========================================================================
  const WALL_H = 8.1; // Y: 0.0 -> 8.10m
  const WALL_MID_Y = WALL_H / 2;

  const sideBrickTex = T.hallBrick.clone();
  sideBrickTex.needsUpdate = true;
  sideBrickTex.repeat.set(8.6, 2.5);
  const sideBrickMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sideBrickTex,
    roughness: 0.78,
  });

  // 6a. North Wall (Z = -40.45, facing South +Z)
  const northWall = new THREE.Mesh(new THREE.PlaneGeometry(INT_LEN, WALL_H), sideBrickMat);
  northWall.position.set(INT_MIN_X + INT_LEN / 2, WALL_MID_Y, INT_MIN_Z);
  group.add(northWall);

  // 6b. South Wall (Z = -30.95, facing North -Z)
  const southWall = new THREE.Mesh(new THREE.PlaneGeometry(INT_LEN, WALL_H), sideBrickMat);
  southWall.rotation.y = Math.PI;
  southWall.position.set(INT_MIN_X + INT_LEN / 2, WALL_MID_Y, INT_MAX_Z);
  group.add(southWall);

  // 6c. West Back Wall (X = 3.22, facing East +X) split cleanly around Entrance Doorway (Z: -36.50..-34.70, Y: 1.40..3.66)
  const addWestWallPatch = (w: number, h: number, y: number, z: number) => {
    const t = T.hallBrick.clone();
    t.needsUpdate = true;
    t.repeat.set(Math.max(0.5, w / 3.0), Math.max(0.5, h / 3.0));
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: 0.78 })
    );
    m.rotation.y = Math.PI / 2;
    m.position.set(INT_MIN_X, y, z);
    group.add(m);
  };
  // North of doorway (Z: -40.45..-36.50, width 3.95m)
  addWestWallPatch(3.95, 6.6, 1.4 + 3.3, -38.475);
  // South of doorway (Z: -34.70..-30.95, width 3.75m)
  addWestWallPatch(3.75, 6.6, 1.4 + 3.3, -32.825);
  // Header above doorway (Z: -36.50..-34.70, Y: 3.66..8.00)
  addWestWallPatch(1.82, 4.34, 3.66 + 2.17, CENTER_Z);

  // Crimson velvet entrance doorway valance & draped narrow side curtains inside the hall
  const entValance = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.36, 2.28), curtainMat);
  entValance.position.set(INT_MIN_X + 0.08, 3.78, CENTER_Z);
  group.add(entValance);
  [-1.02, 1.02].forEach((dz) => {
    const entSide = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.42, 0.26), curtainMat);
    entSide.position.set(INT_MIN_X + 0.08, 1.4 + 1.21, CENTER_Z + dz);
    group.add(entSide);
  });

  // Quilted acoustic door backing shown cleanly when Lobby group is culled from far inside the hall
  const backDoorBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(1.82, 2.28),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.avicennaDoor, roughness: 0.58 })
  );
  backDoorBackdrop.rotation.y = Math.PI / 2;
  backDoorBackdrop.position.set(INT_MIN_X + 0.02, 1.4 + 1.14, CENTER_Z);
  backDoorBackdrop.visible = false;
  group.add(backDoorBackdrop);

  // 6d. Tall Vertical Brown-and-Cream Striped Acoustic Wall Bays + Mid-Height Walnut Beams
  const addAcousticBay = (
    x: number,
    z: number,
    width: number,
    rotY: number,
    floorY: number,
    topY: number,
    beamY: number
  ) => {
    const bayH = topY - floorY;
    const bg = new THREE.Group();
    bg.position.set(x, floorY, z);
    bg.rotation.y = rotY;

    const panel = new THREE.Mesh(new THREE.BoxGeometry(width, bayH, 0.075), acousticStripeMat);
    panel.position.set(0, bayH / 2, 0.038);
    bg.add(panel);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(width + 0.16, 0.48, 0.17), walnutBeamMat);
    beam.position.set(0, beamY - floorY, 0.085);
    bg.add(beam);

    group.add(bg);
  };

  // West Back Wall: 2 symmetrical striped acoustic bays flanking the entrance doorway
  addAcousticBay(INT_MIN_X + 0.01, -38.5, 2.25, Math.PI / 2, 1.4, 7.95, 5.15);
  addAcousticBay(INT_MIN_X + 0.01, -32.85, 2.25, Math.PI / 2, 1.4, 7.95, 5.15);

  // North Wall: 3 balanced striped acoustic bays stretching along the 26.7m elongated hall
  addAcousticBay(6.1, INT_MIN_Z + 0.01, 2.15, 0, 1.15, 7.95, 5.15);
  addAcousticBay(17.8, INT_MIN_Z + 0.01, 2.35, 0, 0.4, 7.95, 4.75);
  addAcousticBay(23.7, INT_MIN_Z + 0.01, 3.25, 0, 0.07, 7.15, 4.45);

  // South Wall: 3 matching striped acoustic bays
  addAcousticBay(6.1, INT_MAX_Z - 0.01, 2.15, Math.PI, 1.15, 7.95, 5.15);
  addAcousticBay(19.6, INT_MAX_Z - 0.01, 2.1, Math.PI, 0.25, 7.95, 4.75);
  addAcousticBay(23.8, INT_MAX_Z - 0.01, 2.85, Math.PI, 0.07, 7.15, 4.45);

  // 6e. North Wall Stair-Stepped Diagonal Framed Portrait Collage (14 framed portraits following floor slope!)
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.hallPhotoFrame,
    roughness: 0.46,
  });
  const collageCoords: Array<[number, number]> = [
    [9.4, 4.95],
    [10.0, 4.68],
    [10.6, 4.42],
    [11.2, 4.16],
    [11.8, 3.88],
    [12.5, 3.6],
    [13.2, 3.3],
    [9.7, 4.02],
    [10.4, 3.72],
    [11.1, 3.44],
    [11.8, 3.16],
    [12.6, 2.86],
    [13.4, 2.58],
    [14.2, 2.34],
  ];
  collageCoords.forEach(([fx, fy]) => {
    const pic = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.032), frameMat);
    pic.position.set(fx, fy, INT_MIN_Z + 0.026);
    group.add(pic);
  });

  // 6f. South Wall: 4 Tall Crimson-Curtained Windows with Backlit Glow, Pelmets, Split AC & Fire Extinguisher
  [8.8, 11.4, 14.0, 16.6].forEach((wx) => {
    const winGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.78, 2.65),
      new THREE.MeshStandardMaterial({
        color: 0xeff6ff,
        emissive: 0xcbe4fa,
        emissiveIntensity: 0.36,
        roughness: 0.24,
      })
    );
    winGlow.rotation.y = Math.PI;
    winGlow.position.set(wx, 3.55, INT_MAX_Z - 0.03);
    group.add(winGlow);

    const wCurtain = new THREE.Mesh(new THREE.BoxGeometry(1.88, 2.75, 0.11), curtainMat);
    wCurtain.position.set(wx, 3.5, INT_MAX_Z - 0.095);
    group.add(wCurtain);

    const pelmet = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.28, 0.17), walnutBeamMat);
    pelmet.position.set(wx, 4.92, INT_MAX_Z - 0.125);
    group.add(pelmet);
  });

  // Wall-mounted Split AC above middle South windows
  const splitAc = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.34, 0.28), M.whiteMetal);
  splitAc.position.set(12.7, 5.55, INT_MAX_Z - 0.16);
  group.add(splitAc);

  // Red Fire Extinguisher mounted between South windows
  const extMat = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.3, metalness: 0.35 });
  const extBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.5, 10), extMat);
  extBody.position.set(15.3, 3.25, INT_MAX_Z - 0.12);
  group.add(extBody);

  // Tall White Standing Split AC Cabinet in North-West Rear Corner
  const standingAc = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.92, 0.58), M.whiteMetal);
  standingAc.position.set(3.56, 1.4 + 0.96, INT_MIN_Z + 0.38);
  group.add(standingAc);

  // 3 Pairs of Angled Black PA Speakers along North & South Walls
  [8.4, 15.2, 21.6].forEach((sx) => {
    const spN = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.52, 0.36), M.darkMetal);
    spN.position.set(sx, 4.85, INT_MIN_Z + 0.22);
    spN.rotation.y = 0.26;
    group.add(spN);

    const spS = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.52, 0.36), M.darkMetal);
    spS.position.set(sx, 4.85, INT_MAX_Z - 0.22);
    spS.rotation.y = -0.26;
    group.add(spS);
  });

  // =========================================================================
  // 7. GRAND STEPPED CEILING, 5 LINEAR LED ROWS, FANS, PROJECTOR & 3 POINT LIGHTS
  // =========================================================================
  // High rear/mid ceiling (X: 3.22..22.80, Y = 7.95m)
  const mainCeil = new THREE.Mesh(new THREE.BoxGeometry(19.62, 0.14, INT_W + 0.1), ceilingMat);
  mainCeil.position.set(13.01, 8.02, INT_MID_Z);
  group.add(mainCeil);

  // Stepped lower front/stage ceiling soffit (X: 22.80..29.95, Y = 7.15m)
  const frontCeil = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, INT_W + 0.1), ceilingMat);
  frontCeil.position.set(26.38, 7.22, INT_MID_Z);
  group.add(frontCeil);
  const ceilStepDrop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.84, INT_W + 0.1), ceilingMat);
  ceilStepDrop.position.set(22.8, 7.58, INT_MID_Z);
  group.add(ceilStepDrop);

  // 5 Longitudinal Ceiling Recessed LED Strip Rows + Vents + Sleek White Ceiling Fans (Photo 4!)
  const ledRowZs = [-39.25, -37.45, -35.65, -33.85, -32.05];
  ledRowZs.forEach((lz) => {
    [6.4, 10.6, 14.8, 19.0].forEach((lx) => {
      const fix = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.035, 0.24), ledStripMat);
      fix.position.set(lx, 7.93, lz);
      group.add(fix);
    });
    // Dark ceiling air-vent grilles
    [8.5, 16.9].forEach((vx) => {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.028, 0.44), M.darkMetal);
      vent.position.set(vx, 7.93, lz);
      group.add(vent);
    });
    // Sleek white cross-blade ceiling fan accent seen in the upper ceiling photo
    const fanG = new THREE.Group();
    fanG.position.set(12.7, 7.82, lz);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.02, 0.09), M.whiteMetal);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.72), M.whiteMetal);
    fanG.rotation.y = Math.PI / 4;
    fanG.add(b1, b2);
    group.add(fanG);
  });

  // Ceiling-Mounted White Video Projector (centered at X = 21.4)
  const projPole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.82, 8), M.darkMetal);
  projPole.position.set(21.4, 7.54, CENTER_Z);
  group.add(projPole);
  const projBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.42), M.whiteMetal);
  projBody.position.set(21.4, 7.1, CENTER_Z);
  group.add(projBody);
  const projLens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 10), M.darkMetal);
  projLens.rotation.z = Math.PI / 2;
  projLens.position.set(21.67, 7.1, CENTER_Z);
  group.add(projLens);

  // 3 Balanced Unshadowed Interior PointLights spanning the elongated 27m theater!
  const hallRearLight = new THREE.PointLight(0xfff1dc, 1.65, 24, 1.15);
  hallRearLight.position.set(8.6, 7.2, CENTER_Z);
  group.add(hallRearLight);
  lights.push(hallRearLight);

  const hallMidLight = new THREE.PointLight(0xfff2e0, 1.8, 26, 1.12);
  hallMidLight.position.set(16.8, 7.2, CENTER_Z);
  group.add(hallMidLight);
  lights.push(hallMidLight);

  const stageSpotLight = new THREE.PointLight(0xffe7c4, 1.85, 22, 1.15);
  stageSpotLight.position.set(25.2, 6.25, CENTER_Z);
  group.add(stageSpotLight);
  lights.push(stageSpotLight);

  // =========================================================================
  // 8. 3D ANIMATED DIMENSIONAL STAGE PORTAL RIG (Hidden until player sits!)
  // =========================================================================
  const portalRoot = new THREE.Group();
  portalRoot.name = 'avicenna_stage_portal';
  portalRoot.position.set(INT_MAX_X - 2.35, STAGE_TOP_Y + 2.3, CENTER_Z);
  portalRoot.rotation.y = -Math.PI / 2;
  portalRoot.visible = false;
  portalRoot.scale.setScalar(0.001);

  // Deep cosmic backing disc behind vortex so cyan-violet spirals pop with crisp cinema contrast
  const portalVoidDisc = new THREE.Mesh(
    new THREE.CircleGeometry(2.12, 48),
    new THREE.MeshBasicMaterial({
      color: 0x050b24,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    })
  );
  portalVoidDisc.position.z = -0.04;
  portalRoot.add(portalVoidDisc);

  const vortexMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpen: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpen;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;

        float angle = atan(p.y, p.x);
        float spiral1 = sin(angle * 6.0 - r * 14.0 + uTime * 7.2) * 0.5 + 0.5;
        float spiral2 = cos(angle * 4.0 + r * 10.0 - uTime * 5.1) * 0.5 + 0.5;
        float wave = mix(spiral1, spiral2, 0.45);

        float core = exp(-r * r * 5.2);
        float rim = smoothstep(0.68, 0.90, r) * (1.0 - smoothstep(0.90, 1.0, r));
        float tunnel = smoothstep(1.0, 0.12, r) * (0.45 + 0.55 * wave);

        vec3 cyanCol = vec3(0.22, 0.85, 1.0);
        vec3 violetCol = vec3(0.62, 0.36, 1.0);
        vec3 whiteCore = vec3(0.92, 0.98, 1.0);

        vec3 col = mix(violetCol, cyanCol, spiral1);
        col = mix(col, whiteCore, core * 0.88 + rim * 0.65);

        float alpha = clamp((tunnel * 0.85 + core * 0.95 + rim * 1.15) * uOpen, 0.0, 1.0);
        gl_FragColor = vec4(col * (1.15 + core * 0.9), alpha);
      }
    `,
  });

  const vortexDisc = new THREE.Mesh(new THREE.CircleGeometry(2.15, 48), vortexMat);
  portalRoot.add(vortexDisc);

  const outerRingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.2,
    roughness: 0.2,
    metalness: 0.5,
  });
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.085, 12, 48), outerRingMat);
  outerRing.position.z = 0.05;
  portalRoot.add(outerRing);

  const innerRingMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 2.0,
    roughness: 0.22,
    metalness: 0.45,
  });
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.055, 10, 42), innerRingMat);
  innerRing.position.z = 0.12;
  portalRoot.add(innerRing);

  const SPARK_COUNT = 28;
  const sparkGeo = new THREE.OctahedronGeometry(0.085, 0);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xbaf2ff,
    transparent: true,
    opacity: 0.92,
  });
  const sparksMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
  sparksMesh.name = 'avicenna_portal_sparks';
  sparksMesh.frustumCulled = false;
  portalRoot.add(sparksMesh);

  group.add(portalRoot);

  const portalLight = new THREE.PointLight(0x56d8ff, 0, 26, 1.25);
  portalLight.position.set(INT_MAX_X - 2.3, STAGE_TOP_Y + 2.3, CENTER_Z);
  portalLight.visible = false;
  group.add(portalLight);

  scene.add(group);

  return {
    group,
    exteriorShell,
    walkableMeshes,
    seatInteractiveMeshes: [seatBackInst, seatCushionInst, seatShellInst],
    seats,
    lights,
    backDoorBackdrop,
    stageScreenMat,
    portalRig: {
      root: portalRoot,
      vortexMat,
      outerRing,
      innerRing,
      sparksMesh,
      sparkCount: SPARK_COUNT,
      portalLight,
    },
  };
}
