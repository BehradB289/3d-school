import * as THREE from 'three';
import {
  buildSeatHitboxMesh,
  createACUnit,
  createContactShadow,
  createFramedBarredWindow,
  createGoalNetGeometry,
  createRailSegment,
  createStairRailing,
} from '../geometryHelpers';
import type { SchoolMaterials } from '../materials';
import type { SchoolTextures } from '../textures';
import type { SeatPoint } from '../types';
import type { AnimatedFlagRef } from './buildMainBuildings';

export interface GirlsSchoolResult {
  walkableGround: THREE.Mesh;
  animatedFlags: AnimatedFlagRef[];
  seats: SeatPoint[];
  seatHitboxMesh: THREE.InstancedMesh | null;
}

/**
 * Builds the connected Girls' Elementary School (دبستان دخترانه علوم پزشکی شیراز)
 * situated West of the Boys' School dividing wall (X: -65.0..-27.4, Z: -33.5..26.2).
 *
 * Every structure butt-joints cleanly with STRUCTURAL_BOXES, WALKABLE_ZONES, and CAMPUS_COLLIDERS
 * (0.000m interpenetration, lightweight shared materials & instanced leaves).
 */
export function buildGirlsSchool(
  scene: THREE.Scene,
  T: SchoolTextures,
  M: SchoolMaterials
): GirlsSchoolResult {
  const group = new THREE.Group();
  group.name = 'girls_elementary_school';
  const animatedFlags: AnimatedFlagRef[] = [];
  const seats: SeatPoint[] = [];

  // Shared Girls' School Signature Accent Materials (Lilac-Purple, Burgundy-Rose, Terracotta)
  const lilacMat = new THREE.MeshStandardMaterial({
    color: 0xa67cb2,
    roughness: 0.42,
    metalness: 0.28,
  });
  const lilacLightMat = new THREE.MeshStandardMaterial({
    color: 0xc9a8d6,
    roughness: 0.56,
    metalness: 0.12,
  });
  const burgundyMat = new THREE.MeshStandardMaterial({
    color: 0x8e3352,
    roughness: 0.46,
    metalness: 0.24,
  });
  const terracottaAwningMat = new THREE.MeshStandardMaterial({
    color: 0xc85e37,
    roughness: 0.68,
    metalness: 0.06,
  });
  const stairTurfMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.stairTurf,
    roughness: 0.94,
    metalness: 0.0,
  });
  const honorBannerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.girlsHonorBanner,
    roughness: 0.52,
  });
  const riverMuralMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.girlsRiverMural,
    roughness: 0.78,
  });
  const bitaDoorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.bitaDoor,
    roughness: 0.46,
  });

  // Architectural Recessed Gravel Roof Material (eliminates ugly brick stretching from aerial view!)
  const roofDeckMat = new THREE.MeshStandardMaterial({
    color: 0xc4c7cc,
    roughness: 0.94,
    metalness: 0.02,
  });

  // =========================================================================
  // A. COURTYARD TURF GROUND, CLEAR PASSAGE APRON, MITERED RED TRACK & COURT LINES
  //    (Proportional turf repeat matches Boys' Yard 100% seamlessly from aerial view!)
  // =========================================================================
  const girlsTurfTex = T.turf.clone();
  girlsTurfTex.repeat.set(16, 22);
  girlsTurfTex.needsUpdate = true;
  const girlsTurfBump = T.turfBump.clone();
  girlsTurfBump.repeat.set(16, 22);
  girlsTurfBump.needsUpdate = true;

  const girlsTurfMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: girlsTurfTex,
    bumpMap: girlsTurfBump,
    bumpScale: 0.015,
    roughness: 0.92,
    metalness: 0.0,
  });
  // Spans strictly inside perimeter walls: X: -64.7..-27.4 (width 37.3, center -46.05), Z: -27.1..25.6 (depth 52.7, center -0.75)
  const walkableGround = new THREE.Mesh(new THREE.PlaneGeometry(37.3, 52.7), girlsTurfMat);
  walkableGround.rotation.x = -Math.PI / 2;
  walkableGround.position.set(-46.05, 0, -0.75);
  walkableGround.receiveShadow = true;
  group.add(walkableGround);

  // Clean outer perimeter sidewalk frame around West/North/South edges for crisp aerial presentation
  const outerWalkWest = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 62.5), M.concrete);
  outerWalkWest.rotation.x = -Math.PI / 2;
  outerWalkWest.position.set(-66.6, -0.02, -3.5);
  outerWalkWest.receiveShadow = true;
  group.add(outerWalkWest);

  // Clear concrete threshold landing extending cleanly through the connecting doorway (X: -29.8..-26.8, Z: -26.65..-25.05)
  const passApron = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.04, 1.62), M.concrete);
  passApron.position.set(-28.3, 0.02, -25.85);
  passApron.receiveShadow = true;
  group.add(passApron);

  // Crisp Mitered L-Shaped Red Artificial Turf Track (N-S along X = -53.2, turns East at Z = 10.6 toward Mosque stairs)
  const redTrackMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.redTurf,
    roughness: 0.88,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const redNS = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 36.8), redTrackMat);
  redNS.rotation.x = -Math.PI / 2;
  redNS.position.set(-53.2, 0.022, -7.18);
  redNS.receiveShadow = true;
  group.add(redNS);

  const redEW = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 1.24), redTrackMat);
  redEW.rotation.x = -Math.PI / 2;
  redEW.position.set(-46.48, 0.022, 10.6);
  redEW.receiveShadow = true;
  group.add(redEW);

  // Clean White Courtyard Court Markings (West Mini-Futsal Pitch + East/Center Main Play & Basketball Court)
  const playLineMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.96,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const addCourtLine = (x: number, z: number, w: number, d: number) => {
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(w, d), playLineMat);
    ln.rotation.x = -Math.PI / 2;
    ln.position.set(x, 0.024, z);
    group.add(ln);
  };
  const addCourtArc = (x: number, z: number, r: number, startAng = 0, lenAng = Math.PI * 2) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.13, r, 32, 1, startAng, lenAng), playLineMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.024, z);
    group.add(ring);
  };

  // 1. West Mini-Futsal Pitch Lines (X: -60.5..-54.5, Z: -23.9..15.3, centered on aligned goals at X = -57.5!)
  const lw = 0.13;
  addCourtLine(-60.5, -4.3, lw, 39.2);
  addCourtLine(-54.5, -4.3, lw, 39.2);
  addCourtLine(-57.5, -23.9, 6.0 + lw, lw);
  addCourtLine(-57.5, 15.3, 6.0 + lw, lw);
  addCourtLine(-57.5, -4.3, 6.0, lw);
  addCourtArc(-57.5, -4.3, 1.85);
  addCourtArc(-57.5, -23.9, 2.5, Math.PI, Math.PI);
  addCourtArc(-57.5, 15.3, 2.5, 0, Math.PI);

  // 2. Center-East Main Play & Basketball Court Lines (X: -51.8..-33.2, Z: -18.8..9.6)
  addCourtLine(-51.8, -4.6, lw, 28.4);
  addCourtLine(-33.2, -4.6, lw, 28.4);
  addCourtLine(-42.5, -18.8, 18.6 + lw, lw);
  addCourtLine(-42.5, 9.6, 18.6 + lw, lw);
  addCourtLine(-42.5, -4.6, 18.6, lw);
  addCourtArc(-42.5, -4.6, 2.65);
  // Subtle key markings under North Basketball Hoop (-48.6, -18.8) & South Mosque Hoop (-38.35, 9.6)
  addCourtArc(-48.6, -18.8, 3.4, Math.PI, Math.PI);
  addCourtArc(-38.35, 9.6, 3.4, 0, Math.PI);

  // =========================================================================
  // B. NORTH 2-STORY MAIN GIRLS' BUILDING (X: -65.0..-27.4, Y: 0..8.6, Z: -33.5..-27.1)
  //    (Photos 958, 961, 963, 964 — seamless continuation of NW Wing with clean architectural roof!)
  // =========================================================================
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(37.6, 8.4, 6.4), M.brick);
  mainBody.position.set(-46.2, 4.2, -30.3);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);

  // Clean recessed gravel roof deck & perimeter parapet fascia (smooth, crisp aerial read!)
  const mainRoofDeck = new THREE.Mesh(new THREE.PlaneGeometry(37.1, 6.0), roofDeckMat);
  mainRoofDeck.rotation.x = -Math.PI / 2;
  mainRoofDeck.position.set(-46.2, 8.48, -30.3);
  mainRoofDeck.receiveShadow = true;
  group.add(mainRoofDeck);

  // Perimeter parapet walls framing the gravel roof (North, South, West, East)
  const mainParapetS = new THREE.Mesh(new THREE.BoxGeometry(37.66, 0.85, 0.34), M.fascia);
  mainParapetS.position.set(-46.2, 8.28, -27.08);
  mainParapetS.castShadow = true;
  group.add(mainParapetS);
  const mainParapetN = new THREE.Mesh(new THREE.BoxGeometry(37.66, 0.85, 0.34), M.fascia);
  mainParapetN.position.set(-46.2, 8.28, -33.42);
  group.add(mainParapetN);
  const mainParapetW = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.85, 6.68), M.fascia);
  mainParapetW.position.set(-64.9, 8.28, -30.25);
  group.add(mainParapetW);
  const mainParapetE = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.85, 6.68), M.fascia);
  mainParapetE.position.set(-27.5, 8.28, -30.25);
  group.add(mainParapetE);

  // Subtle architectural rooftop skylight & HVAC boxes (adds refined scale-model aerial detail!)
  [-56.0, -43.5, -33.5].forEach((rx) => {
    const mech = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 1.5), M.stoneCurb);
    mech.position.set(rx, 8.69, -30.6);
    mech.castShadow = true;
    group.add(mech);
  });

  const mainPlinth = new THREE.Mesh(new THREE.BoxGeometry(37.6, 0.46, 0.1), M.stoneCurb);
  mainPlinth.position.set(-46.2, 0.23, -27.06);
  group.add(mainPlinth);

  // 2nd Floor, 1st Floor & Basement Half-Windows along South Facade (Z = -27.1)
  const upperWinXs = [-62.0, -58.0, -54.0, -50.0, -43.5, -37.0, -33.0, -29.8];
  upperWinXs.forEach((wx) => {
    const w2 = createFramedBarredWindow(2.3, 1.48, M, 7);
    w2.position.set(wx, 6.18, -27.1);
    group.add(w2);

    if (Math.abs(wx - -43.5) > 3.5) {
      const w1 = createFramedBarredWindow(2.3, 1.48, M, 7);
      w1.position.set(wx, 3.05, -27.1);
      group.add(w1);
    }
  });

  // Basement half-windows along the bottom brick plinth (clearly visible in Photo 958!)
  [-61.5, -57.2, -52.8, -35.8, -32.2, -29.4].forEach((wx) => {
    const wb = createFramedBarredWindow(2.15, 0.82, M, 6);
    wb.position.set(wx, 0.78, -27.1);
    group.add(wb);
  });

  // Twin Sloped Terracotta Window Awnings flanking Central Entrance (Photos 958, 961, 963!)
  [
    [-49.5, 4.4],
    [-34.6, 6.6],
  ].forEach(([ax, aw]) => {
    const awning = new THREE.Mesh(new THREE.BoxGeometry(aw, 0.12, 0.72), terracottaAwningMat);
    awning.position.set(ax, 4.18, -26.78);
    awning.rotation.x = 0.24;
    awning.castShadow = true;
    group.add(awning);
  });

  // Wall-mounted AC units on Main Building facade
  [-59.8, -51.8, -31.4].forEach((ax) => {
    const ac = createACUnit(M);
    ac.position.set(ax, 3.55, -27.1);
    group.add(ac);
  });

  // =========================================================================
  // B2. CENTRAL ENTRANCE PORTAL, OVAL CERAMIC SIGN & DUAL PURPLE-RAILED STAIRS
  //     (Exact match to WALKABLE_ZONES: stage X -46.4..-40.6, Z -27.1..-22.9, Y=1.4)
  // =========================================================================
  const doorOuter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.75, 0.16), M.whiteMetal);
  doorOuter.position.set(-43.5, 2.775, -27.06);
  group.add(doorOuter);

  const ornateMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.ornateDoorPane,
    roughness: 0.24,
    metalness: 0.22,
  });
  [-0.95, 0.95].forEach((dx) => {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 2.42), ornateMat);
    pane.position.set(-43.5 + dx, 2.75, -26.97);
    group.add(pane);
  });

  // Porch overhang soffit above main entrance doors
  const porchSoffit = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.16, 0.95), M.fascia);
  porchSoffit.position.set(-43.5, 4.25, -26.64);
  porchSoffit.castShadow = true;
  group.add(porchSoffit);

  // Iconic Oval Blue Ceramic Sign ("مجتمع آموزشی دانشگاه علوم پزشکی شیراز • دبستان دخترانه")
  const girlsSignMesh = new THREE.Mesh(
    new THREE.BoxGeometry(4.65, 1.38, 0.14),
    [
      M.stoneCurb,
      M.stoneCurb,
      M.stoneCurb,
      M.stoneCurb,
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.girlsMainSign, roughness: 0.84 }),
      M.stoneCurb,
    ]
  );
  girlsSignMesh.position.set(-43.5, 5.08, -27.02);
  girlsSignMesh.castShadow = true;
  group.add(girlsSignMesh);

  // Raised Central Stage (X: -46.4..-40.6, Z: -27.1..-22.9, Y: 0..1.4)
  const stageBody = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.37, 4.2), lilacLightMat);
  stageBody.position.set(-43.5, 0.685, -25.0);
  stageBody.castShadow = true;
  stageBody.receiveShadow = true;
  group.add(stageBody);

  const stageTop = new THREE.Mesh(new THREE.BoxGeometry(5.82, 0.03, 4.22), stairTurfMat);
  stageTop.position.set(-43.5, 1.385, -25.0);
  stageTop.receiveShadow = true;
  group.add(stageTop);

  // Dual 7-Step Walkable Staircases (Green Turf Treads + Lilac-Purple Risers & Railings!)
  const numSteps = 7;
  const stepW = 2.8 / numSteps;
  const stepH = 1.4 / numSteps;
  for (let s = 0; s < numSteps; s++) {
    const h = (s + 1) * stepH;

    // West Staircase (X: -49.2..-46.4, Z: -25.1..-23.0)
    const rW = new THREE.Mesh(new THREE.BoxGeometry(stepW + 0.015, h - 0.025, 2.1), lilacLightMat);
    rW.position.set(-49.2 + (s + 0.5) * stepW, (h - 0.025) / 2, -24.05);
    rW.castShadow = true;
    rW.receiveShadow = true;
    group.add(rW);
    const tW = new THREE.Mesh(new THREE.BoxGeometry(stepW + 0.025, 0.028, 2.12), stairTurfMat);
    tW.position.set(-49.2 + (s + 0.5) * stepW, h - 0.014, -24.05);
    tW.receiveShadow = true;
    group.add(tW);

    // East Staircase (X: -40.6..-37.8, Z: -25.1..-23.0)
    const rE = new THREE.Mesh(new THREE.BoxGeometry(stepW + 0.015, h - 0.025, 2.1), lilacLightMat);
    rE.position.set(-37.8 - (s + 0.5) * stepW, (h - 0.025) / 2, -24.05);
    rE.castShadow = true;
    rE.receiveShadow = true;
    group.add(rE);
    const tE = new THREE.Mesh(new THREE.BoxGeometry(stepW + 0.025, 0.028, 2.12), stairTurfMat);
    tE.position.set(-37.8 - (s + 0.5) * stepW, h - 0.014, -24.05);
    tE.receiveShadow = true;
    group.add(tE);
  }

  // Lilac-Purple Tubular Railings on Stage Front & Dual Stairs
  group.add(
    createStairRailing(new THREE.Vector3(-46.4, 1.4, -22.94), new THREE.Vector3(-40.6, 1.4, -22.94), 0.94, 6, lilacMat)
  );
  group.add(
    createStairRailing(new THREE.Vector3(-49.2, 0.08, -23.02), new THREE.Vector3(-46.4, 1.4, -23.02), 0.94, 4, lilacMat)
  );
  group.add(
    createStairRailing(new THREE.Vector3(-49.2, 0.08, -25.08), new THREE.Vector3(-46.4, 1.4, -25.08), 0.94, 4, lilacMat)
  );
  group.add(
    createStairRailing(new THREE.Vector3(-37.8, 0.08, -23.02), new THREE.Vector3(-40.6, 1.4, -23.02), 0.94, 4, lilacMat)
  );
  group.add(
    createStairRailing(new THREE.Vector3(-37.8, 0.08, -25.08), new THREE.Vector3(-40.6, 1.4, -25.08), 0.94, 4, lilacMat)
  );

  // 3 Flagpoles centered just south of Girls' Stage (spaced cleanly outside oval ceramic sign!)
  const girlsFlags: Array<[number, number, number, boolean, number]> = [
    [-46.15, -22.2, 5.5, false, -1],
    [-43.5, -21.9, 7.6, true, 1],
    [-40.85, -22.2, 5.5, false, 1],
  ];
  girlsFlags.forEach(([fx, fz, fh, isIran, sideDir]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 1.42, 10), M.orangePad);
    pad.position.set(fx, 0.71, fz);
    pad.castShadow = true;
    group.add(pad);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, fh, 10), M.whiteMetal);
    pole.position.set(fx, fh / 2, fz);
    pole.castShadow = true;
    group.add(pole);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), M.gold);
    finial.position.set(fx, fh + 0.04, fz);
    group.add(finial);

    if (isIran) {
      const fGeo = new THREE.PlaneGeometry(1.72, 1.02, 14, 6);
      fGeo.translate(0.86, 0, 0);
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
      flagMesh.position.set(fx, fh - 0.56, fz);
      flagMesh.castShadow = true;
      group.add(flagMesh);
      animatedFlags.push({ mesh: flagMesh, origPositions, phaseOffset: 2.3 });
    } else {
      const uf = new THREE.Mesh(
        new THREE.PlaneGeometry(0.8, 1.15),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: T.uniFlag,
          side: THREE.DoubleSide,
          roughness: 0.8,
        })
      );
      uf.position.set(fx + sideDir * 0.42, fh - 0.65, fz);
      uf.rotation.y = sideDir * 0.24;
      group.add(uf);
    }
  });

  // Alternating Purple-and-White Planting Curb Strip along North Building Base (1 InstancedMesh Draw Call!)
  const curbBlocks: Array<[number, number, boolean]> = [];
  const collectCurbRow = (startX: number, endX: number, z: number) => {
    const segLen = 0.82;
    const count = Math.floor((endX - startX) / segLen);
    for (let i = 0; i < count; i++) {
      curbBlocks.push([startX + (i + 0.5) * segLen, z, i % 2 === 0]);
    }
    const bedW = endX - startX;
    const soil = new THREE.Mesh(new THREE.BoxGeometry(bedW, 0.1, 0.72), M.soil);
    soil.position.set((startX + endX) / 2, 0.05, z - 0.36);
    group.add(soil);
  };
  // East bed sits snugly against North building wall (Z = -26.38) and stops at X = -30.2 -> 100% clear doorway walk-out!
  collectCurbRow(-37.2, -30.2, -26.38);
  // West bed (West of West stairs — Photo 963!)
  collectCurbRow(-63.8, -50.2, -26.38);

  const curbInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.8, 0.22, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.74 }),
    curbBlocks.length
  );
  curbInst.receiveShadow = true;
  const curbDummy = new THREE.Object3D();
  const cPurple = new THREE.Color(0x9b66b8);
  const cWhite = new THREE.Color(0xf1f5f9);
  curbBlocks.forEach(([cx, cz, isPurple], i) => {
    curbDummy.position.set(cx, 0.11, cz);
    curbDummy.updateMatrix();
    curbInst.setMatrixAt(i, curbDummy.matrix);
    curbInst.setColorAt(i, isPurple ? cPurple : cWhite);
  });
  curbInst.instanceMatrix.needsUpdate = true;
  if (curbInst.instanceColor) curbInst.instanceColor.needsUpdate = true;
  curbInst.computeBoundingSphere();
  group.add(curbInst);

  // Outdoor LED Display on Thick Orange Padded Column (X = -52.6, Z = -25.1 — cleanly clear of North hoop sightline!)
  const ledG = new THREE.Group();
  ledG.position.set(-52.6, 0, -25.1);
  const ledBase = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.44, 0.14, 14), M.concrete);
  ledBase.position.y = 0.07;
  ledG.add(ledBase);
  const ledPost = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 2.6, 14), M.orangePad);
  ledPost.position.y = 1.37;
  ledPost.castShadow = true;
  ledG.add(ledPost);
  const ledBox = new THREE.Mesh(new THREE.BoxGeometry(3.05, 1.95, 0.34), M.darkMetal);
  ledBox.position.y = 3.55;
  ledBox.castShadow = true;
  ledG.add(ledBox);
  const ledScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.78, 1.72),
    new THREE.MeshStandardMaterial({ color: 0x24313f, roughness: 0.28, metalness: 0.24 })
  );
  ledScreen.position.set(0, 3.55, 0.18);
  ledG.add(ledScreen);
  ledG.add(createContactShadow(0.68, 0.68, M));
  group.add(ledG);

  // Sleek Low White/Purple Metal Benches along North Curb (visible in Photos 963, 966, 967 — clear of stairs & goal!)
  [-60.4, -54.5].forEach((bx) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, -25.55);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 0.44), M.whiteMetal);
    seat.position.y = 0.42;
    seat.castShadow = true;
    bg.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.36, 0.05), lilacLightMat);
    back.position.set(0, 0.66, -0.2);
    bg.add(back);
    [-0.68, 0.68].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.42), lilacMat);
      leg.position.set(lx, 0.21, 0);
      bg.add(leg);
    });
    group.add(bg);

    [-0.42, 0.42].forEach((dx, idx) => {
      seats.push({
        id: seats.length,
        row: 0,
        col: idx,
        side: 'north',
        x: bx + dx,
        y: 0,
        z: -25.55,
        aisleX: bx + dx,
        aisleZ: -24.55,
        yaw: Math.PI,
        label: 'نیمکت شمالی مدرسه دخترانه',
        sitEyeHeight: 1.02,
        triggersPortal: false,
      });
    });
  });

  // North Basketball Hoop on Orange Padded Pole (X = -48.6, Z = -19.2, 3.8m cleanly forward of West stairs — Photo 966!)
  const bPoleG = new THREE.Group();
  bPoleG.position.set(-48.6, 0, -19.2);
  const bPad = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 2.0, 10), M.orangePad);
  bPad.position.y = 1.0;
  bPad.castShadow = true;
  bPoleG.add(bPad);
  const bMast = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 3.15, 10), M.whiteMetal);
  bMast.position.y = 1.575;
  bPoleG.add(bMast);
  const bArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.65), M.whiteMetal);
  bArm.position.set(0, 2.95, 0.32);
  bPoleG.add(bArm);
  const bBoard = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.98, 0.07), M.whiteMetal);
  bBoard.position.set(0, 3.05, 0.64);
  bBoard.castShadow = true;
  bPoleG.add(bBoard);
  const bTargetOuter = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.4, 0.02), M.redPipe);
  bTargetOuter.position.set(0, 2.86, 0.68);
  bPoleG.add(bTargetOuter);
  const bTargetInner = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.025), M.whiteMetal);
  bTargetInner.position.set(0, 2.86, 0.684);
  bPoleG.add(bTargetInner);
  const bRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.02, 6, 16),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.38 })
  );
  bRim.rotation.x = Math.PI / 2;
  bRim.position.set(0, 2.68, 0.9);
  bPoleG.add(bRim);
  const bHoopNetGeo = new THREE.CylinderGeometry(0.21, 0.13, 0.4, 12, 1, true);
  const bhUv = bHoopNetGeo.attributes.uv;
  for (let i = 0; i < bhUv.count; i++) {
    bhUv.setXY(i, bhUv.getX(i) * 3.0, bhUv.getY(i) * 1.4);
  }
  const bHoopNet = new THREE.Mesh(bHoopNetGeo, M.netWhite);
  bHoopNet.position.set(0, 2.48, 0.9);
  bPoleG.add(bHoopNet);
  bPoleG.add(createContactShadow(0.48, 0.48, M));
  group.add(bPoleG);

  // =========================================================================
  // C. EAST DIVIDING WALL SIDE: UPPER GREEN IVY SCREEN, SCULPTED ROCKERY WATERFALL,
  //    LONG EAST COVERED CANOPY (6 HONOR BANNERS & LILAC BENCHES) & SERVICE ROOM
  //    (Photos 958, 959, 960, 962 — exact match to STRUCTURAL_BOXES!)
  // =========================================================================
  // Upper Artificial Green Ivy Privacy Screen extending cleanly above East Dividing Wall (Y: 3.4..5.1)
  const upperIvyScreen = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.72, 28.8), M.ivyWall);
  upperIvyScreen.position.set(-27.36, 4.26, -7.8);
  group.add(upperIvyScreen);

  // Helper for Lilac-Purple Hooded Trash Bin (seen in Photos 959, 967!)
  const createPurpleBin = (x: number, z: number, rotY = 0) => {
    const bg = new THREE.Group();
    bg.position.set(x, 0, z);
    bg.rotation.y = rotY;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.68, 12), lilacLightMat);
    body.position.y = 0.34;
    body.castShadow = true;
    bg.add(body);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lilacLightMat);
    dome.position.y = 0.68;
    bg.add(dome);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.12), M.darkMetal);
    mouth.position.set(-0.2, 0.72, 0);
    bg.add(mouth);
    return bg;
  };

  // --- C1. ICONIC SCULPTED ROCKERY WATERFALL (آبنمای صخره‌ای — X: -30.8..-27.4, Z: -22.0..-16.2) ---
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.girlsRockCrag,
    roughness: 0.72,
    metalness: 0.06,
  });
  const waterCascadeMat = new THREE.MeshStandardMaterial({
    color: 0x2b6e82,
    roughness: 0.22,
    metalness: 0.18,
  });
  const rockGroup = new THREE.Group();
  rockGroup.name = 'girls_rockery_waterfall';

  // Travertine stone rim framing the natural slate-teal water pool (looks refined from aerial & eye level!)
  const basinRim = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.24, 5.6), M.stoneCurb);
  basinRim.position.set(-29.12, 0.12, -19.1);
  basinRim.receiveShadow = true;
  rockGroup.add(basinRim);
  const basinWater = new THREE.Mesh(new THREE.PlaneGeometry(2.96, 5.2), waterCascadeMat);
  basinWater.rotation.x = -Math.PI / 2;
  basinWater.position.set(-29.12, 0.245, -19.1);
  rockGroup.add(basinWater);

  // Smooth sculpted multi-tier organic crag boulders (natural rounded mountain silhouette from Photo 959!)
  const cragSpecs: Array<[number, number, number, number, number, number, number]> = [
    [-28.35, 1.9, -19.2, 1.15, 2.05, 2.25, 0.15],
    [-28.45, 2.35, -20.45, 1.0, 1.65, 1.25, -0.25],
    [-28.4, 2.15, -17.65, 1.0, 1.75, 1.4, 0.3],
    [-29.22, 1.3, -19.35, 1.12, 1.25, 1.8, -0.18],
    [-29.52, 0.82, -20.55, 1.0, 0.9, 1.2, 0.4],
    [-29.48, 0.92, -17.85, 1.05, 0.98, 1.35, -0.35],
    [-29.95, 0.56, -19.1, 0.82, 0.58, 1.85, 0.12],
    [-28.7, 3.15, -18.85, 0.88, 0.92, 1.3, 0.22],
    [-28.65, 2.95, -20.05, 0.82, 0.86, 1.05, -0.28],
  ];
  const boulderGeo = new THREE.IcosahedronGeometry(1, 2);
  cragSpecs.forEach(([rx, ry, rz, sx, sy, sz, rotY]) => {
    const crag = new THREE.Mesh(boulderGeo, rockMat);
    crag.position.set(rx, ry, rz);
    crag.scale.set(sx, sy, sz);
    crag.rotation.set(0.16, rotY, -0.08);
    crag.castShadow = true;
    crag.receiveShadow = true;
    rockGroup.add(crag);
  });

  // Small dark-green rockery shrub perched at North shoulder (visible in Photo 958 & 959!)
  const rockShrubMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.leafCypress,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });
  for (let k = 0; k < 3; k++) {
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.25), rockShrubMat);
    sh.position.set(-29.35, 2.25, -21.1);
    sh.rotation.y = (k / 3) * Math.PI + 0.3;
    rockGroup.add(sh);
  }

  // Lilac-Purple Tubular Perimeter Fence around Rockery (All 60 picket bars batched into 1 InstancedMesh!)
  const fenceBarPositions: Array<[number, number]> = [];
  const addFenceSpan = (x1: number, z1: number, x2: number, z2: number, bars: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const ang = Math.atan2(x2 - x1, z2 - z1);
    const mx = (x1 + x2) / 2;
    const mz = (z1 + z2) / 2;
    // Top & bottom horizontal rails
    [0.14, 1.08].forEach((ry) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, len), lilacMat);
      rail.position.set(mx, ry, mz);
      rail.rotation.y = ang;
      rockGroup.add(rail);
    });
    for (let i = 0; i <= bars; i++) {
      const t = i / bars;
      fenceBarPositions.push([x1 + (x2 - x1) * t, z1 + (z2 - z1) * t]);
    }
  };
  // Front (West) fence split at center post, plus North & South return fences
  addFenceSpan(-30.92, -22.05, -30.92, -19.1, 14);
  addFenceSpan(-30.92, -19.1, -30.92, -16.15, 14);
  addFenceSpan(-30.92, -22.05, -27.55, -22.05, 14);
  addFenceSpan(-30.92, -16.15, -27.55, -16.15, 14);

  const picketInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.96, 6),
    lilacMat,
    fenceBarPositions.length
  );
  const picketDummy = new THREE.Object3D();
  fenceBarPositions.forEach(([px, pz], i) => {
    picketDummy.position.set(px, 0.61, pz);
    picketDummy.updateMatrix();
    picketInst.setMatrixAt(i, picketDummy.matrix);
  });
  picketInst.instanceMatrix.needsUpdate = true;
  picketInst.computeBoundingSphere();
  rockGroup.add(picketInst);

  // Bright orange foam safety pads on corner & center fence posts (signature detail in Photo 959!)
  [
    [-30.92, -22.05],
    [-30.92, -19.1],
    [-30.92, -16.15],
  ].forEach(([px, pz]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 1.18, 10), M.orangePad);
    pad.position.set(px, 0.59, pz);
    pad.castShadow = true;
    rockGroup.add(pad);
  });

  // Iconic Lilac-Purple Hooded Trash Bin right beside the SW corner of Rockery Fence (Photo 959!)
  rockGroup.add(createPurpleBin(-30.95, -15.55, 0.25));
  group.add(rockGroup);

  // --- C2. LONG EAST COVERED SEATING CANOPY (X: -30.8..-27.4, Z: -16.2..6.6 — Photos 959, 960, 962) ---
  const eastCanopyG = new THREE.Group();
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.22, 22.8), M.whiteMetal);
  canopyRoof.position.set(-29.12, 3.06, -4.8);
  canopyRoof.castShadow = true;
  canopyRoof.receiveShadow = true;
  eastCanopyG.add(canopyRoof);

  // Burgundy-pink decorative roof fascia edges (West, North & South closed cleanly for aerial polish!)
  const canopyFasciaW = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 22.84), burgundyMat);
  canopyFasciaW.position.set(-30.84, 3.04, -4.8);
  eastCanopyG.add(canopyFasciaW);
  const canopyFasciaN = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.28, 0.08), burgundyMat);
  canopyFasciaN.position.set(-29.12, 3.04, -16.2);
  eastCanopyG.add(canopyFasciaN);
  const canopyFasciaS = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.28, 0.08), burgundyMat);
  canopyFasciaS.position.set(-29.12, 3.04, 6.6);
  eastCanopyG.add(canopyFasciaS);

  // 7 Burgundy-Purple Square Columns along X = -30.58 (open walking lane under canopy!)
  for (let i = 0; i < 7; i++) {
    const cz = -15.6 + i * 3.64;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.0, 0.14), burgundyMat);
    col.position.set(-30.58, 1.5, cz);
    col.castShadow = true;
    eastCanopyG.add(col);
  }

  // 6 Bays of White Achievement Honor Banners ("موفقیت‌های دبستان دخترانه علوم پزشکی شیراز") + Lilac 3-Seater Benches!
  for (let i = 0; i < 6; i++) {
    const bz = -13.78 + i * 3.64;
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(3.25, 1.32), honorBannerMat);
    banner.rotation.y = -Math.PI / 2;
    banner.position.set(-27.46, 2.02, bz);
    eastCanopyG.add(banner);

    // Sleek Lilac-Purple 3-Seater Curved-Look Metal Bench (matches Photo 959 & 960!)
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 1.95), lilacLightMat);
    seat.position.set(-28.18, 0.44, bz);
    seat.castShadow = true;
    eastCanopyG.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.46, 1.95), lilacLightMat);
    back.position.set(-27.96, 0.68, bz);
    eastCanopyG.add(back);
    [-0.82, 0.82].forEach((dz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.06), M.darkMetal);
      leg.position.set(-28.18, 0.21, bz + dz);
      eastCanopyG.add(leg);
    });
    [-0.62, 0, 0.62].forEach((dz, idx) => {
      seats.push({
        id: seats.length,
        row: 1,
        col: idx,
        side: 'north',
        x: -28.18,
        y: 0,
        z: bz + dz,
        aisleX: -29.45,
        aisleZ: bz + dz,
        yaw: Math.PI / 2,
        label: 'نیمکت سایبان شرقی مدرسه دخترانه',
        sitEyeHeight: 1.02,
        triggersPortal: false,
      });
    });
  }
  group.add(eastCanopyG);

  // --- C3. BRICK SERVICE ROOM BESIDE MOSQUE (X: -30.4..-27.4, Y: 0..3.4, Z: 6.6..11.2 — Photo 962) ---
  const serviceRoom = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.4, 4.6), M.brick);
  serviceRoom.position.set(-28.9, 1.7, 8.9);
  serviceRoom.castShadow = true;
  serviceRoom.receiveShadow = true;
  group.add(serviceRoom);

  const serviceCoping = new THREE.Mesh(new THREE.BoxGeometry(3.08, 0.12, 4.66), M.stoneCurb);
  serviceCoping.position.set(-28.9, 3.46, 8.9);
  group.add(serviceCoping);

  const srvDoor = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 2.1), bitaDoorMat);
  srvDoor.rotation.y = -Math.PI / 2;
  srvDoor.position.set(-30.43, 1.1, 7.85);
  group.add(srvDoor);

  const srvWin = createFramedBarredWindow(1.18, 1.18, M, 4);
  srvWin.rotation.y = -Math.PI / 2;
  srvWin.position.set(-30.41, 1.78, 9.75);
  group.add(srvWin);

  // =========================================================================
  // D. WEST BOUNDARY WALL, COVERED BENCH VERANDA & SHIRAZ DATE PALMS
  //    (X: -65.0..-64.4, Z: -27.1..19.5 — exact match to Photos 963, 966, 967, 968!)
  // =========================================================================
  const westBoundary = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.4, 46.6), M.brick);
  westBoundary.position.set(-64.7, 1.7, -3.8);
  westBoundary.castShadow = true;
  westBoundary.receiveShadow = true;
  group.add(westBoundary);

  const westCoping = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 46.66), M.stoneCurb);
  westCoping.position.set(-64.7, 3.46, -3.8);
  group.add(westCoping);

  // Long West Covered Bench Veranda (X: -64.4..-61.0, Z: -23.4..12.2)
  const westVerandaRoof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 35.6), M.whiteMetal);
  westVerandaRoof.position.set(-62.7, 3.04, -5.6);
  westVerandaRoof.castShadow = true;
  westVerandaRoof.receiveShadow = true;
  group.add(westVerandaRoof);

  const westFasciaE = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 35.64), M.redPipe);
  westFasciaE.position.set(-60.98, 3.02, -5.6);
  group.add(westFasciaE);
  const westFasciaN = new THREE.Mesh(new THREE.BoxGeometry(3.44, 0.26, 0.08), M.redPipe);
  westFasciaN.position.set(-62.7, 3.02, -23.4);
  group.add(westFasciaN);
  const westFasciaS = new THREE.Mesh(new THREE.BoxGeometry(3.44, 0.26, 0.08), M.redPipe);
  westFasciaS.position.set(-62.7, 3.02, 12.2);
  group.add(westFasciaS);

  // Red metal support columns along X = -61.22
  for (let i = 0; i < 10; i++) {
    const cz = -22.6 + i * 3.78;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.98, 8), M.redPipe);
    col.position.set(-61.22, 1.49, cz);
    col.castShadow = true;
    group.add(col);
  }

  // Alternating Honor Banners & Painted River Nature Murals + Wooden-White Benches inside West Veranda
  const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd3, roughness: 0.62 });
  for (let i = 0; i < 9; i++) {
    const bz = -20.7 + i * 3.78;
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(3.35, 1.48),
      i % 2 === 0 ? honorBannerMat : riverMuralMat
    );
    panel.rotation.y = Math.PI / 2;
    panel.position.set(-64.34, 1.88, bz);
    group.add(panel);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 2.65), benchWoodMat);
    seat.position.set(-63.45, 0.44, bz);
    seat.castShadow = true;
    group.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.44, 2.65), benchWoodMat);
    back.position.set(-63.68, 0.68, bz);
    group.add(back);
    [-1.12, 1.12].forEach((dz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.06), M.redPipe);
      leg.position.set(-63.45, 0.21, bz + dz);
      group.add(leg);
    });
    [-0.82, 0, 0.82].forEach((dz, idx) => {
      seats.push({
        id: seats.length,
        row: 2,
        col: idx,
        side: 'south',
        x: -63.45,
        y: 0,
        z: bz + dz,
        aisleX: -61.93,
        aisleZ: bz + dz,
        yaw: -Math.PI / 2,
        label: 'نیمکت ایوان غربی مدرسه دخترانه',
        sitEyeHeight: 1.02,
        triggersPortal: false,
      });
    });
  }

  // Lilac-Purple Trash Bins at North & South ends of West Veranda
  group.add(createPurpleBin(-61.5, -23.8, -Math.PI / 2));
  group.add(createPurpleBin(-61.5, 12.8, -Math.PI / 2));

  // =========================================================================
  // E. SOUTH 2-STORY ANNEX BUILDING, RECESSED PORCH & COURTYARD GATE
  //    (X: -65.0..-42.0, Y: 0..7.2, Z: 19.5..25.6 — Photos 964, 968, 969, 970!)
  // =========================================================================
  // Upper 2nd Story Block (full depth Z: 19.5..25.6, Y: 3.1..7.0) with recessed gravel roof & perimeter parapet!
  const annexUpper = new THREE.Mesh(new THREE.BoxGeometry(23.0, 3.9, 6.1), M.brick);
  annexUpper.position.set(-53.5, 5.05, 22.55);
  annexUpper.castShadow = true;
  annexUpper.receiveShadow = true;
  group.add(annexUpper);

  const annexRoofDeck = new THREE.Mesh(new THREE.PlaneGeometry(22.4, 5.6), roofDeckMat);
  annexRoofDeck.rotation.x = -Math.PI / 2;
  annexRoofDeck.position.set(-53.5, 7.06, 22.55);
  annexRoofDeck.receiveShadow = true;
  group.add(annexRoofDeck);

  const annexParapetN = new THREE.Mesh(new THREE.BoxGeometry(23.06, 0.65, 0.3), M.fascia);
  annexParapetN.position.set(-53.5, 6.96, 19.62);
  group.add(annexParapetN);
  const annexParapetS = new THREE.Mesh(new THREE.BoxGeometry(23.06, 0.65, 0.3), M.fascia);
  annexParapetS.position.set(-53.5, 6.96, 25.48);
  group.add(annexParapetS);
  const annexParapetW = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.65, 6.16), M.fascia);
  annexParapetW.position.set(-64.88, 6.96, 22.55);
  group.add(annexParapetW);
  const annexParapetE = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.65, 6.16), M.fascia);
  annexParapetE.position.set(-42.12, 6.96, 22.55);
  group.add(annexParapetE);

  // Recessed Ground-Floor Block (Z: 21.4..25.6, Y: 0..3.1) -> creates 1.9m deep covered porch!
  const annexGround = new THREE.Mesh(new THREE.BoxGeometry(23.0, 3.1, 4.2), M.brick);
  annexGround.position.set(-53.5, 1.55, 23.5);
  annexGround.castShadow = true;
  annexGround.receiveShadow = true;
  group.add(annexGround);

  // Porch Floor Apron (Z: 19.5..21.4)
  const annexPorchFloor = new THREE.Mesh(new THREE.BoxGeometry(23.0, 0.14, 1.9), M.concrete);
  annexPorchFloor.position.set(-53.5, 0.07, 20.45);
  annexPorchFloor.receiveShadow = true;
  group.add(annexPorchFloor);

  // 5 Orange-Padded Structural Pillars supporting Upper Story along Z = 19.72 (Photos 968 & 970!)
  [-63.8, -58.6, -53.5, -48.4, -43.2].forEach((px) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.1, 0.42), M.brick);
    pil.position.set(px, 1.55, 19.72);
    pil.castShadow = true;
    group.add(pil);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.85, 0.48), M.orangePad);
    pad.position.set(px, 0.925, 19.72);
    group.add(pad);
  });

  // 2nd Floor Barred Windows facing North (-Z) into Girls' Courtyard (Z = 19.5)
  [-62.2, -57.8, -53.5, -49.2, -44.8].forEach((wx) => {
    const win = createFramedBarredWindow(2.35, 1.45, M, 7);
    win.rotation.y = Math.PI;
    win.position.set(wx, 5.15, 19.5);
    group.add(win);
  });

  // Painted River Nature Murals & White Utility Doors inside South Annex Ground Porch (Z = 21.36)
  [-61.2, -56.2, -51.2, -47.2].forEach((mx, i) => {
    if (i % 2 === 0) {
      const mural = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.2), riverMuralMat);
      mural.rotation.y = Math.PI;
      mural.position.set(mx, 1.55, 21.36);
      group.add(mural);
    } else {
      const door = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.15), bitaDoorMat);
      door.rotation.y = Math.PI;
      door.position.set(mx, 1.2, 21.36);
      group.add(door);
    }
  });

  // Purple-Trimmed Drinking Fountain Alcove at East End of South Annex Porch (X = -44.2, Photo 970!)
  const annexFntMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.stoneFountain,
    bumpMap: T.stoneBump,
    bumpScale: 0.025,
    roughness: 0.72,
  });
  const annexFnt = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.15, 0.65), annexFntMat);
  annexFnt.position.set(-44.2, 0.65, 21.08);
  group.add(annexFnt);
  const annexFntTrim = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.16, 0.72), lilacMat);
  annexFntTrim.position.set(-44.2, 1.28, 21.08);
  group.add(annexFntTrim);

  // South Courtyard Ornate Steel Bar Gate connecting Annex (-42.0) to Mosque (-39.2) at Z = 21.5 (Instanced bars!)
  const southGateHeader = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.58, 0.56), M.brick);
  southGateHeader.position.set(-40.6, 3.11, 21.5);
  group.add(southGateHeader);
  const southGateSheet = new THREE.Mesh(
    new THREE.BoxGeometry(2.74, 1.05, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.35 })
  );
  southGateSheet.position.set(-40.6, 0.54, 21.5);
  group.add(southGateSheet);
  [1.08, 2.0, 2.76].forEach((ry) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.06, 0.12), M.darkMetal);
    rail.position.set(-40.6, ry, 21.5);
    group.add(rail);
  });
  const gateBarsInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 1.72, 0.06), M.darkMetal, 15);
  const gateDummy = new THREE.Object3D();
  for (let i = 0; i <= 14; i++) {
    const gx = -41.92 + (i / 14) * 2.64;
    gateDummy.position.set(gx, 1.92, 21.5);
    gateDummy.updateMatrix();
    gateBarsInst.setMatrixAt(i, gateDummy.matrix);
  }
  gateBarsInst.instanceMatrix.needsUpdate = true;
  gateBarsInst.computeBoundingSphere();
  group.add(gateBarsInst);

  // South Perimeter Wall behind Mosque (X: -39.2..-27.4, Z: 25.6..26.2)
  const southPerim = new THREE.Mesh(new THREE.BoxGeometry(11.8, 3.2, 0.6), M.brick);
  southPerim.position.set(-33.3, 1.6, 25.9);
  group.add(southPerim);

  // =========================================================================
  // F. ALIGNED TWIN MINI RED SOCCER GOALS WITH EXACT-FIT TRAPEZOIDAL NETS
  //    (Photos 967, 969, 970, 971 — strictly aligned on X = -57.5!)
  // =========================================================================
  const addMiniRedGoal = (cx: number, cz: number, facingSouth: boolean) => {
    const gg = new THREE.Group();
    gg.position.set(cx, 0, cz);
    if (!facingSouth) gg.rotation.y = Math.PI;
    const w = 2.65;
    const h = 1.75;
    const topD = 0.42;
    const botD = 1.05;
    const postR = 0.044;

    [-w / 2, w / 2].forEach((px) => {
      // Red front upright post (front mouth sits cleanly at Z = +botD/2 facing +Z!)
      const fPost = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, h, 8), M.redPipe);
      fPost.position.set(px, h / 2, 0);
      fPost.castShadow = true;
      gg.add(fPost);

      // Top horizontal depth bar, angled rear support strut, and bottom ground bar
      gg.add(createRailSegment(new THREE.Vector3(px, h, 0), new THREE.Vector3(px, h, -topD), postR * 0.78, M.redPipe));
      gg.add(createRailSegment(new THREE.Vector3(px, h, -topD), new THREE.Vector3(px, 0.04, -botD), postR * 0.78, M.redPipe));
      gg.add(createRailSegment(new THREE.Vector3(px, 0.04, 0), new THREE.Vector3(px, 0.04, -botD), postR * 0.78, M.redPipe));
    });

    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, w + 0.08, 8), M.redPipe);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, h, 0);
    crossbar.castShadow = true;
    gg.add(crossbar);

    const topBackBar = new THREE.Mesh(new THREE.CylinderGeometry(postR * 0.72, postR * 0.72, w, 8), M.redPipe);
    topBackBar.rotation.z = Math.PI / 2;
    topBackBar.position.set(0, h, -topD);
    gg.add(topBackBar);

    const botBackBar = new THREE.Mesh(new THREE.CylinderGeometry(postR * 0.75, postR * 0.75, w, 8), M.redPipe);
    botBackBar.rotation.z = Math.PI / 2;
    botBackBar.position.set(0, 0.04, -botD);
    gg.add(botBackBar);

    // Exact-fit single-mesh square-grid goal net (top, sloped back & exact trapezoidal sides — zero bugs!)
    const netMesh = new THREE.Mesh(createGoalNetGeometry(w - 0.04, h - 0.02, topD, botD, 0.4), M.netWhite);
    gg.add(netMesh);
    group.add(gg);
  };
  // Both mini goals aligned cleanly at X = -57.5 on the West futsal pitch!
  addMiniRedGoal(-57.5, -24.1, true);
  addMiniRedGoal(-57.5, 15.5, false);

  // =========================================================================
  // G. MATURE SHIRAZ COURTYARD TREES & ICONIC WEST-SIDE DATE PALMS
  //    (Photos 958, 963, 967, 968, 969 — strictly clear of walls & walkways!)
  // =========================================================================
  const unitPlane = new THREE.PlaneGeometry(1, 1);
  const leafGreenMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.leafGreen,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  const leafOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.leafOrange,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  const leafAutumnMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.leafAutumn,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.85,
  });
  const leafCypressMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.leafCypress,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });
  const palmFrondMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.palmFrond,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.82,
  });

  const addLeafCluster = (
    parent: THREE.Group,
    cx: number,
    cy: number,
    cz: number,
    size: number,
    mat: THREE.Material
  ) => {
    for (let k = 0; k < 3; k++) {
      const card = new THREE.Mesh(unitPlane, mat);
      card.scale.set(size, size, 1);
      card.position.set(cx, cy, cz);
      card.rotation.y = (k / 3) * Math.PI + cx * 0.6;
      card.rotation.x = (k - 1) * 0.25;
      card.castShadow = true;
      parent.add(card);
    }
  };

  const addCourtyardTree = (
    x: number,
    z: number,
    scale: number,
    mat: THREE.Material,
    biasX = 0,
    biasZ = 0
  ) => {
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    const trunkH = 2.4 * scale;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * scale, 0.16 * scale, trunkH, 8), M.bark);
    trunk.position.y = trunkH / 2;
    trunk.castShadow = true;
    tg.add(trunk);
    const clusters: Array<[number, number, number, number]> = [
      [0, 3.3, 0, 2.75],
      [0.75, 2.85, 0.45, 2.05],
      [-0.7, 2.95, 0.45, 2.0],
      [0.25, 4.0, -0.25, 1.95],
    ];
    clusters.forEach(([ox, oy, oz, sz]) => {
      addLeafCluster(tg, ox * scale + biasX, oy * scale, oz * scale + biasZ, sz * scale, mat);
    });
    group.add(tg);
  };

  const cypressCoreMat = new THREE.MeshStandardMaterial({
    color: 0x1b4628,
    roughness: 0.94,
    metalness: 0.0,
  });
  const addSlenderCypress = (x: number, z: number, h: number) => {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.17, h * 0.34, 8), M.bark);
    trunk.position.y = h * 0.17;
    cg.add(trunk);
    const crownH = h - 1.25;
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.46, crownH, 9), cypressCoreMat);
    core.position.y = 1.25 + crownH / 2;
    core.castShadow = true;
    cg.add(core);
    const tiers = 13;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const y = 1.3 + t * (h - 1.55);
      const w = (1.0 - Math.pow(t, 1.35)) * 1.48 + 0.34;
      addLeafCluster(cg, 0, y, 0, w, leafCypressMat);
    }
    group.add(cg);
  };

  const addShirazDatePalm = (x: number, z: number, height: number) => {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    // Textured ringed palm trunk
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.31, height, 9), M.bark);
    trunk.position.y = height / 2;
    trunk.castShadow = true;
    pg.add(trunk);
    // Natural fibrous palm crown heart
    const heart = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), M.bark);
    heart.position.y = height - 0.05;
    pg.add(heart);
    // Two natural tiers of gracefully arching & drooping date-palm fronds!
    const frondGeo = new THREE.PlaneGeometry(1.45, 3.1, 2, 5);
    const fPos = frondGeo.attributes.position;
    for (let vi = 0; vi < fPos.count; vi++) {
      // Shift origin to base of frond (Y: 0..3.1) and curve tip downward along +Z
      const fy = fPos.getY(vi) + 1.55;
      const t = fy / 3.1;
      const archY = Math.sin(t * Math.PI * 0.85) * 0.95 - t * t * 0.45;
      const reachZ = t * 2.85;
      fPos.setY(vi, archY);
      fPos.setZ(vi, reachZ);
    }
    frondGeo.computeVertexNormals();
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + (i % 2) * 0.12;
      const isUpper = i % 2 === 0;
      const frondPivot = new THREE.Group();
      frondPivot.position.y = height + (isUpper ? 0.12 : -0.1);
      frondPivot.rotation.y = ang;
      frondPivot.rotation.x = isUpper ? -0.28 : 0.24;
      const frond = new THREE.Mesh(frondGeo, palmFrondMat);
      frondPivot.add(frond);
      pg.add(frondPivot);
    }
    group.add(pg);
  };

  // Signature Cypress & Sour-Orange Trees cleanly inside North-East Purple-Curb Bed (X: -37.2..-30.2 -> 100% clear of doorway!)
  addSlenderCypress(-33.4, -26.72, 7.8);
  addCourtyardTree(-31.2, -26.72, 0.72, leafOrangeMat, 0, 0.28);
  addCourtyardTree(-35.8, -26.72, 0.78, leafGreenMat, 0, 0.3);

  // Trees in North-West Purple-Curb Bed (clear of LED column & mini goal!)
  addCourtyardTree(-51.4, -26.72, 0.82, leafGreenMat, 0, 0.35);
  addCourtyardTree(-55.6, -26.72, 0.86, leafOrangeMat, 0, 0.35);
  addCourtyardTree(-62.2, -26.72, 0.94, leafAutumnMat, 0.35, 0.35);

  // Iconic Tall Shiraz Date Palms & Golden Autumn Plane Trees rising behind West Wall (X = -66.5 — Photos 967-969!)
  addShirazDatePalm(-66.8, -14.0, 9.6);
  addShirazDatePalm(-66.6, -2.5, 11.2);
  addShirazDatePalm(-66.9, 9.5, 10.4);
  addCourtyardTree(-66.4, -20.5, 1.38, leafAutumnMat, 0, 0);
  addCourtyardTree(-66.4, 3.8, 1.45, leafAutumnMat, 0, 0);
  addCourtyardTree(-66.4, 15.8, 1.32, leafAutumnMat, 0, 0);

  // =========================================================================
  // H. INSTANCED DRIFTED AUTUMN PLANE-TREE LEAVES (1 Draw Call! Photos 958 & 959)
  // =========================================================================
  const leafCount = 190;
  const leafGeo = new THREE.PlaneGeometry(0.18, 0.16);
  const leafInstMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const leafInst = new THREE.InstancedMesh(leafGeo, leafInstMat, leafCount);
  const leafPalette = [
    new THREE.Color(0xc4862c),
    new THREE.Color(0x9b5b1e),
    new THREE.Color(0xdca73e),
    new THREE.Color(0x7c4a1c),
    new THREE.Color(0xb66a22),
  ];
  const dummy = new THREE.Object3D();
  let seed = 77319;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Heavily clustered around NE passage, Rockery waterfall fence, North purple curb, and West veranda!
  const driftSpots: Array<[number, number, number]> = [
    [-31.2, -24.6, 3.6], // NE corner outside "چاپ و تکثیر" passage (Photo 958!)
    [-32.2, -19.0, 3.4], // In front of Rockery waterfall fence (Photo 959!)
    [-35.0, -24.5, 3.2], // Along North purple curb
    [-59.5, -21.5, 3.8], // NW corner near veranda
    [-59.0, 4.0, 4.2],   // Along West veranda
    [-46.0, 16.5, 4.5],  // Near South annex & goal
  ];

  let placed = 0;
  for (let i = 0; i < leafCount; i++) {
    const [cx, cz, rad] = driftSpots[i % driftSpots.length];
    const ang = nextRand() * Math.PI * 2;
    const dist = Math.sqrt(nextRand()) * rad;
    const lx = Math.max(-62.0, Math.min(-28.4, cx + Math.cos(ang) * dist));
    const lz = Math.max(-25.4, Math.min(18.6, cz + Math.sin(ang) * dist));
    // Skip inside rockery fenced footprint
    if (lx > -31.1 && lz > -22.2 && lz < -15.9) continue;
    dummy.position.set(lx, 0.032, lz);
    dummy.rotation.set(-Math.PI / 2, 0, nextRand() * Math.PI * 2);
    const sc = 0.72 + nextRand() * 0.72;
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

  const seatHitboxMesh = buildSeatHitboxMesh(seats, 'girls_bench_seat_hitboxes');
  if (seatHitboxMesh) {
    group.add(seatHitboxMesh);
  }

  scene.add(group);
  return { walkableGround, animatedFlags, seats, seatHitboxMesh };
}
