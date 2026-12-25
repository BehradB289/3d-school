import * as THREE from 'three';
import { buildSeatHitboxMesh, createRailSegment } from '../geometryHelpers';
import type { SchoolMaterials } from '../materials';
import type { SchoolTextures } from '../textures';
import type { LightSlotConfig, SeatPoint } from '../types';

export interface SlidingGlassDoorRig {
  northLeaf: THREE.Group;
  southLeaf: THREE.Group;
  northClosedZ: number;
  southClosedZ: number;
  maxSlide: number;
  centerX: number;
  centerY: number;
  centerZ: number;
}

export interface SingleSwingDoorRig {
  pivot: THREE.Group;
  centerX: number;
  centerY: number;
  centerZ: number;
}

export interface BasementCentralResult {
  group: THREE.Group;
  exteriorStairsGroup: THREE.Group;
  slidingDoorsPortalGroup: THREE.Group;
  basementInteriorOccluder: THREE.Mesh;
  basementExteriorOccluder: THREE.Mesh;
  sadraDoorPortalGroup: THREE.Group;
  walkableMeshes: THREE.Object3D[];
  slidingDoors: SlidingGlassDoorRig;
  sadraDoor: SingleSwingDoorRig;
  lightConfigs: LightSlotConfig[];
  seats: SeatPoint[];
  seatHitboxMesh: THREE.InstancedMesh | null;
}

/**
 * Builds the complete Basement Central Wing (`زیرزمین و بخش مرکزی حوزه مرکزی`) 1:1 with reference photos 079..096:
 * 1. Dual Lobby Descending Flights (BOTH Left X:-5.75..-3.35 AND Right X:+0.35..+2.75) descending North onto
 *    ONE full-width checkered mid-landing (X:-5.75..+2.75, Z:-42.45..-40.40, Y=0.00), converging into a
 *    wide Central Descending Flight (X:-3.15..+0.15, Z:-40.40..-36.80, Y:0.00 -> -1.40) directly under the lobby grand stairs!
 * 2. Exterior Descending Stairs (`حوزه مرکزی`, X:-13.55..-10.50, Z:-26.55..-24.55) -> Automatic Black-Framed
 *    Double Glass Sliding Doors mounted FLUSH at the SW corner against South Wall Z=-24.50 (ZERO South stub!).
 * 3. Symmetric Left (East) Corridor (`X:+2.80..+10.20, Z:-36.80..-34.10`: `سرویس بهداشتی همکاران`, `کتاب خاموش‌ترین فریاد دانایی`,
 *    `مقدمتان گلباران` roll-up banner, folded ping-pong table + stepladder) with Bank ATM cleanly at the corridor head corner!
 * 4. Symmetric Right (West / Sadra) Corridor (`X:-25.20..-10.50, Z:-36.80..-34.10`: `واحد مشاوره`, `امور عمومی و پشتیبانی`,
 *    far-west 4-chair lounge) leading directly to animated `سالن جلسات صدرا • 2P13` portal door at X=-16.20, Z=-36.80!
 * 5. Isolated Portal Door Groups (`slidingDoorsPortalGroup` & `sadraDoorPortalGroup`) so doors NEVER vanish or turn black!
 */
