import * as THREE from 'three';
import {
  buildSeatHitboxMesh,
  createACUnit,
  createContactShadow,
  createFramedBarredWindow,
  createStairRailing,
} from '../geometryHelpers';
import type { SchoolMaterials } from '../materials';
import type { SchoolTextures } from '../textures';
import type { SeatPoint } from '../types';

export interface AnimatedFlagRef {
  mesh: THREE.Mesh;
  origPositions: Float32Array;
  phaseOffset: number;
}

export interface EntranceDoorRig {
  leftPivot: THREE.Group;
  rightPivot: THREE.Group;
  centerX: number;
  centerZ: number;
}

export interface MainBuildingsResult {
  animatedFlags: AnimatedFlagRef[];
  entranceDoors: EntranceDoorRig;
  entrancePortalGroup: THREE.Group;
  entranceInteriorOccluder: THREE.Mesh;
  entranceExteriorOccluder: THREE.Mesh;
  passageDoors: EntranceDoorRig;
  passageOccluder: THREE.Mesh;
  sharedBoundaryGroup: THREE.Group;
  canopySeats: SeatPoint[];
  canopySeatHitboxMesh: THREE.InstancedMesh | null;
}

export function buildMainBuildings(
  scene: THREE.Scene,
  T: SchoolTextures,
  M: SchoolMaterials
): MainBuildingsResult {
  const group = new THREE.Group();
  group.name = 'north_school_buildings';
  const sharedBoundaryGroup = new THREE.Group();
  sharedBoundaryGroup.name = 'shared_school_boundary_wall';
  const animatedFlags: AnimatedFlagRef[] = [];

  const entrancePortalGroup = new THREE.Group();
  entrancePortalGroup.name = 'portal_main_entrance_doors';

  // =========================================================================
  // A. MAIN JUNIOR HIGH SCHOOL BUILDING (Split cleanly around walkable Lobby X: -5.8..+2.8)
  // =========================================================================
  // West Main Building wing split cleanly above & around the walkable Basement Entrance opening (X=-10.5, Z:-26.55..-24.55, Y:-1.4..+1.38)
  // Bottom sits cleanly at Y = +1.38 (ABOVE Basement hallCeil Y = +1.28) so ZERO brick wall ever protrudes into the basement doorway!
  const mainWestUpper = new THREE.Mesh(new THREE.BoxGeometry(4.7, 7.82, 7.6), M.brick);
  mainWestUpper.position.set(-8.15, 5.29, -24.4);
  mainWestUpper.castShadow = true;
  mainWestUpper.receiveShadow = true;
  group.add(mainWestUpper);

  // Exterior-only lower brick walls (flush OUTSIDE Basement Hall X=-10.50 / Z=-20.60 so ZERO brick wall hangs inside Basement!)
  const mainWestSouthFacade = new THREE.Mesh(new THREE.BoxGeometry(4.7, 1.38, 0.42), M.brick);
  mainWestSouthFacade.position.set(-8.15, 0.69, -20.81);
  mainWestSouthFacade.castShadow = true;
  mainWestSouthFacade.receiveShadow = true;
  group.add(mainWestSouthFacade);

  const mainWestSideSouth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.38, 3.88), M.brick);
  mainWestSideSouth.position.set(-10.59, 0.69, -22.54);
  mainWestSideSouth.castShadow = true;
  mainWestSideSouth.receiveShadow = true;
  group.add(mainWestSideSouth);

  const mainWestSideNorth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.38, 1.58), M.brick);
  mainWestSideNorth.position.set(-10.59, 0.69, -27.41);
  mainWestSideNorth.castShadow = true;
  mainWestSideNorth.receiveShadow = true;
  group.add(mainWestSideNorth);

  const mainEast = new THREE.Mesh(new THREE.BoxGeometry(17.7, 9.2, 7.6), M.brick);
  mainEast.position.set(11.65, 4.6, -24.4);
  mainEast.castShadow = true;
  mainEast.receiveShadow = true;
  group.add(mainEast);

  // South Portal Wall Sections framing the walkable Main Entrance Opening (X: -3.55..+0.55, Y: 1.4..4.55)
  const portalBase = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.4, 0.35), M.brick);
  portalBase.position.set(-1.5, 0.7, -20.775);
  group.add(portalBase);

  const portalPierW = new THREE.Mesh(new THREE.BoxGeometry(2.25, 3.15, 0.35), M.brick);
  portalPierW.position.set(-4.675, 2.975, -20.775);
  portalPierW.castShadow = true;
  portalPierW.receiveShadow = true;
  group.add(portalPierW);

  const portalPierE = new THREE.Mesh(new THREE.BoxGeometry(2.25, 3.15, 0.35), M.brick);
  portalPierE.position.set(1.675, 2.975, -20.775);
  portalPierE.castShadow = true;
  portalPierE.receiveShadow = true;
  group.add(portalPierE);

  const portalLintel = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.5, 0.35), M.brick);
  portalLintel.position.set(-1.5, 4.8, -20.775);
  portalLintel.castShadow = true;
  group.add(portalLintel);

  const portalUpper = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.15, 7.6), M.brick);
  portalUpper.position.set(-1.5, 7.125, -24.4);
  portalUpper.castShadow = true;
  portalUpper.receiveShadow = true;
  group.add(portalUpper);

  // Subtle overhanging top fascia (ends cleanly at X=20.52 so it never clips HS building at X=20.6)
  const mainFascia = new THREE.Mesh(new THREE.BoxGeometry(31.2, 1.0, 8.1), M.fascia);
  mainFascia.position.set(4.9, 8.85, -24.3);
  mainFascia.castShadow = true;
  group.add(mainFascia);

  // Ground stone plinth along South face
  const mainPlinth = new THREE.Mesh(new THREE.BoxGeometry(31.04, 0.52, 0.12), M.stoneCurb);
  mainPlinth.position.set(5.0, 0.26, -20.56);
  group.add(mainPlinth);

  // 3D Framed Barred Windows along South Facade (mounted cleanly on Z = -20.6)
  [-8.0, -4.6, -1.5, 1.6, 5.2, 8.8, 12.6, 16.4, 18.9].forEach((wx) => {
    const w2 = createFramedBarredWindow(2.35, 1.5, M, 7);
    w2.position.set(wx, 6.72, -20.6);
    group.add(w2);

    if (wx < -4.4 || wx > 2.4) {
      const w1 = createFramedBarredWindow(2.35, 1.5, M, 7);
      w1.position.set(wx, 3.05, -20.6);
      group.add(w1);
    }
  });

  // =========================================================================
  // A2. REAL WALKABLE ENTRANCE PORTAL, ORNATE SCROLLWORK DOORS & CERAMIC SIGN
  //     (Exact match to reference photos 5866339892688785937 & 5866339892688785938!)
  // =========================================================================
  const doorFrameWhite = new THREE.MeshStandardMaterial({
    color: 0xf4f7fa,
    roughness: 0.34,
    metalness: 0.24,
  });
  const ornateGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.ornateDoorPane,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 0.18,
    metalness: 0.22,
  });

  // Outer perimeter portal casing & transom bar (X: -3.55..+0.55, Y: 1.4..4.55)
  // Mounted in dedicated entrancePortalGroup so the doors NEVER vanish from inside Lobby OR outside Courtyard!
  const portalTopFrame = new THREE.Mesh(new THREE.BoxGeometry(4.14, 0.08, 0.26), doorFrameWhite);
  portalTopFrame.position.set(-1.5, 4.51, -20.76);
  entrancePortalGroup.add(portalTopFrame);

  const transomBar = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.08, 0.22), doorFrameWhite);
  transomBar.position.set(-1.5, 4.02, -20.76);
  entrancePortalGroup.add(transomBar);

  [-3.53, -3.15, -2.45, -0.55, 0.15, 0.53].forEach((mx) => {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.12, 0.22), doorFrameWhite);
    mullion.position.set(mx, 2.96, -20.76);
    entrancePortalGroup.add(mullion);
  });

  // Helper to build a crisp white steel-and-ornate-glass door panel (lower + upper wrought-iron panes)
  const buildOrnateDoorLeaf = (w: number, h: number, withHandle: boolean, handleSide: 1 | -1): THREE.Group => {
    const leaf = new THREE.Group();
    const t = 0.055;
    const frameW = 0.065;
    // Left & right stiles
    const stileL = new THREE.Mesh(new THREE.BoxGeometry(frameW, h, t), doorFrameWhite);
    stileL.position.set(-w / 2 + frameW / 2, h / 2, 0);
    leaf.add(stileL);
    const stileR = new THREE.Mesh(new THREE.BoxGeometry(frameW, h, t), doorFrameWhite);
    stileR.position.set(w / 2 - frameW / 2, h / 2, 0);
    leaf.add(stileR);
    // Bottom kickplate, middle rail & top rail
    const botKick = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, t), doorFrameWhite);
    botKick.position.set(0, 0.11, 0);
    leaf.add(botKick);
    const midRail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.26, t), doorFrameWhite);
    midRail.position.set(0, h * 0.52, 0);
    leaf.add(midRail);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, t), doorFrameWhite);
    topRail.position.set(0, h - 0.04, 0);
    leaf.add(topRail);

    // Lower & upper ornate wrought-iron scrollwork glass panes
    const paneW = Math.max(0.18, w - frameW * 2 - 0.01);
    const lowH = h * 0.52 - 0.22 - 0.14;
    const upH = h - 0.08 - (h * 0.52 + 0.13);
    const lowPane = new THREE.Mesh(new THREE.PlaneGeometry(paneW, lowH), ornateGlassMat);
    lowPane.position.set(0, 0.22 + lowH / 2, 0);
    leaf.add(lowPane);
    const upPane = new THREE.Mesh(new THREE.PlaneGeometry(paneW, upH), ornateGlassMat);
    upPane.position.set(0, h * 0.52 + 0.13 + upH / 2, 0);
    leaf.add(upPane);

    if (withHandle) {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.26, 8), M.chrome);
      handle.position.set(handleSide * (w / 2 - 0.11), h * 0.48, 0.05);
      leaf.add(handle);
      const handleIn = handle.clone();
      handleIn.position.z = -0.05;
      leaf.add(handleIn);
    }
    return leaf;
  };

  // Fixed far-left & far-right sidelights + outer fixed leaves (leaves center X: -2.45..-0.55 open!)
  const sideL = buildOrnateDoorLeaf(0.36, 2.6, false, 1);
  sideL.position.set(-3.34, 1.4, -20.76);
  entrancePortalGroup.add(sideL);

  const outerL = buildOrnateDoorLeaf(0.66, 2.6, false, 1);
  outerL.position.set(-2.8, 1.4, -20.76);
  entrancePortalGroup.add(outerL);

  const outerR = buildOrnateDoorLeaf(0.66, 2.6, false, -1);
  outerR.position.set(-0.2, 1.4, -20.76);
  entrancePortalGroup.add(outerR);

  const sideR = buildOrnateDoorLeaf(0.36, 2.6, false, -1);
  sideR.position.set(0.34, 1.4, -20.76);
  entrancePortalGroup.add(sideR);

  // Upper sidelight transom glass panes flanking the LED marquee
  [-3.34, 0.34].forEach((tx) => {
    const tp = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.42), ornateGlassMat);
    tp.position.set(tx, 4.26, -20.76);
    entrancePortalGroup.add(tp);
  });

  // Animated Center Swinging Double Doors (hinged at X = -2.45 and X = -0.55, swing smoothly inward/outward!)
  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-2.45, 1.4, -20.76);
  const centerLeafL = buildOrnateDoorLeaf(0.93, 2.6, true, 1);
  centerLeafL.position.set(0.47, 0, 0);
  leftDoorPivot.add(centerLeafL);
  entrancePortalGroup.add(leftDoorPivot);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(-0.55, 1.4, -20.76);
  const centerLeafR = buildOrnateDoorLeaf(0.93, 2.6, true, -1);
  centerLeafR.position.set(-0.47, 0, 0);
  rightDoorPivot.add(centerLeafR);
  entrancePortalGroup.add(rightDoorPivot);

  // Frosted Portal Occluders (ONLY active when opposite zone is culled AND door is closed -> NEVER black void!)
  const entranceInteriorOccluder = new THREE.Mesh(
    new THREE.PlaneGeometry(4.06, 3.08),
    new THREE.MeshBasicMaterial({ color: 0xe7dfd2, side: THREE.FrontSide })
  );
  entranceInteriorOccluder.position.set(-1.5, 2.95, -20.89);
  entranceInteriorOccluder.visible = false;
  entrancePortalGroup.add(entranceInteriorOccluder);

  const entranceExteriorOccluder = new THREE.Mesh(
    new THREE.PlaneGeometry(4.06, 3.08),
    new THREE.MeshBasicMaterial({ color: 0xdbeafe, side: THREE.BackSide })
  );
  entranceExteriorOccluder.position.set(-1.5, 2.95, -20.63);
  entranceExteriorOccluder.visible = false;
  entrancePortalGroup.add(entranceExteriorOccluder);

  // Horizontal Scrolling LED Marquee Display mounted across the door transom (matching Photo 5866339892688785937!)
  const marqueeBox = new THREE.Mesh(
    new THREE.BoxGeometry(3.15, 0.46, 0.14),
    [
      M.whiteMetal,
      M.whiteMetal,
      M.whiteMetal,
      M.whiteMetal,
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: T.ledMarquee,
        emissive: 0x331018,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      }),
      M.darkMetal,
    ]
  );
  marqueeBox.position.set(-1.5, 4.26, -20.62);
  entrancePortalGroup.add(marqueeBox);

  // Ornate Blue-and-Floral Ceramic Tile Entrance Plaque ("مجتمع آموزشی دانشگاه علوم پزشکی شیراز")
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.85, 1.32, 0.14),
    [
      M.stoneCurb,
      M.stoneCurb,
      M.stoneCurb,
      M.stoneCurb,
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.ceramicMainSign, roughness: 0.88, metalness: 0.0 }),
      M.stoneCurb,
    ]
  );
  signBoard.position.set(-1.5, 5.48, -20.52);
  signBoard.castShadow = true;
  group.add(signBoard);

  // Porch Overhang Soffit Strip + Fluorescent Lights + Center Light Box & Camera Housing
  const porchSoffit = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.16, 1.05), M.fascia);
  porchSoffit.position.set(-1.5, 4.74, -20.1);
  porchSoffit.castShadow = true;
  group.add(porchSoffit);

  const porchLampMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff8e7,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  [-3.2, 0.2].forEach((lx) => {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.12), porchLampMat);
    tube.position.set(lx, 4.64, -20.1);
    group.add(tube);
  });
  const centerBoxLight = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.07, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xb47850, emissive: 0x5c361c, emissiveIntensity: 0.4, roughness: 0.45 })
  );
  centerBoxLight.position.set(-1.5, 4.63, -20.1);
  group.add(centerBoxLight);

  const camHousing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.22), M.whiteMetal);
  camHousing.position.set(-1.5, 4.82, -19.62);
  group.add(camHousing);

  // Silver Wall Payphone on West Brick Pier (left of doors, Photo 5866339892688785937)
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(-3.98, 2.75, -20.54);
  const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.14), M.chrome);
  phoneGroup.add(phoneBody);
  const phoneHandset = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.07), M.darkMetal);
  phoneHandset.position.set(-0.1, 0.02, 0.06);
  phoneGroup.add(phoneHandset);
  group.add(phoneGroup);

  // Blue-Gray Suggestion Box on East Brick Pier (right of doors, Photo 5866339892688785937)
  const suggestBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.34, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x3b6096, roughness: 0.45, metalness: 0.2 })
  );
  suggestBox.position.set(1.02, 2.75, -20.54);
  group.add(suggestBox);

  // Festive Pennant Bunting on a Smooth Catenary Line
  const buntCols = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xa855f7];
  const stringPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const bx = -7.6 + t * 12.2;
    const sag = Math.sin(t * Math.PI) * 0.65;
    stringPts.push(new THREE.Vector3(bx, 5.18 - sag, -19.2));
  }
  const stringGeo = new THREE.BufferGeometry().setFromPoints(stringPts);
  group.add(new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: 0xf8fafc })));
  const flagConeGeo = new THREE.ConeGeometry(0.14, 0.32, 3);
  for (let i = 1; i < stringPts.length - 1; i++) {
    const p = stringPts[i];
    const flag = new THREE.Mesh(
      flagConeGeo,
      new THREE.MeshStandardMaterial({ color: buntCols[i % buntCols.length], roughness: 0.6 })
    );
    flag.rotation.x = Math.PI;
    flag.position.set(p.x, p.y - 0.16, p.z);
    group.add(flag);
  }

  // =========================================================================
  // B. MAIN STAGE & DUAL WALKABLE STAIRS WITH GREEN ARTIFICIAL TURF TREADS + WHITE RISERS
  // =========================================================================
  const whiteRiserMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82 });
  const stairTurfMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.stairTurf,
    roughness: 0.94,
    metalness: 0.0,
  });

  const stageBase = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.37, 4.7), whiteRiserMat);
  stageBase.position.set(-1.5, 0.685, -18.25);
  stageBase.castShadow = true;
  stageBase.receiveShadow = true;
  group.add(stageBase);

  const stageTurfTop = new THREE.Mesh(new THREE.BoxGeometry(5.82, 0.03, 4.72), stairTurfMat);
  stageTurfTop.position.set(-1.5, 1.385, -18.25);
  stageTurfTop.receiveShadow = true;
  group.add(stageTurfTop);

  // Dual 7-Step Walkable Staircases (Green Turf Treads + Crisp White Painted Risers!)
  const numSteps = 7;
  const stepW = 2.9 / numSteps;
  const stepH = 1.4 / numSteps;
  for (let s = 0; s < numSteps; s++) {
    const h = (s + 1) * stepH;
    const sL = new THREE.Mesh(new THREE.BoxGeometry(stepW + 0.015, h - 0.025, 2.4), whiteRiserMat);
    sL.position.set(-7.3 + (s + 0.5) * stepW, (h - 0.025) / 2, -17.2);
    sL.castShadow = true;
    sL.receiveShadow = true;
    group.add(sL);
    const tL = new THREE.Mesh(new THREE.BoxGeometry(stepW + 0.025, 0.028, 2.42), stairTurfMat);
    tL.position.set(-7.3 + (s + 0.5) * stepW, h - 0.014, -17.2);
    tL.receiveShadow = true;
    group.add(tL);

    const sR = new THREE.Mesh(new THREE.BoxGeometry(stepW + 0.015, h - 0.025, 2.4), whiteRiserMat);
    sR.position.set(4.3 - (s + 0.5) * stepW, (h - 0.025) / 2, -17.2);
    sR.castShadow = true;
    sR.receiveShadow = true;
    group.add(sR);
    const tR = new THREE.Mesh(new THREE.BoxGeometry(stepW + 0.025, 0.028, 2.42), stairTurfMat);
    tR.position.set(4.3 - (s + 0.5) * stepW, h - 0.014, -17.2);
    tR.receiveShadow = true;
    group.add(tR);
  }

  // Exact White Tubular Railings (grounded cleanly into concrete steps)
  group.add(
    createStairRailing(new THREE.Vector3(-4.4, 1.4, -15.95), new THREE.Vector3(1.4, 1.4, -15.95), 0.96, 6, M.whiteMetal)
  );
  group.add(
    createStairRailing(new THREE.Vector3(-7.3, 0.08, -16.02), new THREE.Vector3(-4.4, 1.4, -16.02), 0.96, 4, M.whiteMetal)
  );
  group.add(
    createStairRailing(new THREE.Vector3(-7.3, 0.08, -18.38), new THREE.Vector3(-4.4, 1.4, -18.38), 0.96, 4, M.whiteMetal)
  );
  group.add(
    createStairRailing(new THREE.Vector3(4.3, 0.08, -16.02), new THREE.Vector3(1.4, 1.4, -16.02), 0.96, 4, M.whiteMetal)
  );
  group.add(
    createStairRailing(new THREE.Vector3(4.3, 0.08, -18.38), new THREE.Vector3(1.4, 1.4, -18.38), 0.96, 4, M.whiteMetal)
  );

  // Semi-Circular Stone Planter in front of Stage (Z = -15.9 extending South to -13.35)
  const planter = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 2.6, 0.68, 24, 1, false, -Math.PI / 2, Math.PI),
    M.stoneCurb
  );
  planter.position.set(-1.5, 0.34, -15.9);
  planter.castShadow = true;
  planter.receiveShadow = true;
  group.add(planter);

  const planterSoil = new THREE.Mesh(
    new THREE.CylinderGeometry(2.38, 2.38, 0.06, 22, 1, false, -Math.PI / 2, Math.PI),
    M.soil
  );
  planterSoil.position.set(-1.5, 0.69, -15.9);
  group.add(planterSoil);

  // Decorative low shrubs inside the semi-circular planter
  const shrubMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.leafGreen,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });
  [
    [-2.4, -14.9, 0.8],
    [-1.5, -14.7, 0.95],
    [-0.6, -14.9, 0.8],
  ].forEach(([sx, sz, size]) => {
    for (let k = 0; k < 2; k++) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 0.85), shrubMat);
      card.position.set(sx, 0.96, sz);
      card.rotation.y = (k * Math.PI) / 2 + 0.4;
      group.add(card);
    }
  });

  // 3 Flagpoles (Center tallest: animated Iran flag; Sides: University of Medical Sciences flags framed cleanly outside the sign)
  const flagConfigs: Array<[number, number, number, boolean, number]> = [
    [-3.15, -14.1, 5.5, false, -1],
    [-1.5, -13.65, 7.6, true, 1],
    [0.15, -14.1, 5.5, false, 1],
  ];
  flagConfigs.forEach(([fx, fz, fh, isIran, sideDir]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 1.45, 10), M.orangePad);
    pad.position.set(fx, 0.725, fz);
    pad.castShadow = true;
    group.add(pad);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, fh, 10), M.whiteMetal);
    pole.position.set(fx, fh / 2, fz);
    pole.castShadow = true;
    group.add(pole);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), M.gold);
    finial.position.set(fx, fh + 0.04, fz);
    group.add(finial);

    if (isIran) {
      const fGeo = new THREE.PlaneGeometry(1.75, 1.05, 14, 6);
      fGeo.translate(0.875, 0, 0);
      const origPositions = new Float32Array(fGeo.attributes.position.array);
      const flagMesh = new THREE.Mesh(
        fGeo,
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: T.iranFlag,
          side: THREE.DoubleSide,
          roughness: 0.78,
        })
      );
      flagMesh.position.set(fx, fh - 0.58, fz);
      flagMesh.castShadow = true;
      group.add(flagMesh);
      animatedFlags.push({ mesh: flagMesh, origPositions, phaseOffset: 0 });
    } else {
      const uf = new THREE.Mesh(
        new THREE.PlaneGeometry(0.82, 1.18),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: T.uniFlag,
          side: THREE.DoubleSide,
          roughness: 0.8,
        })
      );
      uf.position.set(fx + sideDir * 0.43, fh - 0.66, fz);
      uf.rotation.y = sideDir * 0.24;
      group.add(uf);
    }
  });

  // Iconic Outdoor LED Display on Thick Orange Padded Column (X = -6.2, Z = -14.8)
  const ledGroup = new THREE.Group();
  ledGroup.position.set(-6.2, 0, -14.8);
  const ledBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.14, 14), M.concrete);
  ledBase.position.y = 0.07;
  ledGroup.add(ledBase);
  const ledPost = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.33, 2.7, 14), M.orangePad);
  ledPost.position.y = 1.42;
  ledPost.castShadow = true;
  ledGroup.add(ledPost);
  const ledCasing = new THREE.Mesh(new THREE.BoxGeometry(3.25, 2.15, 0.36), M.darkMetal);
  ledCasing.position.y = 3.68;
  ledCasing.castShadow = true;
  ledGroup.add(ledCasing);
  const ledScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.96, 1.88),
    new THREE.MeshStandardMaterial({ color: 0x24313f, roughness: 0.28, metalness: 0.25 })
  );
  ledScreen.position.set(0, 3.68, 0.19);
  ledGroup.add(ledScreen);
  // Subtle top weather speakers/brackets seen in Photo 19
  [-1.3, 1.3].forEach((sx) => {
    const spk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.2), M.darkMetal);
    spk.position.set(sx, 4.84, 0.02);
    ledGroup.add(spk);
  });
  ledGroup.add(createContactShadow(0.7, 0.7, M));
  group.add(ledGroup);

  // Arched Steel Canopy Pavilion Tucked Cleanly Into the Recessed Corner ("چاکه") Beside & Behind Left Main Stairs
  // (X: -10.28..-4.44, Z: -20.56..-18.42 — flush with left staircase back rail Z=-18.38 & 100% north of red track stripe!)
  const canopyGroup = new THREE.Group();
  const canopyMinX = -10.28;
  const canopyMaxX = -4.44;
  const canopyLenX = canopyMaxX - canopyMinX; // 5.84m spanning from West corner cleanly into the stair recess against stage!
  const canopyCenterX = (canopyMinX + canopyMaxX) / 2;
  const canopyBackZ = -20.54;
  const canopyFrontZ = -18.44;
  const canopyCenterZ = (canopyBackZ + canopyFrontZ) / 2; // -19.49
  const canopyHalfD = (canopyFrontZ - canopyBackZ) / 2; // 1.05m
  const canopyEaveY = 2.68;

  // Raised concrete base pad with red perimeter curb lip tucked cleanly behind the left stairs (Photo 814!)
  const canopyBaseSlab = new THREE.Mesh(
    new THREE.BoxGeometry(canopyLenX, 0.08, canopyFrontZ - canopyBackZ),
    M.concrete
  );
  canopyBaseSlab.position.set(canopyCenterX, 0.04, canopyCenterZ);
  canopyBaseSlab.receiveShadow = true;
  canopyGroup.add(canopyBaseSlab);

  const canopyRedLip = new THREE.Mesh(
    new THREE.BoxGeometry(canopyLenX + 0.04, 0.11, 0.09),
    M.redPipe
  );
  canopyRedLip.position.set(canopyCenterX, 0.055, canopyFrontZ + 0.02);
  canopyGroup.add(canopyRedLip);
  const canopyRedLipW = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.11, canopyFrontZ - canopyBackZ + 0.06),
    M.redPipe
  );
  canopyRedLipW.position.set(canopyMinX - 0.02, 0.055, canopyCenterZ);
  canopyGroup.add(canopyRedLipW);

  // Barrel-vaulted arched roof curving across Z (gable faces West -X, vault runs East-West right into the stair pocket!)
  const archShape = new THREE.Shape();
  const archSpanHalf = canopyHalfD + 0.1;
  const archRise = 0.52;
  const archThick = 0.06;
  archShape.moveTo(-archSpanHalf, 0);
  archShape.quadraticCurveTo(0, archRise, archSpanHalf, 0);
  archShape.lineTo(archSpanHalf, archThick);
  archShape.quadraticCurveTo(0, archRise + archThick, -archSpanHalf, archThick);
  archShape.closePath();

  const canopyRoofGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: canopyLenX + 0.08,
    bevelEnabled: false,
    curveSegments: 16,
  });
  // Extrude runs along +Z initially; rotate +90deg around Y so arch curves in Z and extrudes along +X!
  canopyRoofGeo.rotateY(Math.PI / 2);
  canopyRoofGeo.translate(canopyMinX - 0.04, canopyEaveY, canopyCenterZ);
  const canopyRoof = new THREE.Mesh(
    canopyRoofGeo,
    new THREE.MeshStandardMaterial({ color: 0xd8dfe6, roughness: 0.42, metalness: 0.32 })
  );
  canopyRoof.castShadow = true;
  canopyRoof.receiveShadow = true;
  canopyGroup.add(canopyRoof);

  // White steel perimeter beams & 3 arched truss chord tie-beams (West end, stair-corner bay divider, East stage end)
  [canopyFrontZ, canopyBackZ].forEach((bz) => {
    const longBeam = new THREE.Mesh(new THREE.BoxGeometry(canopyLenX, 0.08, 0.08), M.whiteMetal);
    longBeam.position.set(canopyCenterX, canopyEaveY, bz);
    canopyGroup.add(longBeam);
  });
  [-10.22, -7.36, -4.5].forEach((tx) => {
    const tieBeam = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, canopyFrontZ - canopyBackZ), M.whiteMetal);
    tieBeam.position.set(tx, canopyEaveY, canopyCenterZ);
    canopyGroup.add(tieBeam);
    const kingPost = new THREE.Mesh(new THREE.BoxGeometry(0.05, archRise * 0.52, 0.05), M.whiteMetal);
    kingPost.position.set(tx, canopyEaveY + archRise * 0.26, canopyCenterZ);
    canopyGroup.add(kingPost);
  });

  // Orange foam-padded corner posts along the exposed West bay + white structural posts tucked inside the stair pocket
  [
    [-10.22, canopyFrontZ, true],
    [-7.36, canopyFrontZ, true],
    [-10.22, canopyBackZ, true],
    [-7.36, canopyBackZ, false],
    [-4.5, canopyFrontZ, false],
    [-4.5, canopyBackZ, false],
  ].forEach(([px, pz, isOrange]) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(isOrange ? 0.068 : 0.045, isOrange ? 0.068 : 0.045, canopyEaveY, 8),
      isOrange ? M.orangePad : M.whiteMetal
    );
    post.position.set(px as number, canopyEaveY / 2, pz as number);
    post.castShadow = true;
    canopyGroup.add(post);
  });

  // Colorful blue/white/red cubic bench tucked tightly along the brick wall inside the canopy (Photo 814!)
  const benchBlockCols = [0x1d4ed8, 0xe2e8f0, 0x1d4ed8, 0xb91c1c, 0x1d4ed8];
  benchBlockCols.forEach((col, i) => {
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.42, 0.46),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })
    );
    block.position.set(-9.75 + i * 0.72, 0.29, -20.06);
    block.castShadow = true;
    canopyGroup.add(block);
  });
  const canopyBenchTop = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.065, 0.54), M.whiteMetal);
  canopyBenchTop.position.set(-8.31, 0.53, -20.06);
  canopyBenchTop.castShadow = true;
  canopyGroup.add(canopyBenchTop);

  const canopySeats: SeatPoint[] = [-9.4, -8.3, -7.2].map((sx, idx) => ({
    id: idx,
    row: 0,
    col: idx,
    side: 'north',
    x: sx,
    y: 0.08,
    z: -20.06,
    aisleX: sx,
    aisleZ: -17.92,
    yaw: Math.PI,
    label: 'نیمکت سایبان قوسی حیاط',
    sitEyeHeight: 1.06,
    triggersPortal: false,
  }));
  const canopySeatHitboxMesh = buildSeatHitboxMesh(canopySeats, 'canopy_bench_seat_hitboxes');
  if (canopySeatHitboxMesh) {
    canopyGroup.add(canopySeatHitboxMesh);
  }

  // Two AC units mounted neatly on the brick wall directly beneath the arched canopy (Photo 814!)
  const capAC1 = createACUnit(M);
  capAC1.position.set(-9.55, 2.02, -20.58);
  canopyGroup.add(capAC1);
  const capAC2 = createACUnit(M);
  capAC2.position.set(-8.25, 2.02, -20.58);
  canopyGroup.add(capAC2);
  group.add(canopyGroup);

  // Small Wood-Tone Awning Right of Main Stairs (X: 4.6..7.0, Z: -20.55..-18.75 — 100% clear of right stairs!)
  const rightAwning = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.12, 1.8),
    new THREE.MeshStandardMaterial({ color: 0xc27742, roughness: 0.72 })
  );
  rightAwning.position.set(5.8, 3.15, -19.65);
  rightAwning.rotation.x = 0.12;
  rightAwning.castShadow = true;
  group.add(rightAwning);
  [
    [4.72, -18.85],
    [6.88, -18.85],
  ].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 3.05, 8), M.whiteMetal);
    p.position.set(px, 1.525, pz);
    group.add(p);
  });

  // =========================================================================
  // C. NORTH-WEST WING, CONNECTING PASSAGE & SHARED BOUNDARY WALL
  //    Mounted in sharedBoundaryGroup so walking deep into Girls' Yard NEVER hides the doorway wall!
  // =========================================================================
  const nwWing = new THREE.Mesh(new THREE.BoxGeometry(16.9, 8.2, 6.4), M.brick);
  nwWing.position.set(-18.95, 4.1, -30.3);
  nwWing.castShadow = true;
  nwWing.receiveShadow = true;
  sharedBoundaryGroup.add(nwWing);

  const nwFascia = new THREE.Mesh(new THREE.BoxGeometry(17.0, 0.85, 6.7), M.fascia);
  nwFascia.position.set(-19.0, 7.85, -30.2);
  sharedBoundaryGroup.add(nwFascia);

  [-25.0, -21.4, -17.8, -14.2].forEach((wx) => {
    const w2 = createFramedBarredWindow(2.2, 1.45, M, 6);
    w2.position.set(wx, 5.9, -27.1);
    sharedBoundaryGroup.add(w2);
    const w1 = createFramedBarredWindow(2.2, 1.45, M, 6);
    w1.position.set(wx, 2.35, -27.1);
    sharedBoundaryGroup.add(w1);
  });

  // 3 Wall-Mounted AC Units along the Back Exit Concrete Corridor
  [-14.8, -18.8, -22.8].forEach((ax) => {
    const ac = createACUnit(M);
    ac.position.set(ax, 3.35, -27.1);
    sharedBoundaryGroup.add(ac);
  });

  // Concrete corridor ground strip tucked right behind the connecting doorway (ends cleanly at X = -13.55 before exterior basement stairs!)
  const sharedCorrFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(13.85, 5.4),
    new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.9 })
  );
  sharedCorrFloor.rotation.x = -Math.PI / 2;
  sharedCorrFloor.position.set(-20.475, 0.025, -24.6);
  sharedCorrFloor.receiveShadow = true;
  sharedBoundaryGroup.add(sharedCorrFloor);

  // Walkable Basement Entrance Stairs, Plaque & Automatic Sliding Glass Doors are built in buildBasementCentral.ts at X=-10.5, Z=-25.45!

  // Barred ground window on Main Building West Wall beside the 3-tree citrus planter
  const westMainWin = createFramedBarredWindow(2.25, 1.35, M, 7);
  westMainWin.rotation.y = -Math.PI / 2;
  westMainWin.position.set(-10.5, 1.55, -21.9);
  group.add(westMainWin);

  // Rectangular Stone-Curbed 3-Tree Sour-Orange Planter running NORTH-SOUTH flush along Main Building West Wall!
  const citrusCurb = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.5, 4.8), M.stoneCurb);
  citrusCurb.position.set(-11.825, 0.25, -21.6);
  citrusCurb.castShadow = true;
  citrusCurb.receiveShadow = true;
  group.add(citrusCurb);

  const citrusSoil = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.04, 4.5), M.soil);
  citrusSoil.position.set(-11.825, 0.51, -21.6);
  group.add(citrusSoil);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.56, 0.36), M.orangePad);
  bumper.position.set(-13.06, 0.28, -19.24);
  group.add(bumper);

  // Open Walkable Brick Passageway Connecting Boys' Back Corridor to Girls' School NE Corner
  const backPierS = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.6, 2.95), M.brick);
  backPierS.position.set(-27.1, 1.8, -23.675);
  backPierS.castShadow = true;
  backPierS.receiveShadow = true;
  sharedBoundaryGroup.add(backPierS);

  const backPierN = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.6, 0.55), M.brick);
  backPierN.position.set(-27.1, 1.8, -26.825);
  backPierN.castShadow = true;
  sharedBoundaryGroup.add(backPierN);

  const backLintel = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.05, 1.4), M.brick);
  backLintel.position.set(-27.1, 3.075, -25.85);
  backLintel.castShadow = true;
  sharedBoundaryGroup.add(backLintel);

  const passFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 1.44), M.whiteMetal);
  passFrameTop.position.set(-27.1, 2.53, -25.85);
  sharedBoundaryGroup.add(passFrameTop);
  [-26.53, -25.17].forEach((pz) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.55, 0.07), M.whiteMetal);
    jamb.position.set(-27.1, 1.275, pz);
    sharedBoundaryGroup.add(jamb);
  });
  const passOrangePad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.55, 0.18), M.orangePad);
  passOrangePad.position.set(-27.42, 0.775, -25.12);
  sharedBoundaryGroup.add(passOrangePad);

  // Bi-Directional Swinging Frosted-Glass & White Aluminum Double Doors at the Boys-to-Girls Passage
  const passDoorH = 2.46;
  const passLeafW = 0.64;
  const passGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.28,
    metalness: 0.16,
    transparent: true,
    opacity: 0.84,
  });
  const buildPassageLeaf = (sideSign: 1 | -1): THREE.Group => {
    const leaf = new THREE.Group();
    const frameT = 0.055;
    const stileW = 0.065;
    const stileOuter = new THREE.Mesh(new THREE.BoxGeometry(frameT, passDoorH, stileW), doorFrameWhite);
    stileOuter.position.set(0, passDoorH / 2, sideSign * (stileW / 2));
    leaf.add(stileOuter);
    const stileInner = new THREE.Mesh(new THREE.BoxGeometry(frameT, passDoorH, stileW), doorFrameWhite);
    stileInner.position.set(0, passDoorH / 2, sideSign * (passLeafW - stileW / 2));
    leaf.add(stileInner);
    const kick = new THREE.Mesh(new THREE.BoxGeometry(frameT, 0.32, passLeafW), doorFrameWhite);
    kick.position.set(0, 0.16, sideSign * (passLeafW / 2));
    leaf.add(kick);
    const midRail = new THREE.Mesh(new THREE.BoxGeometry(frameT, 0.12, passLeafW), doorFrameWhite);
    midRail.position.set(0, 1.15, sideSign * (passLeafW / 2));
    leaf.add(midRail);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(frameT, 0.08, passLeafW), doorFrameWhite);
    topRail.position.set(0, passDoorH - 0.04, sideSign * (passLeafW / 2));
    leaf.add(topRail);

    const glassW = passLeafW - stileW * 2;
    const lowGlass = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.76, glassW), passGlassMat);
    lowGlass.position.set(0, 0.71, sideSign * (passLeafW / 2));
    leaf.add(lowGlass);
    const upGlass = new THREE.Mesh(new THREE.BoxGeometry(0.018, 1.16, glassW), passGlassMat);
    upGlass.position.set(0, 1.8, sideSign * (passLeafW / 2));
    leaf.add(upGlass);

    [-0.048, 0.048].forEach((hx) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 8), M.chrome);
      bar.position.set(hx, 1.08, sideSign * (passLeafW - 0.095));
      leaf.add(bar);
    });
    return leaf;
  };

  const passLeftPivot = new THREE.Group();
  passLeftPivot.position.set(-27.1, 0, -26.5);
  passLeftPivot.add(buildPassageLeaf(1));
  sharedBoundaryGroup.add(passLeftPivot);

  const passRightPivot = new THREE.Group();
  passRightPivot.position.set(-27.1, 0, -25.2);
  passRightPivot.add(buildPassageLeaf(-1));
  sharedBoundaryGroup.add(passRightPivot);

  // Frosted daylight occluder behind closed passage door when opposite campus is culled (zero black void!)
  const passageOccluder = new THREE.Mesh(
    new THREE.PlaneGeometry(1.32, 2.46),
    new THREE.MeshBasicMaterial({ color: 0xcfe4f8, side: THREE.DoubleSide })
  );
  passageOccluder.rotation.y = Math.PI / 2;
  passageOccluder.position.set(-27.1, 1.24, -25.85);
  passageOccluder.visible = false;
  sharedBoundaryGroup.add(passageOccluder);

  // Iconic Burgundy "مدرسه دخترانه →" Sign mounted cleanly on Boys' side of South pier
  const copySignBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.88, 1.42),
    [
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.copyShopSign, roughness: 0.42 }),
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
    ]
  );
  copySignBoard.position.set(-26.74, 1.98, -24.15);
  sharedBoundaryGroup.add(copySignBoard);

  // Green Ivy Fence & North Planting Bed Curb Separating Futsal Pitch from Back Corridor
  const ivyNorth = new THREE.Mesh(new THREE.BoxGeometry(10.6, 2.6, 0.36), M.ivyWall);
  ivyNorth.position.set(-21.5, 1.3, -22.2);
  ivyNorth.castShadow = true;
  sharedBoundaryGroup.add(ivyNorth);

  const ivyBedCurb = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.28, 1.6), M.stoneCurb);
  ivyBedCurb.position.set(-21.5, 0.14, -23.22);
  ivyBedCurb.receiveShadow = true;
  sharedBoundaryGroup.add(ivyBedCurb);

  const ivyBedSoil = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.04, 1.32), M.soil);
  ivyBedSoil.position.set(-21.5, 0.29, -23.22);
  sharedBoundaryGroup.add(ivyBedSoil);

  // =========================================================================
  // D. NORTH-EAST HIGH SCHOOL 2ND CYCLE WING ("دبیرستان دوره دوم")
  //    (X: 20.6..31.1, Z: -26.4..-18.8 — clean 0.1m shadow seam from Main Building!)
  // =========================================================================
  const hsMain = new THREE.Mesh(new THREE.BoxGeometry(10.5, 9.4, 7.6), M.brick);
  hsMain.position.set(25.85, 4.7, -22.6);
  hsMain.castShadow = true;
  hsMain.receiveShadow = true;
  group.add(hsMain);

  // Clean recessed dark expansion seam between Main Building (20.5) & HS Building (20.6)
  const expansionSeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 8.9, 5.4),
    new THREE.MeshStandardMaterial({ color: 0x38342e, roughness: 0.92 })
  );
  expansionSeam.position.set(20.55, 4.45, -23.5);
  group.add(expansionSeam);

  // Third-Floor Penthouse Attic
  const hsPent = new THREE.Mesh(new THREE.BoxGeometry(9.2, 2.5, 6.2), M.brick);
  hsPent.position.set(25.85, 10.65, -23.0);
  hsPent.castShadow = true;
  group.add(hsPent);

  const hsFascia = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.88, 7.9), M.fascia);
  hsFascia.position.set(25.85, 9.0, -22.5);
  group.add(hsFascia);

  // 3D Framed Windows on HS Wing (matching Photo 5 & 10)
  [22.3, 24.7, 27.1, 29.5].forEach((wx) => {
    const w2 = createFramedBarredWindow(1.85, 1.4, M, 6);
    w2.position.set(wx, 6.75, -18.8);
    group.add(w2);
    if (wx > 25.5) {
      const w1 = createFramedBarredWindow(1.85, 1.4, M, 6);
      w1.position.set(wx, 3.65, -18.8);
      group.add(w1);
    }
  });
  [23.9, 27.6].forEach((wx) => {
    const wp = createFramedBarredWindow(2.4, 1.32, M, 7);
    wp.position.set(wx, 10.68, -19.9);
    group.add(wp);
  });

  // Architectural Recessed Entrance Vestibule & High-Quality Double Aluminum/Glass School Door
  const hsFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.34, metalness: 0.48 });
  const hsVestibuleBack = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 3.45, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x263547, roughness: 0.72 })
  );
  hsVestibuleBack.position.set(23.5, 3.05, -18.78);
  group.add(hsVestibuleBack);

  // Outer surround jambs + deep lintel canopy framing the entrance cleanly above landing (Y = 1.32)
  const hsCanopyTop = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.24, 0.68), hsFrameMat);
  hsCanopyTop.position.set(23.5, 4.78, -18.46);
  hsCanopyTop.castShadow = true;
  group.add(hsCanopyTop);
  const hsCanopyLight = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.04, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d6, emissiveIntensity: 0.85, roughness: 0.2 })
  );
  hsCanopyLight.position.set(23.5, 4.65, -18.36);
  group.add(hsCanopyLight);
  [-1.62, 1.62].forEach((sx) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.44, 0.34), hsFrameMat);
    jamb.position.set(23.5 + sx, 3.04, -18.66);
    jamb.castShadow = true;
    group.add(jamb);
  });

  // Detailed Double Entrance Door + Sidelights + Transom + Stainless Kickplates + Chrome Pull Handles
  const hsDoorGroup = new THREE.Group();
  hsDoorGroup.position.set(23.5, 1.32, -18.62);
  const hsTransom = new THREE.Mesh(new THREE.BoxGeometry(3.06, 0.09, 0.1), hsFrameMat);
  hsTransom.position.set(0, 2.48, 0.04);
  hsDoorGroup.add(hsTransom);
  // Transom glass & decorative vertical mullions
  const hsTransomGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.96, 0.82), ornateGlassMat);
  hsTransomGlass.position.set(0, 2.94, 0.06);
  hsDoorGroup.add(hsTransomGlass);
  [-0.95, 0, 0.95].forEach((mx) => {
    const tMul = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.86, 0.07), hsFrameMat);
    tMul.position.set(mx, 2.94, 0.05);
    hsDoorGroup.add(tMul);
  });
  // Twin operable center leaves + narrow sidelights
  [-0.47, 0.47].forEach((lx, idx) => {
    const leafBg = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.44, 0.06), hsFrameMat);
    leafBg.position.set(lx, 1.22, 0.03);
    hsDoorGroup.add(leafBg);
    const upperGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.34), ornateGlassMat);
    upperGlass.position.set(lx, 1.66, 0.065);
    hsDoorGroup.add(upperGlass);
    const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.075), hsFrameMat);
    midRail.position.set(lx, 0.94, 0.04);
    hsDoorGroup.add(midRail);
    const kickPlate = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 0.075), M.chrome);
    kickPlate.position.set(lx, 0.18, 0.045);
    hsDoorGroup.add(kickPlate);
    const pullX = idx === 0 ? lx + 0.32 : lx - 0.32;
    const pullBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.56, 10), M.chrome);
    pullBar.position.set(pullX, 1.12, 0.11);
    hsDoorGroup.add(pullBar);
    [-0.22, 0.22].forEach((dy) => {
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.08, 8), M.chrome);
      mount.rotation.x = Math.PI / 2;
      mount.position.set(pullX, 1.12 + dy, 0.075);
      hsDoorGroup.add(mount);
    });
  });
  [-1.22, 1.22].forEach((sx) => {
    const sideFrame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 2.44, 0.06), hsFrameMat);
    sideFrame.position.set(sx, 1.22, 0.03);
    hsDoorGroup.add(sideFrame);
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 1.98), ornateGlassMat);
    sideGlass.position.set(sx, 1.38, 0.065);
    hsDoorGroup.add(sideGlass);
  });
  // Aluminum threshold step plate
  const hsThreshold = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.04, 0.26), M.chrome);
  hsThreshold.position.set(0, 0.02, 0.12);
  hsDoorGroup.add(hsThreshold);
  group.add(hsDoorGroup);

  const hsSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 1.05, 0.14),
    [
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.highSchoolSign, roughness: 0.9, metalness: 0.0 }),
      M.darkMetal,
    ]
  );
  hsSign.position.set(23.5, 5.45, -18.7);
  group.add(hsSign);

  // High School Walkable Concrete Landing & 7-Step Ramp-Stairs (X: 20.2..25.8, Z: -18.75..-16.5)
  const hsLanding = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.32, 2.25), M.concrete);
  hsLanding.position.set(24.4, 0.66, -17.625);
  hsLanding.castShadow = true;
  hsLanding.receiveShadow = true;
  group.add(hsLanding);

  const hsStepW = 2.8 / 7;
  for (let s = 0; s < 7; s++) {
    const sh = ((s + 1) / 7) * 1.32;
    const st = new THREE.Mesh(new THREE.BoxGeometry(hsStepW + 0.015, sh, 2.25), M.concrete);
    st.position.set(20.2 + (s + 0.5) * hsStepW, sh / 2, -17.625);
    st.castShadow = true;
    st.receiveShadow = true;
    group.add(st);
  }

  // Exact Silver Railings on HS Stairs
  group.add(
    createStairRailing(new THREE.Vector3(20.2, 0.08, -16.54), new THREE.Vector3(23.0, 1.32, -16.54), 0.92, 4, M.whiteMetal)
  );
  group.add(
    createStairRailing(new THREE.Vector3(23.0, 1.32, -16.54), new THREE.Vector3(25.76, 1.32, -16.54), 0.92, 3, M.whiteMetal)
  );
  group.add(
    createStairRailing(new THREE.Vector3(25.76, 1.32, -16.54), new THREE.Vector3(25.76, 1.32, -18.7), 0.92, 2, M.whiteMetal)
  );

  // Two Flagpoles flanking HS Stairs cleanly outside the overhead sign (zero sign overlap!)
  const hsFlags: Array<[number, number, number, boolean]> = [
    [20.1, -16.25, 5.8, false],
    [25.65, -16.25, 6.1, true],
  ];
  hsFlags.forEach(([fx, fz, fh, isIran]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.064, 1.45, 8), M.orangePad);
    pad.position.set(fx, 0.725, fz);
    group.add(pad);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, fh, 8), M.whiteMetal);
    pole.position.set(fx, fh / 2, fz);
    group.add(pole);

    if (isIran) {
      const g = new THREE.PlaneGeometry(1.35, 0.85, 10, 4);
      g.translate(0.675, 0, 0);
      const origPositions = new Float32Array(g.attributes.position.array);
      const mesh = new THREE.Mesh(
        g,
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: T.iranFlag,
          side: THREE.DoubleSide,
          roughness: 0.72,
        })
      );
      mesh.position.set(fx, fh - 0.5, fz);
      group.add(mesh);
      animatedFlags.push({ mesh, origPositions, phaseOffset: 1.4 });
    } else {
      const uf = new THREE.Mesh(
        new THREE.PlaneGeometry(0.82, 1.18),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: T.uniFlag,
          side: THREE.DoubleSide,
          roughness: 0.75,
        })
      );
      uf.position.set(fx - 0.42, fh - 0.65, fz);
      uf.rotation.y = -0.35;
      group.add(uf);
    }
  });

  // Colorful Curb Blocks, Soil Bed, AC Units & Orange Bin East of HS Stairs (all safely inside East Wall X=31.1!)
  const curbColors = [0x1d4ed8, 0xf1f5f9, 0xc81e1e, 0xeab308];
  for (let ci = 0; ci < 6; ci++) {
    const blk = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.34, 0.32),
      new THREE.MeshStandardMaterial({ color: curbColors[ci % curbColors.length], roughness: 0.76 })
    );
    blk.position.set(26.55 + ci * 0.74, 0.17, -17.25);
    blk.receiveShadow = true;
    group.add(blk);
  }
  const hsSoilBed = new THREE.Mesh(new THREE.BoxGeometry(4.44, 0.24, 1.25), M.soil);
  hsSoilBed.position.set(28.4, 0.12, -18.08);
  group.add(hsSoilBed);

  const hsAc1 = createACUnit(M);
  hsAc1.position.set(26.7, 2.7, -18.8);
  group.add(hsAc1);
  const hsAc2 = createACUnit(M);
  hsAc2.position.set(29.6, 2.5, -18.8);
  group.add(hsAc2);

  const hsOrangeBin = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.82, 0.48), M.orangePad);
  hsOrangeBin.position.set(26.05, 0.41, -17.45);
  hsOrangeBin.castShadow = true;
  group.add(hsOrangeBin);

  scene.add(group);
  return {
    animatedFlags,
    entranceDoors: {
      leftPivot: leftDoorPivot,
      rightPivot: rightDoorPivot,
      centerX: -1.5,
      centerZ: -20.76,
    },
    entrancePortalGroup,
    entranceInteriorOccluder,
    entranceExteriorOccluder,
    passageDoors: {
      leftPivot: passLeftPivot,
      rightPivot: passRightPivot,
      centerX: -27.1,
      centerZ: -25.85,
    },
    passageOccluder,
    sharedBoundaryGroup,
    canopySeats,
    canopySeatHitboxMesh,
  };
}
