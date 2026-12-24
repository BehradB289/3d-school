import * as THREE from 'three';
import { createACUnit, createContactShadow, createFramedBarredWindow } from '../geometryHelpers';
import type { SchoolMaterials } from '../materials';
import type { SchoolTextures } from '../textures';

export function buildSouthEastZone(scene: THREE.Scene, T: SchoolTextures, M: SchoolMaterials): void {
  const group = new THREE.Group();
  group.name = 'southeast_and_kiosks';

  // =========================================================================
  // A. EAST PERIMETER WALL & TRAVERTINE STONE DRINKING FOUNTAIN
  //    (East Wall inner face = 31.1, Z: -18.8..17.6 — zero overlap with HS or SE buildings!)
  // =========================================================================
  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.4, 36.4), M.brick);
  eastWall.position.set(31.4, 1.7, -0.6);
  eastWall.castShadow = true;
  eastWall.receiveShadow = true;
  group.add(eastWall);

  // Wall top stone coping
  const eastCoping = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 36.4), M.stoneCurb);
  eastCoping.position.set(31.4, 3.46, -0.6);
  group.add(eastCoping);

  // Colorful painted curb blocks along East Wall base (matching Photos 1 & 14 — clear of fountain Z: 7.5..12.8!)
  const eastCurbColors = [0xb91c1c, 0xf1f5f9, 0x1d4ed8, 0xdca508];
  const eastCurbMats = eastCurbColors.map(
    (col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 })
  );
  for (let i = 0; i < 25; i++) {
    const cz = -16.8 + i * 0.96;
    if (cz > 7.2) break;
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.94), eastCurbMats[i % 4]);
    cb.position.set(30.96, 0.08, cz);
    cb.receiveShadow = true;
    group.add(cb);
  }

  // Stone Drinking Fountain flush against East Wall (X: 29.8..31.1, Z: 9.6..12.6)
  const fountainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: T.stoneFountain,
    bumpMap: T.stoneBump,
    bumpScale: 0.025,
    roughness: 0.68,
    metalness: 0.02,
  });

  const fBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.0, 3.0), fountainMat);
  fBack.position.set(30.875, 1.0, 11.1);
  fBack.castShadow = true;
  fBack.receiveShadow = true;
  group.add(fBack);

  const fBasin = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.86, 2.52), fountainMat);
  fBasin.position.set(30.225, 0.43, 11.1);
  fBasin.castShadow = true;
  fBasin.receiveShadow = true;
  group.add(fBasin);

  // Recessed trough groove on top of basin
  const fTrough = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.06, 2.46),
    new THREE.MeshStandardMaterial({ color: 0x6f685e, roughness: 0.55 })
  );
  fTrough.position.set(30.32, 0.87, 11.1);
  group.add(fTrough);

  // Two Flanking Side Wings (exact butt joints with fBack & fBasin!)
  [-1.38, 1.38].forEach((wz) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.0, 0.24), fountainMat);
    wing.position.set(30.225, 1.0, 11.1 + wz);
    wing.castShadow = true;
    group.add(wing);
  });

  // 4 Chrome Water Taps
  [-0.9, -0.3, 0.3, 0.9].forEach((tz) => {
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.22, 8), M.chrome);
    tap.rotation.z = Math.PI / 2;
    tap.position.set(30.54, 1.15, 11.1 + tz);
    group.add(tap);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 8), M.chrome);
    spout.position.set(30.44, 1.12, 11.1 + tz);
    group.add(spout);
  });

  // Stainless Steel Water Cooler & Red Bin North of Fountain (seen in Photo 6)
  const coolerPedestal = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 1.9), M.stoneCurb);
  coolerPedestal.position.set(30.6, 0.07, 8.6);
  group.add(coolerPedestal);

  const steelCooler = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 1.24, 0.64),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.78, roughness: 0.26 })
  );
  steelCooler.position.set(30.56, 0.76, 9.1);
  steelCooler.castShadow = true;
  group.add(steelCooler);

  const fountainRedBin = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.86, 0.54),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.48 })
  );
  fountainRedBin.position.set(30.56, 0.57, 8.15);
  fountainRedBin.castShadow = true;
  group.add(fountainRedBin);

  // Maroon Hooded Bin South of Fountain + East Wall Tree Planter Curb (seen in Photos 6 & 8)
  const maroonMat = new THREE.MeshStandardMaterial({ color: 0x7c2d2d, roughness: 0.52 });
  const maroonBin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.7, 12), maroonMat);
  maroonBin.position.set(29.85, 0.35, 13.05);
  maroonBin.castShadow = true;
  group.add(maroonBin);
  const maroonHood = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    maroonMat
  );
  maroonHood.position.set(29.85, 0.68, 13.05);
  group.add(maroonHood);

  const eastCurbPalette = [0xdca508, 0xb91c1c, 0xf1f5f9, 0x1d4ed8];
  for (let ci = 0; ci < 5; ci++) {
    const blk = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.24, 0.56),
      new THREE.MeshStandardMaterial({ color: eastCurbPalette[ci % 4], roughness: 0.74 })
    );
    blk.position.set(29.68, 0.12, 12.88 + ci * 0.56);
    group.add(blk);
  }
  const eastSoilStrip = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.18, 2.8), M.soil);
  eastSoilStrip.position.set(30.45, 0.09, 14.0);
  group.add(eastSoilStrip);

  // =========================================================================
  // B. SOUTH-EAST CUBIC BUILDING (اتاق مطالعه / فناوری شماره ۲ / معاونت پرورشی / دستشویی)
  //    (Flush at East X=31.1 & South Z=25.6, ZERO overlap between North & West Verandas!)
  // =========================================================================
  const seGroup = new THREE.Group();
  const corrWhiteMat = new THREE.MeshStandardMaterial({ color: 0xedf2f7, roughness: 0.4, metalness: 0.28 });

  // Upper Floor (X: 25.3..31.1, Y: 3.2..7.3, Z: 17.2..25.6 — overhangs veranda cleanly like Photos 6 & 9!)
  const studyUpper = new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.1, 8.4), M.brick);
  studyUpper.position.set(28.2, 5.25, 21.4);
  studyUpper.castShadow = true;
  studyUpper.receiveShadow = true;
  seGroup.add(studyUpper);

  const studyRoofTrim = new THREE.Mesh(new THREE.BoxGeometry(5.95, 0.36, 8.55), M.fascia);
  studyRoofTrim.position.set(28.2, 7.42, 21.4);
  seGroup.add(studyRoofTrim);

  // Upper 3D Framed Windows: 2 on North Facade (Z=17.2) + 3 on West Facade (X=25.3)
  [26.8, 29.4].forEach((wx) => {
    const w = createFramedBarredWindow(1.85, 1.36, M, 6);
    w.rotation.y = Math.PI;
    w.position.set(wx, 5.45, 17.2);
    seGroup.add(w);
  });
  [18.8, 21.4, 24.0].forEach((wz) => {
    const w = createFramedBarredWindow(2.0, 1.36, M, 6);
    w.rotation.y = -Math.PI / 2;
    w.position.set(25.3, 5.45, wz);
    seGroup.add(w);
  });

  // Ground Floor Body (X: 25.9..31.1, Y: 0..3.2, Z: 17.6..25.6)
  const seGround = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 8.0), M.plaster);
  seGround.position.set(28.5, 1.6, 21.6);
  seGround.castShadow = true;
  seGround.receiveShadow = true;
  seGroup.add(seGround);

  // North Ground Facade (Facing Stone Fountain — matches Photo 8 & 9!)
  const northDado = new THREE.Mesh(new THREE.BoxGeometry(5.22, 1.32, 0.06), M.tileDado);
  northDado.position.set(28.5, 1.02, 17.57);
  seGroup.add(northDado);

  const northDoor = createFramedBarredWindow(1.05, 2.25, M, 3);
  northDoor.rotation.y = Math.PI;
  northDoor.position.set(29.35, 1.5, 17.56);
  seGroup.add(northDoor);

  const parvareshPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.28, 0.05),
    [
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.parvareshSign, roughness: 0.88, metalness: 0.0 }),
    ]
  );
  parvareshPlaque.position.set(28.5, 2.38, 17.54);
  seGroup.add(parvareshPlaque);

  const northWin = createFramedBarredWindow(1.85, 1.4, M, 6);
  northWin.rotation.y = Math.PI;
  northWin.position.set(27.3, 1.9, 17.56);
  seGroup.add(northWin);

  // Two Stacked AC Units at North-East corner of SE Building (seen in Photo 8)
  const seAcLow = createACUnit(M);
  seAcLow.rotation.y = Math.PI;
  seAcLow.position.set(30.45, 0.92, 17.6);
  seGroup.add(seAcLow);
  const seAcHigh = createACUnit(M);
  seAcHigh.rotation.y = Math.PI;
  seAcHigh.position.set(30.45, 2.08, 17.6);
  seGroup.add(seAcHigh);

  // L-Shaped Concrete Veranda (STRICTLY NON-OVERLAPPING butt joint at Z = 17.6!)
  const verandaN = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.36, 2.0), M.concrete);
  verandaN.position.set(27.4, 0.18, 16.6);
  verandaN.receiveShadow = true;
  seGroup.add(verandaN);

  const verandaW = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.36, 8.0), M.concrete);
  verandaW.position.set(24.85, 0.18, 21.6);
  verandaW.receiveShadow = true;
  seGroup.add(verandaW);

  // North Approach Step (Z: 15.05..15.6 — zero overlap with curb!)
  const northStep = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.18, 0.52), M.concrete);
  northStep.position.set(27.4, 0.09, 15.32);
  northStep.receiveShadow = true;
  seGroup.add(northStep);

  // Recessed Soil Planter Bed along West Edge of Veranda (seen in Photo 13! Trees grow in real soil!)
  const westTreeBed = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.32, 8.6), M.soil);
  westTreeBed.position.set(23.4, 0.16, 20.6);
  seGroup.add(westTreeBed);

  // Colorful Painted Curb Blocks neatly framing North & West Veranda Edges (zero overlap!)
  const seCurbPalette = [0xb91c1c, 0xdca508, 0xf1f5f9, 0x1d4ed8];
  for (let i = 0; i < 9; i++) {
    const blk = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.38, 0.28),
      new THREE.MeshStandardMaterial({ color: seCurbPalette[i % 4], roughness: 0.72 })
    );
    blk.position.set(23.38 + i * 0.84, 0.19, 15.72);
    blk.castShadow = true;
    blk.receiveShadow = true;
    seGroup.add(blk);
  }
  for (let i = 0; i < 11; i++) {
    const blk = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.38, 0.86),
      new THREE.MeshStandardMaterial({ color: seCurbPalette[(i + 1) % 4], roughness: 0.72 })
    );
    blk.position.set(22.96, 0.19, 16.29 + i * 0.86);
    blk.castShadow = true;
    blk.receiveShadow = true;
    seGroup.add(blk);
  }

  // West Facade Details: WC White Ribbed Partition Screen (clear of seGround X=25.9!), Tech Sign & 2 Scalloped Awnings
  const wcScreenNorth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.35, 0.12), corrWhiteMat);
  wcScreenNorth.position.set(25.4, 1.54, 17.66);
  wcScreenNorth.castShadow = true;
  seGroup.add(wcScreenNorth);

  const wcScreenWest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.35, 2.65), corrWhiteMat);
  wcScreenWest.position.set(24.92, 1.54, 18.92);
  wcScreenWest.castShadow = true;
  seGroup.add(wcScreenWest);

  for (let rz = 17.8; rz <= 20.1; rz += 0.56) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 0.05), M.stoneCurb);
    rib.position.set(24.92, 1.54, rz);
    seGroup.add(rib);
  }

  // "فناوری شماره ۲" Blue Plaque on West Upper Edge
  const techSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.36, 1.16),
    [
      M.darkMetal,
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.techSign, roughness: 0.88, metalness: 0.0 }),
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
      M.darkMetal,
    ]
  );
  techSign.position.set(25.24, 3.38, 22.1);
  seGroup.add(techSign);

  // Two Scalloped Veranda Awnings (legs cleanly grounded on veranda top Y = 0.36 up to Y = 2.48!)
  function createTechAwning(az: number, isStriped: boolean) {
    const ag = new THREE.Group();
    ag.position.set(24.85, 0.36, az);
    const roofMat = isStriped
      ? new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.redAwning, roughness: 0.78 })
      : new THREE.MeshStandardMaterial({ color: 0xeae5dc, roughness: 0.78 });
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 1.0, 0.42, 16), roofMat);
    roof.scale.set(0.76, 0.8, 1.0);
    roof.position.y = 2.3;
    roof.castShadow = true;
    ag.add(roof);

    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(1.01, 1.01, 0.22, 18, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xf4efe6, side: THREE.DoubleSide, roughness: 0.82 })
    );
    skirt.scale.set(0.76, 1, 1.0);
    skirt.position.y = 2.02;
    ag.add(skirt);

    [
      [-0.48, -0.74],
      [0.48, -0.74],
      [-0.48, 0.74],
      [0.48, 0.74],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.12, 8), M.orangePad);
      leg.position.set(lx, 1.06, lz);
      leg.castShadow = true;
      ag.add(leg);
    });
    seGroup.add(ag);
  }
  createTechAwning(21.5, false);
  createTechAwning(23.75, true);

  // Brick Side Doorway Wall & 4 Concrete Steps between Rainbow Conex & SE Veranda (X: 20.8..22.6)
  const sideDoorWall = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.5, 0.6), M.brick);
  sideDoorWall.position.set(21.7, 1.75, 24.5);
  sideDoorWall.castShadow = true;
  seGroup.add(sideDoorWall);

  const sideDoorOpening = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 2.3, 0.64),
    new THREE.MeshStandardMaterial({ color: 0x3b3630, roughness: 0.9 })
  );
  sideDoorOpening.position.set(21.7, 1.55, 24.5);
  seGroup.add(sideDoorOpening);

  for (let s = 0; s < 4; s++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.16, 0.34), M.concrete);
    st.position.set(21.7, 0.08 + s * 0.16, 22.9 + s * 0.34);
    st.receiveShadow = true;
    seGroup.add(st);
  }

  group.add(seGroup);

  // =========================================================================
  // C. SOUTH PERIMETER: RAINBOW CONEX, BLUE CONEX & CHAMFERED TURQUOISE BUFFET
  //    (All cleanly spaced in front of South Wall Z = 25.6, NO parked car!)
  // =========================================================================
  // 1. Rainbow Sports Conex (X: 15.6..20.4, Z: 22.5..25.2)
  const rainbowGroup = new THREE.Group();
  rainbowGroup.position.set(18.0, 0, 23.85);
  const darkTealMat = new THREE.MeshStandardMaterial({ color: 0x164452, roughness: 0.55 });
  const rainbowFaceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.kioskRainbow, roughness: 0.5 });
  const rainbowBody = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 2.58, 2.7),
    [darkTealMat, darkTealMat, M.whiteMetal, darkTealMat, darkTealMat, rainbowFaceMat]
  );
  rainbowBody.position.y = 1.29;
  rainbowBody.castShadow = true;
  rainbowBody.receiveShadow = true;
  rainbowGroup.add(rainbowBody);

  // 3D Framed Window on Rainbow Conex North Face
  const rainbowWin = createFramedBarredWindow(0.95, 0.68, M, 4);
  rainbowWin.rotation.y = Math.PI;
  rainbowWin.position.set(-0.25, 1.48, -1.35);
  rainbowGroup.add(rainbowWin);

  // Roof AC Unit
  const rAc = createACUnit(M);
  rAc.rotation.y = Math.PI;
  rAc.position.set(-1.6, 2.88, -0.85);
  rainbowGroup.add(rAc);
  group.add(rainbowGroup);

  // 2. Blue Educational Conex (X: 9.8..15.3, Z: 22.5..25.2)
  const blueGroup = new THREE.Group();
  blueGroup.position.set(12.55, 0, 23.85);
  const skyBlueSide = new THREE.MeshStandardMaterial({ color: 0x2677bd, roughness: 0.55 });
  const blueFaceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.kioskBlue, roughness: 0.48 });
  const blueBody = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 2.7, 2.7),
    [skyBlueSide, skyBlueSide, M.whiteMetal, skyBlueSide, skyBlueSide, blueFaceMat]
  );
  blueBody.position.y = 1.35;
  blueBody.castShadow = true;
  blueBody.receiveShadow = true;
  blueGroup.add(blueBody);

  // 3D Framed Window & Small Metal Rain Visor on Blue Conex
  const blueWin = createFramedBarredWindow(1.18, 0.76, M, 4);
  blueWin.rotation.y = Math.PI;
  blueWin.position.set(-0.1, 1.56, -1.35);
  blueGroup.add(blueWin);

  const conexVisor = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.05, 0.34), M.whiteMetal);
  conexVisor.position.set(-0.1, 2.02, -1.52);
  conexVisor.rotation.x = 0.25;
  blueGroup.add(conexVisor);

  const bAc = createACUnit(M);
  bAc.rotation.y = Math.PI;
  bAc.position.set(1.7, 2.98, -0.85);
  blueGroup.add(bAc);
  group.add(blueGroup);

  // 3. Chamfered Turquoise School Buffet (X: 3.4..8.2, Z: 22.2..25.0 — matches Photos 2 & 15!)
  const buffetGroup = new THREE.Group();
  buffetGroup.position.set(5.8, 0, 23.6);
  const turqMat = new THREE.MeshStandardMaterial({ color: 0x45a3b5, roughness: 0.52 });
  const buffetFaceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.buffetFront, roughness: 0.48 });

  // Main Buffet Block (slightly inset on East to accommodate authentic chamfered corner window!)
  const buffetMain = new THREE.Mesh(
    new THREE.BoxGeometry(4.1, 2.76, 2.8),
    [turqMat, turqMat, M.whiteMetal, turqMat, turqMat, buffetFaceMat]
  );
  buffetMain.position.set(-0.35, 1.38, 0);
  buffetMain.castShadow = true;
  buffetMain.receiveShadow = true;
  buffetGroup.add(buffetMain);

  // Angled East Wing of Buffet (45-degree chamfer matching Photo 2 & 15)
  const chamferBlock = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 2.76, 2.05),
    [
      turqMat,
      turqMat,
      M.whiteMetal,
      turqMat,
      turqMat,
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.buffetAngled, roughness: 0.48 }),
    ]
  );
  chamferBlock.position.set(1.78, 1.38, 0.22);
  chamferBlock.rotation.y = -0.32;
  chamferBlock.castShadow = true;
  buffetGroup.add(chamferBlock);

  // Crisp 3D White Serving Window Frame & Horizontal Security Bars on Buffet North Face
  const bwFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 0.07), M.whiteMetal);
  bwFrameTop.position.set(0.68, 2.36, -1.42);
  buffetGroup.add(bwFrameTop);
  const bwFrameBot = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.07, 0.1), M.whiteMetal);
  bwFrameBot.position.set(0.68, 1.32, -1.43);
  buffetGroup.add(bwFrameBot);
  for (let by = 1.48; by <= 2.24; by += 0.18) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.026, 0.036), M.whiteMetal);
    bar.position.set(0.68, by, -1.425);
    buffetGroup.add(bar);
  }

  // Overhanging White Roof Fascia
  const buffetRoof = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.22, 3.15), M.whiteMetal);
  buffetRoof.position.set(0.0, 2.86, 0.0);
  buffetRoof.castShadow = true;
  buffetGroup.add(buffetRoof);

  // Roof Floodlight & Pole (seen in Photos 2 & 15)
  const roofPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 6), M.darkMetal);
  roofPole.position.set(-0.15, 3.3, -0.75);
  buffetGroup.add(roofPole);
  const roofLamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.28), M.whiteMetal);
  roofLamp.position.set(-0.15, 3.68, -0.75);
  buffetGroup.add(roofLamp);

  // Turquoise Side Gate Connecting Buffet cleanly to Restroom Block (X: 2.0..3.4)
  const turqGate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.35, 0.14), turqMat);
  turqGate.position.set(-3.1, 1.175, 0.4);
  turqGate.castShadow = true;
  buffetGroup.add(turqGate);

  buffetGroup.add(createContactShadow(2.7, 1.6, M));
  group.add(buffetGroup);

  scene.add(group);
}