export function buildBasementCentral(
  T: SchoolTextures,
  M: SchoolMaterials
): BasementCentralResult {
  const group = new THREE.Group();
  group.name = 'zone_basement_central';

  const exteriorStairsGroup = new THREE.Group();
  exteriorStairsGroup.name = 'zone_basement_exterior_stairs';

  const slidingDoorsPortalGroup = new THREE.Group();
  slidingDoorsPortalGroup.name = 'portal_basement_sliding_doors';

  const sadraDoorPortalGroup = new THREE.Group();
  sadraDoorPortalGroup.name = 'portal_sadra_door';

  const walkableMeshes: THREE.Object3D[] = [];
  const lightConfigs: LightSlotConfig[] = [];
  const seats: SeatPoint[] = [];

  const FLOOR_Y = -1.4;
  const CEIL_Y = 1.06;
  const WALL_H = CEIL_Y - FLOOR_Y; // 2.46m accurate low basement hall clear height
  const CORR_CEIL_Y = 0.92;
  const CORR_WALL_H = CORR_CEIL_Y - FLOOR_Y; // 2.32m accurate low corridor clear height
  const ALCOVE_CEIL_Y = 0.88; // 2.28m dropped wood-slat alcove clear height

  // =========================================================================
  // 1. SHARED BASEMENT MATERIALS
  // =========================================================================
  const marbleFloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.basementMarbleFloor,
    roughness: 0.24,
    metalness: 0.06,
  });

  const corrFloorTex = T.basementMarbleFloor.clone();
  corrFloorTex.needsUpdate = true;
  corrFloorTex.repeat.set(5.2, 1.3);
  const corrFloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: corrFloorTex,
    roughness: 0.24,
    metalness: 0.06,
  });

  const leftCorrFloorTex = T.basementMarbleFloor.clone();
  leftCorrFloorTex.needsUpdate = true;
  leftCorrFloorTex.repeat.set(2.8, 1.3);
  const leftCorrFloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: leftCorrFloorTex,
    roughness: 0.24,
    metalness: 0.06,
  });

  const landingTileMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.basementLandingTiles,
    roughness: 0.42,
    metalness: 0.04,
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
    roughness: 0.62,
    metalness: 0.02,
  });

  const corrTileWallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.corridorTile,
    roughness: 0.42,
    metalness: 0.05,
  });

  const acousticCeilMat = new THREE.MeshStandardMaterial({
    color: 0xf4f6f8,
    roughness: 0.88,
    metalness: 0.0,
  });

  const ledPanelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xf6fbff,
    emissiveIntensity: 1.22,
    roughness: 0.18,
  });

  const espressoMat = new THREE.MeshStandardMaterial({
    color: 0x2d1e17,
    roughness: 0.48,
    metalness: 0.06,
  });

  const creamDoorMat = new THREE.MeshStandardMaterial({
    color: 0xe3d2b9,
    roughness: 0.48,
    metalness: 0.04,
  });

  const whiteDoorMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.42,
    metalness: 0.08,
  });

  const blackAlumMat = new THREE.MeshStandardMaterial({
    color: 0x181c22,
    roughness: 0.34,
    metalness: 0.55,
  });

  const clearGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    roughness: 0.08,
    metalness: 0.18,
    side: THREE.DoubleSide,
  });

  const whiteRailMat = new THREE.MeshStandardMaterial({
    color: 0xdce2e8,
    roughness: 0.24,
    metalness: 0.44,
  });

  const indoorLeafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.leafGreen,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.76,
  });

  const blackLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x1e2024,
    roughness: 0.38,
    metalness: 0.08,
  });

  const addStripedWall = (
    parent: THREE.Group,
    length: number,
    x: number,
    z: number,
    rotY: number,
    height = WALL_H,
    baseY = FLOOR_Y
  ) => {
    const tex = T.basementStripeWall.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, length / 1.9), 1);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(length, height),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, roughness: 0.54, metalness: 0.04 })
    );
    mesh.position.set(x, baseY + height / 2, z);
    mesh.rotation.y = rotY;
    parent.add(mesh);
  };

  const addVerticalPanelWall = (
    parent: THREE.Group,
    length: number,
    x: number,
    z: number,
    rotY: number,
    height = WALL_H,
    baseY = FLOOR_Y
  ) => {
    const tex = T.basementVerticalPanel.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, length / 2.2), 1);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(length, height),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, roughness: 0.56, metalness: 0.03 })
    );
    mesh.position.set(x, baseY + height / 2, z);
    mesh.rotation.y = rotY;
    parent.add(mesh);
  };

  const addShadowBoxFrame = (
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    rotY: number,
    w = 0.72,
    h = 0.96,
    tint = 0xf4efe6
  ) => {
    const fg = new THREE.Group();
    fg.position.set(x, y, z);
    fg.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.04), blackAlumMat);
    fg.add(frame);
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ color: tint, map: T.posterGallery, roughness: 0.5 })
    );
    art.position.z = 0.023;
    fg.add(art);
    parent.add(fg);
  };

  const addPottedPlant = (
    parent: THREE.Group,
    x: number,
    z: number,
    height = 1.05,
    potColor = 0xd6d3ce
  ) => {
    const pg = new THREE.Group();
    pg.position.set(x, FLOOR_Y, z);
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.12, 0.34, 12),
      new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.65 })
    );
    pot.position.y = 0.17;
    pg.add(pot);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.028, height * 0.55, 6),
      espressoMat
    );
    stem.position.y = 0.34 + height * 0.24;
    pg.add(stem);
    for (let k = 0; k < 3; k++) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.54, height * 0.68), indoorLeafMat);
      card.position.y = 0.38 + height * 0.38;
      card.rotation.y = (k * Math.PI) / 3 + 0.25;
      pg.add(card);
    }
    parent.add(pg);
  };

  const addOfficeDoor = (
    parent: THREE.Group,
    x: number,
    z: number,
    rotY: number,
    plaqueTex: THREE.CanvasTexture | null,
    doorMat: THREE.Material = creamDoorMat,
    width = 0.96,
    doorHeight = 2.02
  ) => {
    const dg = new THREE.Group();
    dg.position.set(x, FLOOR_Y, z);
    dg.rotation.y = rotY;
    const h = doorHeight;
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, h + 0.06, 0.08), espressoMat);
    jamb.position.set(0, (h + 0.06) / 2, 0.01);
    dg.add(jamb);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(width, h, 0.05), doorMat);
    leaf.position.set(0, h / 2, 0.04);
    dg.add(leaf);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.045), M.chrome);
    handle.position.set(-width / 2 + 0.12, 0.98, 0.08);
    dg.add(handle);
    if (plaqueTex) {
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(0.64, 0.16),
        new THREE.MeshStandardMaterial({ color: 0xffffff, map: plaqueTex, roughness: 0.36 })
      );
      plaque.position.set(0, h + 0.16, 0.06);
      dg.add(plaque);
    }
    parent.add(dg);
  };

  // =========================================================================
  // 2. EXTERIOR BASEMENT ENTRANCE STAIRS (`حوزه مرکزی`, X: -13.55..-10.50, Z: -26.55..-24.55)
  // =========================================================================
  const EXT_Z_MIN = -26.55;
  const EXT_Z_MAX = -24.55;
  const EXT_Z_MID = (EXT_Z_MIN + EXT_Z_MAX) / 2; // -25.55
  const EXT_W = EXT_Z_MAX - EXT_Z_MIN; // 2.00m

  const extSteps = 8;
  const extStartX = -13.55;
  const extEndX = -11.1;
  const extRun = (extEndX - extStartX) / extSteps;
  const extDrop = 1.4 / extSteps;

  // Solid top apron riser sealing X = -13.55 edge from Y = 0.0 down into first step (ZERO see-through slit!)
  const extTopSeal = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, EXT_W + 0.02), stoneRiserMat);
  extTopSeal.position.set(extStartX - 0.04, -0.14, EXT_Z_MID);
  exteriorStairsGroup.add(extTopSeal);

  for (let s = 0; s < extSteps; s++) {
    const stepTopY = -(s + 1) * extDrop;
    const sx = extStartX + (s + 0.5) * extRun;
    const riserH = Math.max(0.18, stepTopY - FLOOR_Y + 0.04);
    const riser = new THREE.Mesh(new THREE.BoxGeometry(extRun + 0.06, riserH, EXT_W + 0.02), stoneRiserMat);
    riser.position.set(sx - 0.015, FLOOR_Y + riserH / 2, EXT_Z_MID);
    riser.receiveShadow = true;
    exteriorStairsGroup.add(riser);

    const tread = new THREE.Mesh(new THREE.BoxGeometry(extRun + 0.03, 0.028, EXT_W - 0.02), stairTurfMat);
    tread.position.set(sx, stepTopY - 0.014, EXT_Z_MID);
    tread.receiveShadow = true;
    exteriorStairsGroup.add(tread);
    walkableMeshes.push(tread);
  }

  // Bottom exterior tiled landing directly in front of the automatic glass sliding doors (X: -11.10..-10.50)
  const extLanding = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, EXT_W + 0.04), marbleFloorMat);
  extLanding.position.set(-10.8, FLOOR_Y - 0.04, EXT_Z_MID);
  extLanding.receiveShadow = true;
  exteriorStairsGroup.add(extLanding);
  walkableMeshes.push(extLanding);

  // Exterior stairwell white ceramic retaining walls + stone coping caps + CLEAN non-clipping guardrails & wall-mounted handrails!
  [EXT_Z_MIN - 0.07, EXT_Z_MAX + 0.07].forEach((wz, idx) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(3.08, 1.56, 0.14), corrTileWallMat);
    wall.position.set(-12.06, FLOOR_Y + 0.78, wz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    exteriorStairsGroup.add(wall);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(3.14, 0.09, 0.22), M.stoneCurb);
    cap.position.set(-12.06, 0.12, wz);
    exteriorStairsGroup.add(cap);

    // Top horizontal perimeter guardrail mounted cleanly ON TOP of the stone coping (never pokes through walls!)
    exteriorStairsGroup.add(
      createRailSegment(
        new THREE.Vector3(-13.52, 0.96, wz),
        new THREE.Vector3(-10.62, 0.96, wz),
        0.024,
        blackAlumMat
      )
    );
    exteriorStairsGroup.add(
      createRailSegment(
        new THREE.Vector3(-13.52, 0.56, wz),
        new THREE.Vector3(-10.62, 0.56, wz),
        0.016,
        blackAlumMat
      )
    );
    [-13.5, -12.06, -10.64].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.82, 8), blackAlumMat);
      post.position.set(px, 0.165 + 0.41, wz);
      exteriorStairsGroup.add(post);
    });

    // Sleek wall-mounted inner descending handrail bolted to the interior face of the ceramic retaining wall
    const innerZ = idx === 0 ? EXT_Z_MIN + 0.065 : EXT_Z_MAX - 0.065;
    const bracketDir = idx === 0 ? -1 : 1;
    exteriorStairsGroup.add(
      createRailSegment(
        new THREE.Vector3(-13.45, -0.05, innerZ),
        new THREE.Vector3(-11.08, FLOOR_Y + 0.78, innerZ),
        0.02,
        blackAlumMat
      )
    );
    [-13.25, -12.25, -11.25].forEach((bx) => {
      const t = (bx - -13.45) / (-11.08 - -13.45);
      const by = -0.05 + t * (FLOOR_Y + 0.78 - -0.05);
      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.08), blackAlumMat);
      brk.position.set(bx, by, innerZ + bracketDir * 0.035);
      exteriorStairsGroup.add(brk);
    });
  });

  // Official Overhead Plaque above Exterior Basement Entrance (`حوزه مرکزی`) — cleanly sized & elevated so ZERO wall clipping!
  const extPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.74, 2.16),
    [
      M.darkMetal,
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.basementSign, roughness: 0.42 }),
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
    ]
  );
  extPlaque.position.set(-10.58, 1.82, EXT_Z_MID);
  exteriorStairsGroup.add(extPlaque);

  // =========================================================================
  // 3. ISOLATED PORTAL: AUTOMATIC BLACK-FRAMED DOUBLE GLASS SLIDING DOORS (FLUSH AT SW CORNER!)
  //    X = -10.50, Z = -26.55..-24.55 (South Jamb touches South Wall Z = -24.50 directly!)
  // =========================================================================
  const doorH = 2.12;
  const topTrack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, EXT_W + 0.12), blackAlumMat);
  topTrack.position.set(-10.5, FLOOR_Y + doorH + 0.08, EXT_Z_MID);
  slidingDoorsPortalGroup.add(topTrack);

  [EXT_Z_MIN - 0.03, EXT_Z_MAX + 0.03].forEach((jz) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.24, doorH + 0.16, 0.07), blackAlumMat);
    jamb.position.set(-10.5, FLOOR_Y + (doorH + 0.16) / 2, jz);
    slidingDoorsPortalGroup.add(jamb);
  });

  // Seamless transom fill spanning cleanly from topTrack (+0.88) into upper brick facade (+1.44) — ZERO gap and ZERO hanging bar!
  const doorTransom = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, EXT_W + 0.14), espressoMat);
  doorTransom.position.set(-10.5, 1.16, EXT_Z_MID);
  slidingDoorsPortalGroup.add(doorTransom);

  const emblemMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.uniGlassEmblem,
    transparent: true,
    alphaTest: 0.12,
    side: THREE.DoubleSide,
    roughness: 0.3,
  });

  const buildSlidingGlassLeaf = (leafW: number, handleSide: 1 | -1): THREE.Group => {
    const leaf = new THREE.Group();
    const t = 0.048;
    const fw = 0.055;
    const stileA = new THREE.Mesh(new THREE.BoxGeometry(t, doorH, fw), blackAlumMat);
    stileA.position.set(0, doorH / 2, -leafW / 2 + fw / 2);
    leaf.add(stileA);
    const stileB = new THREE.Mesh(new THREE.BoxGeometry(t, doorH, fw), blackAlumMat);
    stileB.position.set(0, doorH / 2, leafW / 2 - fw / 2);
    leaf.add(stileB);
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(t, 0.14, leafW), blackAlumMat);
    botRail.position.set(0, 0.07, 0);
    leaf.add(botRail);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(t, 0.08, leafW), blackAlumMat);
    topRail.position.set(0, doorH - 0.04, 0);
    leaf.add(topRail);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(leafW - fw * 2, doorH - 0.22), clearGlassMat);
    glass.rotation.y = Math.PI / 2;
    glass.position.set(0, 0.14 + (doorH - 0.22) / 2, 0);
    leaf.add(glass);

    const emblem = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), emblemMat);
    emblem.rotation.y = Math.PI / 2;
    emblem.position.set(0.015, 1.46, 0);
    leaf.add(emblem);
    const emblemOut = emblem.clone();
    emblemOut.position.x = -0.015;
    leaf.add(emblemOut);

    [-0.045, 0.045].forEach((hx) => {
      const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 8), M.chrome);
      pull.position.set(hx, 1.08, handleSide * (leafW / 2 - 0.095));
      leaf.add(pull);
    });
    return leaf;
  };

  const leafW = EXT_W / 2; // 1.00m each
  const northClosedZ = EXT_Z_MID - leafW / 2; // -26.05
  const southClosedZ = EXT_Z_MID + leafW / 2; // -25.05

  const northLeaf = buildSlidingGlassLeaf(leafW, 1);
  northLeaf.position.set(-10.52, FLOOR_Y, northClosedZ);
  slidingDoorsPortalGroup.add(northLeaf);

  const southLeaf = buildSlidingGlassLeaf(leafW, -1);
  southLeaf.position.set(-10.48, FLOOR_Y, southClosedZ);
  slidingDoorsPortalGroup.add(southLeaf);

  // Frosted Portal Occluders (NEVER black! Soft warm marble inside when culled from outside, soft daylight outside when culled!)
  const basementInteriorOccluder = new THREE.Mesh(
    new THREE.PlaneGeometry(EXT_W - 0.06, doorH - 0.04),
    new THREE.MeshBasicMaterial({ color: 0xe6e2da, side: THREE.FrontSide })
  );
  basementInteriorOccluder.rotation.y = -Math.PI / 2;
  basementInteriorOccluder.position.set(-10.38, FLOOR_Y + doorH / 2, EXT_Z_MID);
  basementInteriorOccluder.visible = false;
  slidingDoorsPortalGroup.add(basementInteriorOccluder);

  const basementExteriorOccluder = new THREE.Mesh(
    new THREE.PlaneGeometry(EXT_W - 0.06, doorH - 0.04),
    new THREE.MeshBasicMaterial({ color: 0xdbeafe, side: THREE.FrontSide })
  );
  basementExteriorOccluder.rotation.y = Math.PI / 2;
  basementExteriorOccluder.position.set(-10.62, FLOOR_Y + doorH / 2, EXT_Z_MID);
  basementExteriorOccluder.visible = false;
  slidingDoorsPortalGroup.add(basementExteriorOccluder);

  const slidingDoors: SlidingGlassDoorRig = {
    northLeaf,
    southLeaf,
    northClosedZ,
    southClosedZ,
    maxSlide: 0.78,
    centerX: -10.5,
    centerY: FLOOR_Y,
    centerZ: EXT_Z_MID,
  };

  // =========================================================================
  // 4. DUAL-SIDE LOBBY DESCENDING STAIRS -> FULL-WIDTH CHECKERED LANDING -> CENTRAL BASEMENT FLIGHT!
  //    (1:1 match to Photos 079, 080, 082: BOTH Left & Right lobby flights descend to checkered landing Y=0.00,
  //     then converge into the wide Central Descending Flight directly under the lobby grand stairs!)
  // =========================================================================
  // 4a. Left & Right Lobby Descending Flights (X: -5.75..-3.35 & X: +0.35..+2.75, Z: -37.2..-40.4, Y: +1.40 -> 0.00)
  const sideSteps = 8;
  const sideRun = 3.2 / sideSteps;
  const sideDrop = 1.4 / sideSteps;

  [
    { cx: -4.55, wallRailX: -5.71, wallFaceX: -5.79, innerRailX: -3.38 },
    { cx: 1.55, wallRailX: 2.71, wallFaceX: 2.79, innerRailX: 0.38 },
  ].forEach(({ cx, wallRailX, wallFaceX, innerRailX }) => {
    const isWest = wallRailX < -1.5;
    // Solid vertical stone apron sealing the Lobby floor edge down solidly into the stair structure (flush below Y=1.40)
    const topApron = new THREE.Mesh(new THREE.BoxGeometry(2.40, 0.38, 0.14), stoneRiserMat);
    topApron.position.set(cx, 1.19, -37.2);
    group.add(topApron);

    for (let s = 0; s < sideSteps; s++) {
      const yTop = 1.4 - (s + 1) * sideDrop;
      const zPos = -37.2 - (s + 0.5) * sideRun;
      const treadH = 0.032;
      // Riser stops strictly at yTop - treadH (flush UNDERNEATH the turf tread) and narrows 2cm each side so zero coplanar z-fighting!
      const riserTopY = yTop - treadH;
      const riserH = Math.max(0.24, riserTopY - FLOOR_Y);
      const riser = new THREE.Mesh(new THREE.BoxGeometry(2.38, riserH, sideRun + 0.04), stoneRiserMat);
      riser.position.set(cx, FLOOR_Y + riserH / 2, zPos + 0.015);
      group.add(riser);

      const tread = new THREE.Mesh(new THREE.BoxGeometry(2.44, treadH, sideRun + 0.02), stairTurfMat);
      tread.position.set(cx, yTop - treadH / 2, zPos + 0.012);
      group.add(tread);
      walkableMeshes.push(tread);
    }

    // Outer wall-mounted white steel handrail anchored cleanly with horizontal brackets & wall flange plates!
    const railStart = new THREE.Vector3(wallRailX, 1.4 + 0.88, -37.26);
    const railEnd = new THREE.Vector3(wallRailX, 0.0 + 0.88, -40.34);
    group.add(createRailSegment(railStart, railEnd, 0.028, whiteRailMat));
    [0.05, 0.35, 0.65, 0.95].forEach((t) => {
      const py = 1.4 * (1 - t) + 0.88;
      const pz = -37.26 + t * (-40.34 - -37.26);
      const bracketX = (wallRailX + wallFaceX) / 2;
      const bracket = new THREE.Mesh(
        new THREE.BoxGeometry(Math.abs(wallFaceX - wallRailX) + 0.02, 0.036, 0.036),
        whiteRailMat
      );
      bracket.position.set(bracketX, py, pz);
      group.add(bracket);
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.022, 10), whiteRailMat);
      flange.rotation.z = Math.PI / 2;
      flange.position.set(wallFaceX + (isWest ? 0.011 : -0.011), py, pz);
      group.add(flange);
    });

    // Inner sleek white handrail guarding the drop into the central descending stairwell!
    [0.88, 0.56, 0.28].forEach((hOff, rIdx) => {
      group.add(
        createRailSegment(
          new THREE.Vector3(innerRailX, 1.4 + hOff, -37.22),
          new THREE.Vector3(innerRailX, 0.0 + hOff, -40.42),
          rIdx === 0 ? 0.034 : 0.02,
          whiteRailMat
        )
      );
    });
    for (let p = 0; p <= 3; p++) {
      const t = p / 3;
      const py = 1.4 - t * 1.4;
      const pz = -37.25 - t * 3.15;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.9, 8), whiteRailMat);
      post.position.set(innerRailX, py + 0.45, pz);
      group.add(post);
    }
  });

  // 4b. Full-Width Checkered Ceramic Mid-Landing (X: -5.75..+2.75, Z: -42.52..-40.405, Y = 0.00 — Photos 079 & 082!)
  const midLandingMesh = new THREE.Mesh(new THREE.BoxGeometry(8.58, 0.16, 2.12), landingTileMat);
  midLandingMesh.position.set(-1.5, -0.08, -41.465);
  midLandingMesh.receiveShadow = true;
  group.add(midLandingMesh);
  walkableMeshes.push(midLandingMesh);

  // Solid ceramic plinth walls sealing dead space strictly BENEATH LEFT & RIGHT ends of midLandingMesh (Y: -1.40..-0.16)
  [
    { xMin: -5.78, xMax: -3.28 },
    { xMin: 0.28, xMax: 2.78 },
  ].forEach(({ xMin, xMax }) => {
    const pw = xMax - xMin;
    const pcx = (xMin + xMax) / 2;
    const subPlinth = new THREE.Mesh(new THREE.BoxGeometry(pw, 1.24, 2.08), corrTileWallMat);
    subPlinth.position.set(pcx, FLOOR_Y + 0.62, -41.44);
    group.add(subPlinth);
  });

  // Full-depth Ceramic Tiled North & Outer Side Stairwell Backing Walls (recessed cleanly BEHIND finished Lobby panels at Z=-42.54 / X=-5.79,+2.79 so ZERO z-fighting!)
  const midNorthWall = new THREE.Mesh(new THREE.BoxGeometry(8.86, 4.5, 0.12), corrTileWallMat);
  midNorthWall.position.set(-1.5, 0.85, -42.74);
  group.add(midNorthWall);
  [-5.92, 2.92].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 6.4, 5.92), corrTileWallMat);
    sw.position.set(sx, 1.8, -39.68);
    group.add(sw);
  });
  // Underside ceiling panel directly beneath ONLY the Lobby grand mid-landing (width 3.48m, never juts across side descending flights!)
  const midLandingCeil = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.1, 2.02), acousticCeilMat);
  midLandingCeil.position.set(-1.5, 2.94, -41.58);
  group.add(midLandingCeil);

  // 4c. Central Wide Descending Flight into Basement Central Hall (X: -3.15..+0.15, Z: -40.40..-36.80, Y: 0.00 -> -1.40!)
  // Solid vertical stone apron sealing strictly beneath the mid-landing edge (Y: -1.40..-0.16) so ZERO see-through slits or protruding lip!
  const centralTopSeal = new THREE.Mesh(new THREE.BoxGeometry(3.32, 1.24, 0.14), stoneRiserMat);
  centralTopSeal.position.set(-1.5, FLOOR_Y + 0.62, -40.42);
  group.add(centralTopSeal);

  const centralSteps = 9;
  const centralRun = 3.6 / centralSteps;
  const centralDrop = 1.4 / centralSteps;
  for (let s = 0; s < centralSteps; s++) {
    const yTop = -(s + 1) * centralDrop;
    const zPos = -40.4 + (s + 0.5) * centralRun;
    const treadH = 0.032;
    const riserTopY = yTop - treadH;
    // Riser fits strictly UNDERNEATH the turf tread (never overlaps or exceeds yTop!) and inside flankWalls (-3.15..+0.15)
    if (riserTopY > FLOOR_Y + 0.01) {
      const riserH = riserTopY - FLOOR_Y;
      const riser = new THREE.Mesh(new THREE.BoxGeometry(3.26, riserH, centralRun + 0.04), stoneRiserMat);
      riser.position.set(-1.5, FLOOR_Y + riserH / 2, zPos - 0.015);
      group.add(riser);
    }

    const tread = new THREE.Mesh(new THREE.BoxGeometry(3.29, treadH, centralRun + 0.04), stairTurfMat);
    tread.position.set(-1.5, yTop - treadH / 2, zPos - 0.01);
    group.add(tread);
    walkableMeshes.push(tread);
  }

  // Solid side flank walls & crisp white 3-bar tubular handrails framing the Central Descending Flight (Photos 080 & 085!)
  [-3.26, 0.26].forEach((fx) => {
    const flankWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, WALL_H + 0.18, 3.74), corrTileWallMat);
    flankWall.position.set(fx, FLOOR_Y + (WALL_H + 0.18) / 2, -38.6);
    group.add(flankWall);
    const flankCap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 3.78), acousticCeilMat);
    flankCap.position.set(fx, FLOOR_Y + WALL_H + 0.19, -38.6);
    group.add(flankCap);

    const rx = fx < -1.5 ? -3.12 : 0.12;
    [0.88, 0.56, 0.28].forEach((hOff, rIdx) => {
      group.add(
        createRailSegment(
          new THREE.Vector3(rx, 0.0 + hOff, -40.38),
          new THREE.Vector3(rx, FLOOR_Y + hOff, -36.82),
          rIdx === 0 ? 0.036 : 0.022,
          whiteRailMat
        )
      );
    });
    for (let p = 0; p <= 4; p++) {
      const t = p / 4;
      const py = -t * 1.4;
      const pz = -40.36 + t * 3.52;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.9, 8), whiteRailMat);
      post.position.set(rx, py + 0.45, pz);
      group.add(post);
    }
  });

  // =========================================================================
  // 5. BASEMENT CENTRAL HALL (X: -10.50..+2.80, Z: -36.80..-24.50, Floor Y = -1.40, Ceiling Y = +1.28)
  // =========================================================================
  const HALL_MIN_X = -10.5;
  const HALL_MAX_X = 2.8;
  const HALL_MIN_Z = -36.8;
  const HALL_MAX_Z = -24.5;
  const HALL_W = HALL_MAX_X - HALL_MIN_X; // 13.30m
  const HALL_D = HALL_MAX_Z - HALL_MIN_Z; // 12.30m
  const HALL_CX = (HALL_MIN_X + HALL_MAX_X) / 2; // -3.85
  const HALL_CZ = (HALL_MIN_Z + HALL_MAX_Z) / 2; // -30.65

  const hallFloor = new THREE.Mesh(new THREE.BoxGeometry(HALL_W + 0.08, 0.1, HALL_D + 0.08), marbleFloorMat);
  hallFloor.position.set(HALL_CX, FLOOR_Y - 0.05, HALL_CZ);
  hallFloor.receiveShadow = true;
  group.add(hallFloor);
  walkableMeshes.push(hallFloor);

  const hallCeil = new THREE.Mesh(new THREE.BoxGeometry(HALL_W + 0.1, 0.08, HALL_D + 0.1), acousticCeilMat);
  hallCeil.position.set(HALL_CX, CEIL_Y + 0.04, HALL_CZ);
  group.add(hallCeil);

  // Crisp Grid of Recessed White 60x60 LED Ceiling Panels across Central Hall
  [-8.6, -5.4, -2.2, 1.0].forEach((lx) => {
    [-35.0, -31.8, -28.6, -25.8].forEach((lz) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.62), ledPanelMat);
      panel.position.set(lx, CEIL_Y - 0.015, lz);
      group.add(panel);
    });
  });

  // --- 5a. NORTH WALL (Z = -36.80, split around open Central Descending Flight X: -3.15..+0.15) ---
  // NW Flank (X: -10.50..-3.15, length 7.35m)
  addStripedWall(group, 7.35, -6.825, HALL_MIN_Z, 0);
  // NE Flank (X: +0.15..+2.80, length 2.65m)
  addStripedWall(group, 2.65, 1.475, HALL_MIN_Z, 0);
  // NW wall white utility door + small red circular wall clock + infographic frame (Photo 085!)
  addOfficeDoor(group, -7.6, HALL_MIN_Z, 0, null, whiteDoorMat, 0.94);
  const redClock = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.04, 18),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.36 })
  );
  redClock.rotation.x = Math.PI / 2;
  redClock.position.set(-4.65, FLOOR_Y + 2.02, HALL_MIN_Z + 0.03);
  group.add(redClock);
  const redClockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.15, 18),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.wallClock, roughness: 0.3 })
  );
  redClockFace.position.set(-4.65, FLOOR_Y + 2.02, HALL_MIN_Z + 0.055);
  group.add(redClockFace);
  addShadowBoxFrame(group, -4.65, FLOOR_Y + 1.28, HALL_MIN_Z + 0.03, 0, 0.78, 0.94, 0xf8fafc);

  // --- 5b. WEST WALL (X = -10.50): FLUSH SW Sliding Glass Door (Z: -26.55..-24.55) -> Wall (Z: -34.10..-26.55) -> Open Right Corridor! ---
  addStripedWall(group, 7.55, HALL_MIN_X, -30.325, Math.PI / 2);

  // Eastcool Water Dispenser (`آبسردکن ایستکول`) + Blue 20L Bottle + Gray Bin + Split AC right beside Glass Door (Photo 084 & 090!)
  const cooler = new THREE.Group();
  cooler.position.set(HALL_MIN_X + 0.28, FLOOR_Y, -27.2);
  const coolerBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.98, 0.36), M.whiteMetal);
  coolerBody.position.y = 0.49;
  cooler.add(coolerBody);
  const coolerRecess = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.24), M.darkMetal);
  coolerRecess.position.set(0.16, 0.66, 0);
  cooler.add(coolerRecess);
  const bottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.44, 14),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.56, roughness: 0.12 })
  );
  bottle.position.y = 1.2;
  cooler.add(bottle);
  group.add(cooler);

  const grayBin = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.52, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 })
  );
  grayBin.position.set(HALL_MIN_X + 0.24, FLOOR_Y + 0.26, -27.78);
  group.add(grayBin);

  const westAc = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 1.08), M.whiteMetal);
  westAc.position.set(HALL_MIN_X + 0.12, FLOOR_Y + 2.16, -27.35);
  group.add(westAc);

  addPottedPlant(group, HALL_MIN_X + 0.3, -28.5, 1.12, 0xf1f5f9);

  // Espresso Brochure Rack flanked by 2 Black-Framed Shadow-Box Displays (Photo 086!)
  addShadowBoxFrame(group, HALL_MIN_X + 0.04, FLOOR_Y + 1.44, -29.35, Math.PI / 2, 0.68, 0.94, 0xf4efe6);
  const rack = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.96),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.brochureRackTex, roughness: 0.42 })
  );
  rack.rotation.y = Math.PI / 2;
  rack.position.set(HALL_MIN_X + 0.045, FLOOR_Y + 1.44, -30.35);
  group.add(rack);
  addShadowBoxFrame(group, HALL_MIN_X + 0.04, FLOOR_Y + 1.44, -31.35, Math.PI / 2, 0.68, 0.94, 0xeef5fc);

  // Black Waiting Armchair + Rectangular Glass Coffee Table right beside the Right/Sadra Corridor corner (Photo 086 & 094!)
  const addWaitingChair = (
    parent: THREE.Group,
    x: number,
    z: number,
    rotY: number,
    label = 'صندلی انتظار زیرزمین',
    aisleOverride?: { x: number; z: number }
  ) => {
    const ch = new THREE.Group();
    ch.position.set(x, FLOOR_Y, z);
    ch.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.54), blackLeatherMat);
    seat.position.set(0, 0.44, 0);
    ch.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.1), blackLeatherMat);
    back.position.set(0, 0.72, -0.23);
    back.rotation.x = -0.1;
    ch.add(back);
    [-0.27, 0.27].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.5), M.chrome);
      arm.position.set(ax, 0.42, 0);
      ch.add(arm);
    });
    parent.add(ch);

    const aisleX = aisleOverride ? aisleOverride.x : x + Math.sin(rotY) * 0.92;
    const aisleZ = aisleOverride ? aisleOverride.z : z + Math.cos(rotY) * 0.92;
    seats.push({
      id: seats.length,
      row: 0,
      col: seats.length,
      side: 'north',
      x,
      y: FLOOR_Y,
      z,
      aisleX,
      aisleZ,
      yaw: rotY + Math.PI,
      label,
      sitEyeHeight: 1.04,
      triggersPortal: false,
    });
  };
  addWaitingChair(group, HALL_MIN_X + 0.44, -32.45, Math.PI / 2, 'صندلی سالن مرکزی زیرزمین', {
    x: HALL_MIN_X + 1.35,
    z: -32.45,
  });
  const glassTableTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.025, 0.88),
    new THREE.MeshStandardMaterial({ color: 0xcbe4f9, transparent: true, opacity: 0.52, roughness: 0.12 })
  );
  glassTableTop.position.set(HALL_MIN_X + 0.46, FLOOR_Y + 0.44, -33.35);
  group.add(glassTableTop);
  [
    [-0.22, -0.38],
    [0.22, -0.38],
    [-0.22, 0.38],
    [0.22, 0.38],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.43, 8), M.chrome);
    leg.position.set(HALL_MIN_X + 0.46 + lx, FLOOR_Y + 0.215, -33.35 + lz);
    group.add(leg);
  });

  // --- 5c. SOUTH WALL (Z = -24.50) + SOUTH-EAST ALCOVE (X: -0.30..+2.80, Z: -24.50..-21.95) ---
  // Main South Display Wall (X: -10.50..-0.30, length 10.20m — touches SW glass sliding door jamb cleanly!)
  addStripedWall(group, 10.2, -5.4, HALL_MAX_Z, Math.PI);
  [-8.55, -5.55, -2.55].forEach((fx, i) => {
    addShadowBoxFrame(
      group,
      fx,
      FLOOR_Y + 1.48,
      HALL_MAX_Z - 0.04,
      Math.PI,
      0.78,
      1.02,
      i === 1 ? 0xfdf6e8 : 0xf2f4f7
    );
  });

  // South-East Alcove (`فناوری اطلاعات` on West wall, `آبدارخانه` next to `سفیدپوشان صبور` on South wall, solid East wall!)
  const ALCOVE_MIN_X = -0.3;
  const ALCOVE_MAX_X = HALL_MAX_X; // +2.80
  const ALCOVE_MIN_Z = HALL_MAX_Z; // -24.50
  const ALCOVE_MAX_Z = -21.95;
  const ALCOVE_W = ALCOVE_MAX_X - ALCOVE_MIN_X; // 3.10m
  const ALCOVE_D = ALCOVE_MAX_Z - ALCOVE_MIN_Z; // 2.55m
  const ALCOVE_CX = (ALCOVE_MIN_X + ALCOVE_MAX_X) / 2; // +1.25
  const ALCOVE_CZ = (ALCOVE_MIN_Z + ALCOVE_MAX_Z) / 2; // -23.225
  const ALCOVE_H = ALCOVE_CEIL_Y - FLOOR_Y; // 2.28m dropped wood-slat alcove ceiling

  const alcoveFloor = new THREE.Mesh(new THREE.BoxGeometry(ALCOVE_W + 0.06, 0.1, ALCOVE_D + 0.06), marbleFloorMat);
  alcoveFloor.position.set(ALCOVE_CX, FLOOR_Y - 0.05, ALCOVE_CZ);
  group.add(alcoveFloor);
  walkableMeshes.push(alcoveFloor);

  const alcoveWoodCeil = new THREE.Mesh(
    new THREE.BoxGeometry(ALCOVE_W + 0.08, 0.08, ALCOVE_D + 0.08),
    new THREE.MeshStandardMaterial({ color: 0x7c5334, map: T.woodDado, roughness: 0.5 })
  );
  alcoveWoodCeil.position.set(ALCOVE_CX, ALCOVE_CEIL_Y + 0.04, ALCOVE_CZ);
  group.add(alcoveWoodCeil);

  // Espresso dropped entrance fascia beam bridging Hall ceiling (+1.06) to dropped wood-slat alcove ceiling (+0.88)
  const alcoveFascia = new THREE.Mesh(new THREE.BoxGeometry(ALCOVE_W + 0.08, CEIL_Y - ALCOVE_CEIL_Y, 0.12), espressoMat);
  alcoveFascia.position.set(ALCOVE_CX, (CEIL_Y + ALCOVE_CEIL_Y) / 2, ALCOVE_MIN_Z);
  group.add(alcoveFascia);
  // Two warm recessed mini LED spotlights inside the dropped wooden alcove ceiling
  [0.55, 1.95].forEach((lx) => {
    const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 10), ledPanelMat);
    spot.position.set(lx, ALCOVE_CEIL_Y - 0.008, ALCOVE_CZ);
    group.add(spot);
  });

  addStripedWall(group, ALCOVE_D, ALCOVE_MIN_X, ALCOVE_CZ, Math.PI / 2, ALCOVE_H); // West alcove wall
  addStripedWall(group, ALCOVE_W, ALCOVE_CX, ALCOVE_MAX_Z, Math.PI, ALCOVE_H); // South back alcove wall
  addStripedWall(group, ALCOVE_D, ALCOVE_MAX_X, ALCOVE_CZ, -Math.PI / 2, ALCOVE_H); // East solid alcove wall (NO door!)

  // 1. West Alcove Wall: `فناوری اطلاعات` office door + projecting perpendicular hanging corner sign (Photo 092!)
  addOfficeDoor(group, ALCOVE_MIN_X, -23.15, Math.PI / 2, T.itSign, creamDoorMat, 0.92, 1.96);
  const itCornerSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.16, 0.03),
    [
      espressoMat,
      espressoMat,
      espressoMat,
      espressoMat,
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.itSign, roughness: 0.34 }),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.itSign, roughness: 0.34 }),
    ]
  );
  itCornerSign.position.set(ALCOVE_MIN_X + 0.22, FLOOR_Y + 2.06, ALCOVE_MIN_Z - 0.02);
  group.add(itCornerSign);

  // 2. South Back Alcove Wall: White `سفیدپوشان صبور` poster (West half) RIGHT NEXT TO `آبدارخانه` door (East half, Photos 092 & 093!)
  const nursesFrame = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.96),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.nursesPoster, roughness: 0.44 })
  );
  nursesFrame.rotation.y = Math.PI;
  nursesFrame.position.set(0.62, FLOOR_Y + 1.44, ALCOVE_MAX_Z - 0.04);
  group.add(nursesFrame);

  addOfficeDoor(group, 1.98, ALCOVE_MAX_Z, Math.PI, T.pantrySign, creamDoorMat, 0.9, 1.96);

  // 3. East Solid Alcove Wall (NO door!): Wooden Keybox + Red Fire Extinguisher + White Light Switch (Photo 092!)
  const keyBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.36, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.48 })
  );
  keyBox.position.set(ALCOVE_MAX_X - 0.05, FLOOR_Y + 1.46, -23.15);
  group.add(keyBox);

  const extCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.48, 12),
    new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.28, metalness: 0.35 })
  );
  extCyl.position.set(ALCOVE_MAX_X - 0.12, FLOOR_Y + 0.94, -23.72);
  group.add(extCyl);

  const alcoveSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.1, 0.1), M.whiteMetal);
  alcoveSwitch.position.set(ALCOVE_MAX_X - 0.02, FLOOR_Y + 1.18, -24.15);
  group.add(alcoveSwitch);

  // --- 5d. EAST HALL WALL (X = +2.80, Z: -34.10..-24.50) ---
  addStripedWall(group, 9.6, HALL_MAX_X, -29.3, -Math.PI / 2);

  // Directly opposite the SW glass sliding doors (Z = -25.55): Quilted Double Doors `حوزه مدیریت | حسابداری` (Photos 084 & 093!)
  const mgmtGroup = new THREE.Group();
  mgmtGroup.position.set(HALL_MAX_X, FLOOR_Y, -25.55);
  mgmtGroup.rotation.y = -Math.PI / 2;
  const mgmtJamb = new THREE.Mesh(new THREE.BoxGeometry(1.78, 2.14, 0.09), espressoMat);
  mgmtJamb.position.set(0, 1.07, 0.01);
  mgmtGroup.add(mgmtJamb);
  const mgmtDoor = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 2.06, 0.055),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.avicennaDoor, roughness: 0.52 })
  );
  mgmtDoor.position.set(0, 1.03, 0.045);
  mgmtGroup.add(mgmtDoor);
  const mgmtPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.managementPlaque, roughness: 0.34 })
  );
  mgmtPlaque.position.set(0, 2.28, 0.06);
  mgmtGroup.add(mgmtPlaque);
  group.add(mgmtGroup);

  // Next North: `معاونت آموزشی و پرورشی` cream office door (Z = -27.95)
  addOfficeDoor(group, HALL_MAX_X, -27.95, -Math.PI / 2, T.deputySign, creamDoorMat, 0.96, 2.02);

  // Mid-North East Wall: 4 Shadow-Box Display Frames, 3-Pane High Transom Window, 3 Potted Plants & Silver Bin (Photos 087 & 088!)
  [-29.35, -30.45, -31.55, -32.65].forEach((fz, i) => {
    addShadowBoxFrame(
      group,
      HALL_MAX_X - 0.04,
      FLOOR_Y + 1.4,
      fz,
      -Math.PI / 2,
      0.66,
      0.9,
      i % 2 === 0 ? 0xf8f3eb : 0xeff6ff
    );
  });
  const eastTransom = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 2.75), espressoMat);
  eastTransom.position.set(HALL_MAX_X - 0.03, FLOOR_Y + 2.18, -30.95);
  group.add(eastTransom);
  const eastTransomGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.62, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x1e293b, emissiveIntensity: 0.25, roughness: 0.2 })
  );
  eastTransomGlass.rotation.y = -Math.PI / 2;
  eastTransomGlass.position.set(HALL_MAX_X - 0.065, FLOOR_Y + 2.18, -30.95);
  group.add(eastTransomGlass);

  addPottedPlant(group, HALL_MAX_X - 0.32, -29.2, 1.06, 0xe2e8f0);
  addPottedPlant(group, HALL_MAX_X - 0.32, -30.95, 1.14, 0xd6d3ce);
  addPottedPlant(group, HALL_MAX_X - 0.32, -32.25, 0.98, 0xf1f5f9);
  const silverBin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.56, 14), M.chrome);
  silverBin.position.set(HALL_MAX_X - 0.26, FLOOR_Y + 0.28, -33.65);
  group.add(silverBin);

  // =========================================================================
  // 6. OPEN LEFT (EAST) CORRIDOR (X: +2.80..+10.20, Z: -36.80..-34.10 — Lowered 2.32m Ceiling!)
  //    Photos 080, 081, 083, 088: Bank ATM positioned IN the Left Corridor entrance path (X=+3.24, Z=-34.48),
  //    `سرویس بهداشتی همکاران`, `کتاب خاموش‌ترین فریاد دانایی`, `مقدمتان گلباران`, ping-pong table + stepladder!
  // =========================================================================
  const LCORR_MIN_X = HALL_MAX_X; // +2.80
  const LCORR_MAX_X = 10.2;
  const LCORR_MIN_Z = -36.8;
  const LCORR_MAX_Z = -34.1;
  const LCORR_LEN = LCORR_MAX_X - LCORR_MIN_X; // 7.40m
  const LCORR_W = LCORR_MAX_Z - LCORR_MIN_Z; // 2.70m
  const LCORR_CX = (LCORR_MIN_X + LCORR_MAX_X) / 2; // +6.50
  const LCORR_CZ = (LCORR_MIN_Z + LCORR_MAX_Z) / 2; // -35.45

  // Dropped architectural header soffit bridging Central Hall ceiling (+1.06) down to Left Corridor ceiling (+0.92)
  const lCorrEntryHeader = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, CEIL_Y - CORR_CEIL_Y + 0.02, LCORR_W + 0.08),
    acousticCeilMat
  );
  lCorrEntryHeader.position.set(LCORR_MIN_X + 0.06, (CEIL_Y + CORR_CEIL_Y) / 2, LCORR_CZ);
  group.add(lCorrEntryHeader);

  const lCorrFloor = new THREE.Mesh(new THREE.BoxGeometry(LCORR_LEN + 0.08, 0.1, LCORR_W + 0.08), leftCorrFloorMat);
  lCorrFloor.position.set(LCORR_CX, FLOOR_Y - 0.05, LCORR_CZ);
  lCorrFloor.receiveShadow = true;
  group.add(lCorrFloor);
  walkableMeshes.push(lCorrFloor);

  const lCorrCeil = new THREE.Mesh(new THREE.BoxGeometry(LCORR_LEN + 0.1, 0.08, LCORR_W + 0.1), acousticCeilMat);
  lCorrCeil.position.set(LCORR_CX, CORR_CEIL_Y + 0.04, LCORR_CZ);
  group.add(lCorrCeil);

  [4.1, 6.5, 8.9].forEach((lx) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.62), ledPanelMat);
    p.position.set(lx, CORR_CEIL_Y - 0.015, LCORR_CZ);
    group.add(p);
  });

  // South Wall (Z = -34.10) & Far East End Wall (X = +10.20) at lowered corridor height (2.32m)
  addStripedWall(group, LCORR_LEN, LCORR_CX, LCORR_MAX_Z, Math.PI, CORR_WALL_H);
  addStripedWall(group, LCORR_W, LCORR_MAX_X, LCORR_CZ, -Math.PI / 2, CORR_WALL_H);

  // BANK ATM (`دستگاه خودپرداز • ATM`) placed directly INSIDE the Left Corridor entrance path (X=+3.24, Z=-34.48, facing West -X!)
  const atmGroup = new THREE.Group();
  atmGroup.position.set(LCORR_MIN_X + 0.44, FLOOR_Y, LCORR_MAX_Z - 0.38);
  const atmBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 1.56, 0.66),
    [
      M.whiteMetal,
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: T.atmFront,
        emissive: 0x0c2d5c,
        emissiveIntensity: 0.28,
        roughness: 0.34,
        metalness: 0.25,
      }),
      M.whiteMetal,
      M.darkMetal,
      M.whiteMetal,
      M.whiteMetal,
    ]
  );
  atmBody.position.y = 0.78;
  atmGroup.add(atmBody);
  const atmTopCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.14, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.38 })
  );
  atmTopCap.position.y = 1.63;
  atmGroup.add(atmTopCap);
  group.add(atmGroup);

  // North Wall (Z = -36.80) split cleanly around open tiled Staff Restroom vestibule (X: +6.10..+7.30)!
  addStripedWall(group, 3.3, 4.45, LCORR_MIN_Z, 0, CORR_WALL_H); // X: 2.80..6.10
  addStripedWall(group, 2.9, 8.75, LCORR_MIN_Z, 0, CORR_WALL_H); // X: 7.30..10.20
  addOfficeDoor(group, 4.45, LCORR_MIN_Z, 0, null, whiteDoorMat, 0.94, 2.0);

  // Staff Restroom Tiled Vestibule Alcove + `سرویس بهداشتی همکاران` Plaque + Green Exit Sign (Photo 081!)
  const restHeader = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.36, 0.08), espressoMat);
  restHeader.position.set(6.7, CORR_CEIL_Y - 0.18, LCORR_MIN_Z + 0.02);
  group.add(restHeader);
  const restPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.restroomSign, roughness: 0.36 })
  );
  restPlaque.position.set(6.7, FLOOR_Y + 2.14, LCORR_MIN_Z + 0.065);
  group.add(restPlaque);

  const restBack = new THREE.Mesh(new THREE.PlaneGeometry(1.24, CORR_WALL_H), corrTileWallMat);
  restBack.position.set(6.7, FLOOR_Y + CORR_WALL_H / 2, LCORR_MIN_Z - 0.85);
  group.add(restBack);
  [6.1, 7.3].forEach((rx) => {
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.86, CORR_WALL_H), corrTileWallMat);
    rw.rotation.y = rx < 6.7 ? Math.PI / 2 : -Math.PI / 2;
    rw.position.set(rx, FLOOR_Y + CORR_WALL_H / 2, LCORR_MIN_Z - 0.425);
    group.add(rw);
  });
  const restFloor = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 0.9), landingTileMat);
  restFloor.position.set(6.7, FLOOR_Y - 0.04, LCORR_MIN_Z - 0.425);
  group.add(restFloor);
  const restExitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.18),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.exitSign,
      emissive: 0x0f3b1e,
      emissiveIntensity: 0.42,
      roughness: 0.3,
    })
  );
  restExitSign.position.set(8.2, FLOOR_Y + 2.12, LCORR_MIN_Z + 0.04);
  group.add(restExitSign);

  // Far East End Wall (`X = +10.20`): Ornate White Lattice-Glass Door + `کتاب خاموش‌ترین فریاد دانایی` + `مقدمتان گلباران` Banner + Heater!
  addOfficeDoor(group, LCORR_MAX_X, LCORR_CZ, -Math.PI / 2, null, whiteDoorMat, 1.06, 1.96);
  const libGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.32), clearGlassMat);
  libGlass.rotation.y = -Math.PI / 2;
  libGlass.position.set(LCORR_MAX_X - 0.075, FLOOR_Y + 1.2, LCORR_CZ);
  group.add(libGlass);
  const libQuote = new THREE.Mesh(
    new THREE.PlaneGeometry(1.82, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.libraryQuoteSign, roughness: 0.38 })
  );
  libQuote.rotation.y = -Math.PI / 2;
  libQuote.position.set(LCORR_MAX_X - 0.04, FLOOR_Y + 2.14, LCORR_CZ);
  group.add(libQuote);

  // Royal-Blue `مقدمتان گلباران` Standing Roll-Up Banner at East End South Corner (Photo 081!)
  const bannerGroup = new THREE.Group();
  bannerGroup.position.set(LCORR_MAX_X - 0.48, FLOOR_Y, LCORR_MAX_Z - 0.56);
  bannerGroup.rotation.y = -Math.PI / 2 - 0.25;
  const bannerBase = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.07, 0.22), M.chrome);
  bannerBase.position.y = 0.035;
  bannerGroup.add(bannerBase);
  const bannerCloth = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 1.76),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: T.welcomeBannerStanding,
      side: THREE.DoubleSide,
      roughness: 0.44,
    })
  );
  bannerCloth.position.set(0, 0.96, 0);
  bannerGroup.add(bannerCloth);
  group.add(bannerGroup);

  // Small Beige Space Heater / Radiator tucked at East End North Corner (Photo 081)
  const heater = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.62, 0.54),
    new THREE.MeshStandardMaterial({ color: 0xdcccb6, roughness: 0.54 })
  );
  heater.position.set(LCORR_MAX_X - 0.36, FLOOR_Y + 0.31, LCORR_MIN_Z + 0.44);
  group.add(heater);

  // Blue-Tarped Folded Ping-Pong Table + Aluminum Stepladder neatly against South Wall (Photos 081 & 083!)
  const foldedTable = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 1.44, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.68 })
  );
  foldedTable.position.set(7.75, FLOOR_Y + 0.72, LCORR_MAX_Z - 0.26);
  group.add(foldedTable);
  const ladderRailL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.32, 0.04), M.chrome);
  ladderRailL.position.set(6.55, FLOOR_Y + 0.64, LCORR_MAX_Z - 0.2);
  ladderRailL.rotation.x = 0.14;
  group.add(ladderRailL);
  const ladderRailR = ladderRailL.clone();
  ladderRailR.position.x = 6.92;
  group.add(ladderRailR);
  for (let r = 0; r < 4; r++) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.05), M.chrome);
    rung.position.set(6.735, FLOOR_Y + 0.28 + r * 0.28, LCORR_MAX_Z - 0.22 + r * 0.035);
    group.add(rung);
  }

  // =========================================================================
  // 7. OPEN RIGHT (WEST) / SADRA CORRIDOR (X: -25.20..-10.50, Z: -36.80..-34.10 — Lowered 2.32m Ceiling!)
  // =========================================================================
  const RCORR_MIN_X = -25.2;
  const RCORR_MAX_X = HALL_MIN_X; // -10.50
  const RCORR_MIN_Z = -36.8;
  const RCORR_MAX_Z = -34.1;
  const RCORR_LEN = RCORR_MAX_X - RCORR_MIN_X; // 14.70m
  const RCORR_W = RCORR_MAX_Z - RCORR_MIN_Z; // 2.70m
  const RCORR_CX = (RCORR_MIN_X + RCORR_MAX_X) / 2; // -17.85
  const RCORR_CZ = (RCORR_MIN_Z + RCORR_MAX_Z) / 2; // -35.45

  // Dropped architectural header soffit + silver air-vent grille bridging Hall ceiling (+1.06) down to Sadra Corridor (+0.92)
  const rCorrEntryHeader = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, CEIL_Y - CORR_CEIL_Y + 0.02, RCORR_W + 0.08),
    acousticCeilMat
  );
  rCorrEntryHeader.position.set(RCORR_MAX_X - 0.06, (CEIL_Y + CORR_CEIL_Y) / 2, RCORR_CZ);
  group.add(rCorrEntryHeader);
  const rCorrVentGrille = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.72), M.chrome);
  rCorrVentGrille.position.set(RCORR_MAX_X + 0.04, (CEIL_Y + CORR_CEIL_Y) / 2, RCORR_CZ);
  group.add(rCorrVentGrille);

  const rCorrFloor = new THREE.Mesh(new THREE.BoxGeometry(RCORR_LEN + 0.08, 0.1, RCORR_W + 0.08), corrFloorMat);
  rCorrFloor.position.set(RCORR_CX, FLOOR_Y - 0.05, RCORR_CZ);
  rCorrFloor.receiveShadow = true;
  group.add(rCorrFloor);
  walkableMeshes.push(rCorrFloor);

  const rCorrCeil = new THREE.Mesh(new THREE.BoxGeometry(RCORR_LEN + 0.1, 0.08, RCORR_W + 0.1), acousticCeilMat);
  rCorrCeil.position.set(RCORR_CX, CORR_CEIL_Y + 0.04, RCORR_CZ);
  group.add(rCorrCeil);

  [-12.2, -15.0, -17.8, -20.6, -23.4].forEach((lx) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.62), ledPanelMat);
    p.position.set(lx, CORR_CEIL_Y - 0.015, RCORR_CZ);
    group.add(p);
  });

  // South Corridor Wall (`واحد مشاوره` + `امور عمومی و پشتیبانی`) & Far-West End Wall (2.32m height)
  addStripedWall(group, RCORR_LEN, RCORR_CX, RCORR_MAX_Z, Math.PI, CORR_WALL_H);
  addStripedWall(group, RCORR_W, RCORR_MIN_X, RCORR_CZ, Math.PI / 2, CORR_WALL_H);

  addOfficeDoor(group, -13.5, RCORR_MAX_Z, Math.PI, T.counselingSign, creamDoorMat, 0.96, 1.98);
  addOfficeDoor(group, -18.8, RCORR_MAX_Z, Math.PI, T.supportSign, creamDoorMat, 0.96, 1.98);
  addWaitingChair(group, -16.15, RCORR_MAX_Z - 0.42, Math.PI, 'صندلی راهرو صدرا', {
    x: -16.15,
    z: -35.35,
  });
  addPottedPlant(group, -11.4, RCORR_MAX_Z - 0.34, 1.0, 0xe2e8f0);

  // North Corridor Wall (Z = -36.80) split cleanly around Sadra Hall Doorway (X: -16.90..-15.50)!
  addVerticalPanelWall(group, 5.0, -13.0, RCORR_MIN_Z, 0, CORR_WALL_H); // X: -15.50..-10.50
  addVerticalPanelWall(group, 8.3, -21.05, RCORR_MIN_Z, 0, CORR_WALL_H); // X: -25.20..-16.90

  // Corridor North Wall Details: Electrical Box, Plant & Framed Calligraphy (no misplaced extra white door!)
  const elecBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.7, 0.14), M.whiteMetal);
  elecBox.position.set(-12.2, FLOOR_Y + 1.5, RCORR_MIN_Z + 0.08);
  group.add(elecBox);
  addPottedPlant(group, -14.2, RCORR_MIN_Z + 0.36, 1.08, 0xf1f5f9);
  const corrCallig = new THREE.Mesh(
    new THREE.PlaneGeometry(1.65, 0.72),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.sadraCalligraphyBoard, roughness: 0.44 })
  );
  corrCallig.position.set(-20.4, FLOOR_Y + 1.48, RCORR_MIN_Z + 0.04);
  group.add(corrCallig);

  // Far-West Corridor 4-Chair Waiting Lounge + Warm Persian Carpet (all 4 sit-able!)
  const westRug = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 2.1),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.92 })
  );
  westRug.rotation.x = -Math.PI / 2;
  westRug.position.set(-24.05, FLOOR_Y + 0.008, RCORR_CZ);
  group.add(westRug);
  const loungeStandPt = { x: -22.65, z: RCORR_CZ };
  [RCORR_CZ - 0.65, RCORR_CZ + 0.65].forEach((cz) => {
    addWaitingChair(group, -24.62, cz, Math.PI / 2, 'صندلی بخش انتظار غربی', loungeStandPt);
  });
  addWaitingChair(group, -23.6, RCORR_MIN_Z + 0.42, 0, 'صندلی بخش انتظار غربی', loungeStandPt);
  addWaitingChair(group, -23.6, RCORR_MAX_Z - 0.42, Math.PI, 'صندلی بخش انتظار غربی', loungeStandPt);

  // =========================================================================
  // 8. ISOLATED PORTAL: EXECUTIVE SADRA HALL DOOR (`سالن جلسات صدرا • 2P13`, X = -16.20, Z = -36.85)
  //    Mounted in dedicated sadraDoorPortalGroup so it NEVER disappears or shows black from either side!
  // =========================================================================
  const SADRA_DOOR_X = -16.2;
  const SADRA_DOOR_Z = -36.85;
  const sadraW = 1.24;
  const sadraH = 2.02;

  const sadraJambTop = new THREE.Mesh(new THREE.BoxGeometry(sadraW + 0.24, 0.09, 0.22), espressoMat);
  sadraJambTop.position.set(SADRA_DOOR_X, FLOOR_Y + sadraH + 0.04, SADRA_DOOR_Z);
  sadraDoorPortalGroup.add(sadraJambTop);
  [-1, 1].forEach((side) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.11, sadraH + 0.08, 0.22), espressoMat);
    jamb.position.set(SADRA_DOOR_X + side * (sadraW / 2 + 0.055), FLOOR_Y + (sadraH + 0.08) / 2, SADRA_DOOR_Z);
    sadraDoorPortalGroup.add(jamb);
  });
  // Solid header bridging top of door jamb up to lowered corridor ceiling (Y: +0.66..+0.92)
  const sadraHeader = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.28, 0.18), espressoMat);
  sadraHeader.position.set(SADRA_DOOR_X, CORR_CEIL_Y - 0.14, SADRA_DOOR_Z);
  sadraDoorPortalGroup.add(sadraHeader);

  // Official `سالن جلسات صدرا • 2P13` Plaque above doorway on corridor face
  const sadraPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 0.21),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.sadraDoorSign, roughness: 0.36 })
  );
  sadraPlaque.position.set(SADRA_DOOR_X, FLOOR_Y + sadraH + 0.17, SADRA_DOOR_Z + 0.105);
  sadraDoorPortalGroup.add(sadraPlaque);

  // Hinged solid espresso wooden executive door leaf (hinged at East jamb X = SADRA_DOOR_X + sadraW/2)
  const sadraPivot = new THREE.Group();
  sadraPivot.position.set(SADRA_DOOR_X + sadraW / 2, FLOOR_Y, SADRA_DOOR_Z);

  const sadraLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(sadraW - 0.02, sadraH - 0.02, 0.065),
    new THREE.MeshStandardMaterial({ color: 0x3b2519, roughness: 0.42, metalness: 0.08 })
  );
  sadraLeaf.position.set(-sadraW / 2, sadraH / 2, 0);
  sadraPivot.add(sadraLeaf);

  // Decorative brass/gold inset molding + kickplate & chrome lever handles on BOTH sides
  [-0.036, 0.036].forEach((hz) => {
    const kick = new THREE.Mesh(new THREE.BoxGeometry(sadraW - 0.06, 0.18, 0.008), M.gold);
    kick.position.set(-sadraW / 2, 0.1, hz);
    sadraPivot.add(kick);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.026, 0.045), M.chrome);
    lever.position.set(-sadraW + 0.14, 0.98, hz + (hz > 0 ? 0.022 : -0.022));
    sadraPivot.add(lever);
  });
  sadraDoorPortalGroup.add(sadraPivot);

  const sadraDoor: SingleSwingDoorRig = {
    pivot: sadraPivot,
    centerX: SADRA_DOOR_X,
    centerY: FLOOR_Y,
    centerZ: SADRA_DOOR_Z,
  };

  // Single instanced hitbox mesh for all 6 sit-able Basement waiting chairs
  const seatHitboxMesh = buildSeatHitboxMesh(seats, 'basement_seat_hitboxes');
  if (seatHitboxMesh) {
    group.add(seatHitboxMesh);
  }

  // =========================================================================
  // 9. POOLED INTERIOR LIGHTING CONFIGS (5 Slots covering Hall, Dual Corridors & Stairs!)
  // =========================================================================
  lightConfigs.push(
    { x: -6.2, y: CEIL_Y - 0.28, z: -26.4, color: 0xf8fbff, intensity: 1.48, distance: 16, decay: 1.3 },
    { x: -1.4, y: CEIL_Y - 0.28, z: -32.2, color: 0xfffaf2, intensity: 1.52, distance: 17, decay: 1.3 },
    { x: 6.4, y: CORR_CEIL_Y - 0.24, z: -35.45, color: 0xf6fbff, intensity: 1.38, distance: 14, decay: 1.35 },
    { x: -16.2, y: CORR_CEIL_Y - 0.24, z: -35.45, color: 0xfff8ee, intensity: 1.42, distance: 15, decay: 1.3 },
    { x: -1.5, y: 2.35, z: -40.8, color: 0xeaf4ff, intensity: 1.15, distance: 13, decay: 1.35 }
  );

  return {
    group,
    exteriorStairsGroup,
    slidingDoorsPortalGroup,
    basementInteriorOccluder,
    basementExteriorOccluder,
    sadraDoorPortalGroup,
    walkableMeshes,
    slidingDoors,
    sadraDoor,
    lightConfigs,
    seats,
    seatHitboxMesh,
  };
}
